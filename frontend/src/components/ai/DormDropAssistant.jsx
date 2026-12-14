import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  X,
  Send,
  Trash2,
  ChevronRight,
  Bot,
  User,
} from "lucide-react";
import api from "../../services/api";

// ── Starter chips shown when the chat is empty ────────────────────────────────
const STARTER_CHIPS = [
  { label: "Find items on my campus",         prompt: "Find items on my campus" },
  { label: "Help me write a listing description", prompt: "Help me write a listing description" },
  { label: "How do I get Verified?",          prompt: "How do I get the Verified Student badge?" },
  { label: "Safe meetup tips",                prompt: "What are safe campus meetup tips?" },
];

// ── Minimal Markdown renderer (bold, links, bullets, line breaks) ─────────────
function MarkdownText({ text }) {
  const navigate = useNavigate();

  // Split on newlines, then parse each line
  const lines = text.split("\n");

  const parseLine = (line, lineIdx) => {
    // Parse inline tokens: **bold**, [text](url), and plain text
    const tokens = [];
    const regex = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
    let last = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > last) {
        tokens.push({ type: "text", value: line.slice(last, match.index) });
      }
      if (match[1] !== undefined) {
        // Bold
        tokens.push({ type: "bold", value: match[1] });
      } else {
        // Link
        tokens.push({ type: "link", label: match[2], href: match[3] });
      }
      last = regex.lastIndex;
    }
    if (last < line.length) {
      tokens.push({ type: "text", value: line.slice(last) });
    }

    const isBullet = line.startsWith("• ") || line.startsWith("- ");
    const lineContent = tokens.map((tok, ti) => {
      if (tok.type === "bold")
        return <strong key={ti} className="font-bold text-stone-900">{tok.value}</strong>;
      if (tok.type === "link") {
        const isInternal = tok.href.startsWith("/");
        return isInternal ? (
          <button
            key={ti}
            type="button"
            onClick={() => navigate(tok.href)}
            className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800 transition text-left"
          >
            {tok.label}
          </button>
        ) : (
          <a key={ti} href={tok.href} target="_blank" rel="noopener noreferrer"
            className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-800">
            {tok.label}
          </a>
        );
      }
      return <span key={ti}>{tok.value}</span>;
    });

    if (isBullet) {
      return (
        <li key={lineIdx} className="ml-3 flex gap-2">
          <span className="shrink-0 mt-0.5">•</span>
          <span className="flex-1 flex flex-wrap gap-x-1">{lineContent}</span>
        </li>
      );
    }

    return (
      <p key={lineIdx} className={`${line === "" ? "h-2" : ""}`}>
        {lineContent}
      </p>
    );
  };

  return (
    <div className="space-y-0.5 leading-relaxed text-stone-700 text-sm">
      {lines.map((line, i) => parseLine(line, i))}
    </div>
  );
}

// ── Typing indicator ──────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3 rounded-2xl rounded-bl-sm bg-stone-100 w-fit">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full bg-stone-400 animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}

// ── Main widget ───────────────────────────────────────────────────────────────
export default function DormDropAssistant({ currentUser }) {
  const [open, setOpen]       = useState(false);
  const [messages, setMessages] = useState([]);   // { role: "user"|"assistant", content: string }
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef        = useRef(null);
  const inputRef              = useRef(null);

  // Don't render at all if no user
  if (!currentUser) return null;

  // Scroll to bottom whenever messages update
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, loading]);

  // Focus input when panel opens
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  // Build history array for context (last 10 turns)
  const buildHistory = useCallback(() => {
    return messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));
  }, [messages]);

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;

    const userMsg = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.post("/ai/chat", {
        message: trimmed,
        history: buildHistory(),
      });

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.reply },
      ]);
    } catch (err) {
      const errText =
        err.response?.data?.message ||
        "Sorry, I couldn't reach the assistant right now. Please try again.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errText },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => setMessages([]);

  const isEmptyChat = messages.length === 0;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">

      {/* ── Chat Panel ── */}
      {open && (
        <div
          className="
            flex flex-col
            w-[calc(100vw-2rem)] sm:w-96
            max-h-[75vh]
            rounded-3xl border border-stone-200
            bg-white shadow-2xl
            overflow-hidden
            animate-in fade-in slide-in-from-bottom-4 duration-200
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-100 bg-stone-50">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-900 text-white">
                <Bot size={16} />
              </div>
              <div>
                <p className="text-sm font-black text-stone-900 leading-none">DormDrop AI</p>
                <p className="text-[11px] text-stone-400 mt-0.5">{currentUser.campus} campus</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearChat}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-200 hover:text-stone-700 transition"
                  title="Clear chat"
                >
                  <Trash2 size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-200 hover:text-stone-700 transition"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">

            {/* Welcome message */}
            {isEmptyChat && (
              <div className="rounded-2xl rounded-bl-sm bg-stone-100 px-4 py-3 text-sm text-stone-600 leading-relaxed">
                Hey <span className="font-bold text-stone-900">{currentUser.name.split(" ")[0]}</span>! 👋{" "}
                I know what's available on <span className="font-bold text-stone-900">{currentUser.campus}</span> right now.
                Ask me anything about listings, pricing, verification, or safe meetups!
              </div>
            )}

            {/* Starter chips */}
            {isEmptyChat && (
              <div className="flex flex-wrap gap-2 pt-1">
                {STARTER_CHIPS.map(({ label, prompt }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:border-stone-400 transition"
                  >
                    {label}
                    <ChevronRight size={12} className="text-stone-400" />
                  </button>
                ))}
              </div>
            )}

            {/* Conversation */}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* Avatar */}
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white text-xs font-black mt-0.5 ${
                    msg.role === "user" ? "bg-stone-900" : "bg-stone-700"
                  }`}
                >
                  {msg.role === "user"
                    ? <User size={13} />
                    : <Bot size={13} />
                  }
                </div>

                {/* Bubble */}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "rounded-br-sm bg-stone-900 text-white text-sm"
                      : "rounded-bl-sm bg-stone-100"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <MarkdownText text={msg.content} />
                  )}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-700 text-white mt-0.5">
                  <Bot size={13} />
                </div>
                <TypingDots />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div className="border-t border-stone-100 px-3 py-3">
            <div className="flex items-end gap-2 rounded-2xl border border-stone-300 bg-stone-50 px-3 py-2 focus-within:border-stone-500 transition">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder="Ask about listings, prices, verification…"
                disabled={loading}
                className="flex-1 resize-none bg-transparent text-sm text-stone-900 placeholder-stone-400 outline-none leading-relaxed max-h-28 disabled:opacity-50"
                style={{ fieldSizing: "content" }}
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white transition hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send size={14} />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-stone-400">
              Powered by DormDrop AI · {currentUser.campus}
            </p>
          </div>
        </div>
      )}

      {/* ── Floating toggle pill ── */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`
          flex items-center gap-2.5
          rounded-full px-5 py-3
          shadow-lg transition-all duration-200
          ${open
            ? "bg-stone-700 text-white hover:bg-stone-900"
            : "bg-stone-900 text-white hover:bg-stone-700 hover:shadow-xl hover:scale-105"
          }
        `}
      >
        {open ? (
          <X size={18} />
        ) : (
          <Sparkles size={18} className="text-amber-300" />
        )}
        <span className="text-sm font-bold">
          {open ? "Close" : "Ask DormDrop AI"}
        </span>
      </button>

    </div>
  );
}
