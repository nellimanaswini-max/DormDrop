import { Link } from "react-router-dom";
import {
  GraduationCap,
  BadgeCheck,
  PackagePlus,
  MessagesSquare,
  MapPin,
  HeartHandshake,
  Coins,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { CAMPUSES } from "../../config/campuses";

// Only campuses with verification domains are listed as "supported".
const supportedCampuses = CAMPUSES.filter((c) => c.domains.length > 0);

const howItWorks = [
  {
    step: "01",
    icon: BadgeCheck,
    title: "Verify your campus email",
    text: "Sign up and confirm your official college address (like @mlrit.ac.in) to earn your Verified Student badge.",
  },
  {
    step: "02",
    icon: PackagePlus,
    title: "List or browse in seconds",
    text: "Post items in moments, or browse listings filtered strictly to your own campus — nothing irrelevant, ever.",
  },
  {
    step: "03",
    icon: MessagesSquare,
    title: "Chat and meet on campus",
    text: "Message campus peers directly and agree a safe spot on campus to hand off the item.",
  },
];

const trustHighlights = [
  {
    icon: MapPin,
    title: "Campus-exclusive feeds",
    text: "Every listing you see belongs to a student at your college. No noise, no strangers, no cross-city shipping.",
  },
  {
    icon: BadgeCheck,
    title: "Verified Student badges",
    text: "Sellers confirm ownership of an official college email before they earn a Verified Student badge.",
  },
  {
    icon: MessagesSquare,
    title: "Direct peer-to-peer chat",
    text: "Talk straight to the buyer or seller inside DormDrop. Ask questions, agree a price, plan the hand-off.",
  },
  {
    icon: Coins,
    title: "Zero middleman fees",
    text: "DormDrop never takes a cut. Prices you agree are prices you pay — plain and simple.",
  },
];

export default function About() {
  return (
    <section className="bg-stone-50 text-stone-900">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">

          <p className="text-xs font-bold uppercase tracking-[0.22em] text-stone-400">
            About DormDrop
          </p>

          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-stone-900">
            Your campus.
            <br />
            Your marketplace.
          </h1>

          <p className="mt-6 mx-auto max-w-2xl text-lg text-stone-500 leading-relaxed">
            DormDrop is a hyper-local, trusted student-to-student marketplace
            built exclusively for verified college campuses — where textbooks,
            electronics, furniture, lab gear, and hostel essentials find a
            second life with the people who need them most.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">

            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-stone-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-stone-800"
            >
              Create Account
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/login"
              className="inline-flex items-center rounded-2xl border border-stone-300 bg-white px-7 py-4 text-sm font-bold text-stone-800 transition hover:bg-stone-100"
            >
              Login
            </Link>

          </div>

        </div>
      </div>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-6 py-20">

        <div className="mb-12 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
            How it works
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-stone-900">
            Three simple steps
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">

          {howItWorks.map(({ step, icon: Icon, title, text }) => (
            <div
              key={step}
              className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-700">
                  <Icon size={22} />
                </div>

                <span className="text-4xl font-black text-stone-100">
                  {step}
                </span>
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

      {/* ── Trust highlights ────────────────────────────────────────────── */}
      <div className="bg-white border-y border-stone-200">
        <div className="max-w-6xl mx-auto px-6 py-20">

          <div className="mb-12 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
              Why students trust DormDrop
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-stone-900">
              Built on campus trust
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">

            {trustHighlights.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-3xl border border-stone-200 bg-stone-50 p-8"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-stone-700 shadow-sm">
                  <Icon size={22} />
                </div>

                <h3 className="mt-5 text-lg font-black text-stone-900">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-stone-500">
                  {text}
                </p>
              </div>
            ))}

          </div>

        </div>
      </div>

      {/* ── Supported campuses ──────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">

        <div className="flex items-center justify-center gap-2 text-stone-400">
          <GraduationCap size={20} />
          <p className="text-xs font-bold uppercase tracking-[0.2em]">
            Supported campuses
          </p>
        </div>

        <h2 className="mt-3 text-3xl font-black tracking-tight text-stone-900">
          Made for your college
        </h2>

        <p className="mt-4 text-stone-500 max-w-2xl mx-auto">
          DormDrop currently serves these verified campuses. Each one has its
          own exclusive feed, and new colleges are added as they're curated.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">

          {supportedCampuses.map((campus) => (
            <span
              key={campus.value}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-bold text-stone-800"
            >
              <Sparkles size={14} className="text-stone-400" />
              {campus.label}
            </span>
          ))}

        </div>

        <p className="mt-6 text-xs text-stone-400">
          Your college not listed yet? Ask your campus rep to reach out.
        </p>

      </div>

      {/* ── Bottom CTA ──────────────────────────────────────────────────── */}
      <div className="bg-stone-900">
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">

          <HeartHandshake size={34} className="mx-auto text-stone-400" />

          <h2 className="mt-6 text-3xl sm:text-4xl font-black tracking-tight text-white">
            Ready to join your campus marketplace?
          </h2>

          <p className="mt-4 text-stone-300">
            Sign up with your college email, verify in a minute,
            and start dropping items today.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">

            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-bold text-stone-900 transition hover:bg-stone-200"
            >
              Create Account
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/login"
              className="inline-flex items-center rounded-2xl border border-white/40 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Login
            </Link>

          </div>

          {/* Legal & support cross-links */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-stone-400">

            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>

            <span className="text-stone-600">•</span>

            <Link to="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>

            <span className="text-stone-600">•</span>

            <Link to="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>

          </div>

        </div>
      </div>

    </section>
  );
}
