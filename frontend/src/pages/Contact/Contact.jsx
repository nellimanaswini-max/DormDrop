import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Mail,
  BadgeCheck,
  Flag,
  GraduationCap,
  Send,
} from "lucide-react";
import { CAMPUSES } from "../../config/campuses";

const SUPPORT_EMAIL = "dormdrop.verify@gmail.com";

const TOPICS = [
  "General Support",
  "Request New Campus",
  "Report an Issue",
  "Feedback",
];

const faqs = [
  {
    icon: BadgeCheck,
    title: "Account & OTP verification",
    text: "Verification codes are sent only to official college email addresses and expire in ten minutes. Request a fresh code from Profile → Verify Campus Email — and check your Spam folder if it hasn't arrived.",
  },
  {
    icon: Flag,
    title: "Reporting a listing",
    text: "If a listing breaks the campus guidelines — prohibited items, misleading photos, or disrespectful conduct — send us the details through the form below with \"Report an Issue\" as the topic.",
  },
  {
    icon: GraduationCap,
    title: "Requesting a new college",
    text: "DormDrop grows campus by campus. Choose \"Request New Campus\" below with your college email domain, and we'll curate your campus into the marketplace as soon as we can.",
  },
];

// Only campuses with verification domains are listed.
const supportedCampuses = CAMPUSES.filter((c) => c.domains.length > 0);

export default function Contact() {
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [topic, setTopic]       = useState("");
  const [message, setMessage]   = useState("");
  const [sending, setSending]   = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    // ── Validation ────────────────────────────────────────────────────────
    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!topic) {
      toast.error("Please choose a topic.");
      return;
    }

    if (message.trim().length < 10) {
      toast.error("Please write at least a short message (10 characters).");
      return;
    }

    setSending(true);

    // Simulate a short send so the confirmation reads naturally.
    window.setTimeout(() => {
      toast.success("Message received! We'll get back to you soon.");
      setName("");
      setEmail("");
      setTopic("");
      setMessage("");
      setSending(false);
    }, 600);
  };

  return (
    <section className="bg-stone-50 text-stone-900">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">

          <p className="text-xs font-bold uppercase tracking-[0.22em] text-stone-400">
            Contact
          </p>

          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-stone-900">
            Contact &amp; Campus Request
          </h1>

          <p className="mt-6 mx-auto max-w-2xl text-lg text-stone-500 leading-relaxed">
            Questions, reports, feedback, or a college you'd like added —
            it all lands here.
          </p>

          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-8 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-bold text-stone-800 transition hover:bg-stone-100"
          >
            <Mail size={15} className="text-stone-400" />
            {SUPPORT_EMAIL}
          </a>

        </div>
      </div>

      {/* ── FAQ cards ───────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-6 py-20">

        <div className="mb-12 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
            Quick help
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-stone-900">
            Common questions
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">

          {faqs.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-700">
                <Icon size={22} />
              </div>

              <h3 className="mt-6 text-lg font-black text-stone-900">
                {title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-stone-500">
                {text}
              </p>
            </div>
          ))}

        </div>

      </div>

      {/* ── Message form ─────────────────────────────────────────────────── */}
      <div className="bg-white border-y border-stone-200">
        <div className="max-w-2xl mx-auto px-6 py-20">

          <div className="mb-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
              Send a message
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-stone-900">
              Message us or request your college
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-2xl border border-stone-300 px-5 py-4 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-stone-900"
                placeholder="Your name"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-2xl border border-stone-300 px-5 py-4 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-stone-900"
                placeholder="you@college.edu"
              />
            </div>

            {/* Topic */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                Topic <span className="text-red-500">*</span>
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
                className="w-full rounded-2xl border border-stone-300 px-5 py-4 text-sm text-stone-900 outline-none transition focus:border-stone-900 bg-white"
              >
                <option value="">Select a topic</option>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                maxLength={1000}
                className="w-full rounded-2xl border border-stone-300 px-5 py-4 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:border-stone-900 resize-none"
                placeholder={
                  topic === "Request New Campus"
                    ? "Tell us your college name and email domain (e.g. @yourcollege.ac.in)…"
                    : "How can we help?"
                }
              />
              <p className="mt-1 text-right text-xs text-stone-400">
                {message.length}/1000
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 px-6 py-4 text-sm font-bold text-white transition hover:bg-stone-800 disabled:opacity-60"
            >
              <Send size={16} />
              {sending ? "Sending…" : "Send Message"}
            </button>

          </form>

          {/* Supported campus reminder */}
          <p className="mt-8 text-center text-sm text-stone-500">
            Already curated:{" "}
            <span className="font-bold text-stone-700">
              {supportedCampuses.map((c) => c.label).join(" · ")}
            </span>
          </p>

        </div>
      </div>

      {/* ── Bottom band ─────────────────────────────────────────────────── */}
      <div className="bg-stone-900">
        <div className="max-w-3xl mx-auto px-6 py-16 text-center">

          <h2 className="text-2xl font-black tracking-tight text-white">
            Prefer to read the fine print first?
          </h2>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">

            <Link
              to="/privacy"
              className="inline-flex items-center rounded-2xl border border-white/40 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms"
              className="inline-flex items-center rounded-2xl border border-white/40 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Terms of Service
            </Link>

          </div>

        </div>
      </div>

    </section>
  );
}
