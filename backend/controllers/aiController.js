const Listing = require("../models/Listing");
const https = require("https");

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Minimal HTTPS POST returning the parsed JSON body. */
const httpsPost = (hostname, path, headers, body) =>
    new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = https.request(
            { hostname, path, method: "POST", headers: { ...headers, "Content-Length": Buffer.byteLength(data) } },
            (res) => {
                let raw = "";
                res.on("data", (chunk) => { raw += chunk; });
                res.on("end", () => {
                    try { resolve(JSON.parse(raw)); }
                    catch { reject(new Error("Non-JSON response from AI API")); }
                });
            }
        );
        req.on("error", reject);
        req.write(data);
        req.end();
    });

/** Fetch up to 15 available listings on the user's campus. */
const getCampusListings = async (campus) => {
    return Listing.find({ campus, status: "Available" })
        .sort({ createdAt: -1 })
        .limit(15)
        .select("title price category condition _id")
        .lean();
};

/** Build the shared system prompt injected into every LLM request. */
const buildSystemPrompt = (user, listings) => {
    const listingText = listings.length
        ? listings
              .map(
                  (l) =>
                      `• ${l.title} — ₹${l.price} [${l.category}, ${l.condition}] (id: ${l._id})`
              )
              .join("\n")
        : "No listings currently available on this campus.";

    return `You are DormDrop AI, a friendly and helpful campus marketplace assistant.
The student talking to you is ${user.name}, studying at ${user.campus}.

LIVE AVAILABLE LISTINGS ON ${user.campus} RIGHT NOW:
${listingText}

Your job:
1. Help students find items from the live listing list above. When recommending a listing, always format it as: "[Title](${l => l._id}) — ₹Price".  Actually use markdown links like [Title](/listing/ID).
2. Help write concise, honest product listing descriptions when asked.
3. Suggest fair resale pricing based on category and condition.
4. Explain the DormDrop campus email verification (OTP) process.
5. Give safe on-campus meetup tips (libraries, cafeterias, student centres; inspect before paying).
6. Keep replies short, friendly, and campus-focused. Never make up listings not in the list above.
7. If asked about something unrelated to the marketplace, gently redirect.`;
};

// ── Deterministic fallback engine ─────────────────────────────────────────────

const PRICING_GUIDE = {
    Books:       { new: "₹200–₹500",  used: "₹80–₹200"  },
    Electronics: { new: "Market–10%", used: "40–60% of MRP" },
    Furniture:   { new: "₹800–₹3000", used: "₹300–₹1200" },
    Phones:      { new: "Market–5%",  used: "50–70% of MRP" },
    Gaming:      { new: "Market",     used: "60–75% of MRP" },
    Clothing:    { new: "₹150–₹600",  used: "₹50–₹200"  },
    Hostel:      { new: "₹200–₹1500", used: "₹100–₹600" },
    Cycles:      { new: "₹2000–₹6000",used: "₹800–₹2500" },
};

const fallbackEngine = (message, listings, user) => {
    const lc = message.toLowerCase();

    // ── Listing search ─────────────────────────────────────────────────────
    const searchTerms = lc
        .replace(/find|show|list|looking for|any|available|search|got|have/g, "")
        .trim()
        .split(/\s+/)
        .filter((w) => w.length > 2);

    const matches = listings.filter((l) =>
        searchTerms.some(
            (term) =>
                l.title.toLowerCase().includes(term) ||
                l.category.toLowerCase().includes(term)
        )
    );

    if (
        matches.length > 0 &&
        (lc.includes("find") ||
            lc.includes("looking") ||
            lc.includes("any") ||
            lc.includes("available") ||
            lc.includes("show") ||
            lc.includes("search") ||
            searchTerms.length > 0)
    ) {
        const items = matches.slice(0, 6).map(
            (l) =>
                `• [${l.title}](/listing/${l._id}) — ₹${l.price} _(${l.category}, ${l.condition})_`
        );
        return (
            `Here's what I found on **${user.campus}** right now:\n\n` +
            items.join("\n") +
            (matches.length > 6
                ? `\n\n…and ${matches.length - 6} more. Try searching by category for more results.`
                : "\n\nClick any item to view full details.")
        );
    }

    // ── All items on campus ────────────────────────────────────────────────
    if (
        lc.includes("all items") ||
        lc.includes("everything") ||
        lc.includes("campus listings") ||
        lc.includes("on my campus") ||
        lc.includes("find items")
    ) {
        if (listings.length === 0) {
            return `No listings are posted on **${user.campus}** yet. Be the first to drop an item! 📦`;
        }
        const items = listings.slice(0, 8).map(
            (l) =>
                `• [${l.title}](/listing/${l._id}) — ₹${l.price} _(${l.category}, ${l.condition})_`
        );
        return (
            `Here are the **${listings.length} available items** on **${user.campus}** right now:\n\n` +
            items.join("\n") +
            (listings.length > 8 ? `\n\n…plus ${listings.length - 8} more on the Explore page.` : "")
        );
    }

    // ── Description writing ────────────────────────────────────────────────
    if (
        lc.includes("write description") ||
        lc.includes("listing description") ||
        lc.includes("write a description") ||
        lc.includes("description for") ||
        lc.includes("help me list") ||
        lc.includes("how to describe")
    ) {
        const item = message.replace(/write description for|write a description for|description for|help me list|listing description for/gi, "").trim() || "my item";
        return (
            `Here's a clean listing description template for **${item}**:\n\n` +
            `---\n` +
            `**Title:** ${item.charAt(0).toUpperCase() + item.slice(1)}\n\n` +
            `**Description:**\n` +
            `Selling my ${item} — in great condition and well-maintained. Perfect for students at ${user.campus}.\n\n` +
            `✅ Works perfectly / No visible damage\n` +
            `📦 Available for quick pickup on campus\n` +
            `💬 Message me through DormDrop for a safe on-campus handoff\n\n` +
            `---\n` +
            `_Tip: add specific details like brand, age, and any accessories included. Honest descriptions get faster responses!_`
        );
    }

    // ── Pricing guidance ───────────────────────────────────────────────────
    if (
        lc.includes("price") ||
        lc.includes("pricing") ||
        lc.includes("how much") ||
        lc.includes("sell for") ||
        lc.includes("worth") ||
        lc.includes("resale")
    ) {
        const matchedCat = Object.keys(PRICING_GUIDE).find((cat) =>
            lc.includes(cat.toLowerCase())
        );
        if (matchedCat) {
            const g = PRICING_GUIDE[matchedCat];
            return (
                `**${matchedCat} resale pricing guide:**\n\n` +
                `• Brand new / sealed: **${g.new}**\n` +
                `• Used / good condition: **${g.used}**\n\n` +
                `_Tip: price slightly lower than similar listings to sell faster. Mark items as "Available" and switch to "Sold" once done!_`
            );
        }
        return (
            `**General DormDrop pricing tips:**\n\n` +
            `• Price 20–40% below retail for used items\n` +
            `• New/sealed items: 5–10% below retail\n` +
            `• Books: ₹80–₹200 depending on edition and demand\n` +
            `• Electronics: 40–60% of original MRP for good condition\n\n` +
            `_Tell me the specific category (Books, Electronics, Furniture…) for a more precise range!_`
        );
    }

    // ── Verification ───────────────────────────────────────────────────────
    if (
        lc.includes("verif") ||
        lc.includes("otp") ||
        lc.includes("verified badge") ||
        lc.includes("campus email") ||
        lc.includes("get verified")
    ) {
        return (
            `**How to get your Verified Student badge 🎓**\n\n` +
            `1. Go to **Profile** (top-right menu)\n` +
            `2. Tap the dashed **"Verify Campus Email"** button near your campus chips\n` +
            `3. Enter your official college email (e.g. \`name@${user.campus.toLowerCase()}.ac.in\`)\n` +
            `4. Click **Send Code** — a 6-digit OTP arrives in your inbox (check Spam!)\n` +
            `5. Enter the code and tap **Verify Code**\n\n` +
            `✅ Done! Your **Verified Student** shield badge appears instantly and builds trust with buyers and sellers.`
        );
    }

    // ── Meetup safety ──────────────────────────────────────────────────────
    if (
        lc.includes("meetup") ||
        lc.includes("meet up") ||
        lc.includes("safe") ||
        lc.includes("handoff") ||
        lc.includes("hand off") ||
        lc.includes("where to meet") ||
        lc.includes("campus pickup")
    ) {
        return (
            `**Safe campus meetup tips 🤝**\n\n` +
            `• Meet in **public, well-lit campus spots** — library, cafeteria, student centre, or main entrance\n` +
            `• **Inspect the item thoroughly** before paying. Turn it on, check for damage.\n` +
            `• **Bring exact change** or confirm UPI/cash before meeting\n` +
            `• Tell a friend where you're going for high-value trades\n` +
            `• Use **DormDrop Messaging** to coordinate — keep all communication in-app\n` +
            `• If anything feels off, reschedule. Your safety comes first! 💪\n\n` +
            `DormDrop charges **zero commission** — the price you agree is exactly what you pay.`
        );
    }

    // ── Greeting / generic ─────────────────────────────────────────────────
    if (
        lc.includes("hello") ||
        lc.includes("hi") ||
        lc.includes("hey") ||
        lc.includes("help")
    ) {
        const count = listings.length;
        return (
            `Hey ${user.name}! 👋 I'm your DormDrop AI assistant.\n\n` +
            `There are currently **${count} available listing${count !== 1 ? "s" : ""}** on **${user.campus}**.\n\n` +
            `Here's what I can help with:\n` +
            `• 🔍 Find items on your campus\n` +
            `• ✍️ Write a listing description\n` +
            `• 💰 Suggest fair resale prices\n` +
            `• 🎓 Guide you through campus verification\n` +
            `• 🤝 Share safe meetup tips\n\n` +
            `What would you like to do?`
        );
    }

    // ── Default ────────────────────────────────────────────────────────────
    return (
        `I'm here to help with everything DormDrop! 😊\n\n` +
        `Ask me to:\n` +
        `• **Find items** — "Show me laptops on my campus"\n` +
        `• **Write descriptions** — "Write a description for my Dell laptop"\n` +
        `• **Price guidance** — "How much should I sell my textbooks for?"\n` +
        `• **Get verified** — "How do I get the Verified badge?"\n` +
        `• **Safe meetups** — "Tips for safe campus meetups"\n\n` +
        `What can I help you with?`
    );
};

// ── LLM Calls ─────────────────────────────────────────────────────────────────

/** Call Gemini 1.5 Flash and return the text reply. */
const callGemini = async (systemPrompt, history, userMessage) => {
    const key = process.env.GEMINI_API_KEY;
    const contents = [
        ...history.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: userMessage }] },
    ];

    const body = {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { maxOutputTokens: 512, temperature: 0.6 },
    };

    const result = await httpsPost(
        "generativelanguage.googleapis.com",
        `/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
        { "Content-Type": "application/json" },
        body
    );

    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty Gemini response");
    return text;
};

/** Call OpenAI Chat Completions and return the text reply. */
const callOpenAI = async (systemPrompt, history, userMessage) => {
    const key = process.env.OPENAI_API_KEY;
    const messages = [
        { role: "system", content: systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: userMessage },
    ];

    const result = await httpsPost(
        "api.openai.com",
        "/v1/chat/completions",
        { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        { model: "gpt-3.5-turbo", messages, max_tokens: 512, temperature: 0.6 }
    );

    const text = result?.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty OpenAI response");
    return text;
};

// ── Main controller ───────────────────────────────────────────────────────────

const chat = async (req, res) => {
    try {
        const { message, history = [] } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({ message: "Message is required." });
        }

        const user = req.user;
        const listings = await getCampusListings(user.campus);
        const systemPrompt = buildSystemPrompt(user, listings);

        let reply = null;

        // ── Try Gemini first ───────────────────────────────────────────────
        if (process.env.GEMINI_API_KEY) {
            try {
                reply = await callGemini(systemPrompt, history, message.trim());
            } catch (err) {
                console.warn("Gemini failed, trying fallback:", err.message);
            }
        }

        // ── Try OpenAI if Gemini unavailable ───────────────────────────────
        if (!reply && process.env.OPENAI_API_KEY) {
            try {
                reply = await callOpenAI(systemPrompt, history, message.trim());
            } catch (err) {
                console.warn("OpenAI failed, using deterministic fallback:", err.message);
            }
        }

        // ── Deterministic fallback ─────────────────────────────────────────
        if (!reply) {
            reply = fallbackEngine(message.trim(), listings, user);
        }

        res.status(200).json({
            reply,
            listingContext: listings.map((l) => ({
                id: l._id,
                title: l.title,
                price: l.price,
                category: l.category,
                condition: l.condition,
            })),
        });
    } catch (error) {
        console.error("AI Chat Error:", error.message);
        res.status(500).json({ message: "Assistant is unavailable right now." });
    }
};

module.exports = { chat };
