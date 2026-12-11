import { Link } from "react-router-dom";
import {
  Database,
  BadgeCheck,
  SlidersHorizontal,
  Lock,
  ArrowRight,
} from "lucide-react";

const sections = [
  {
    icon: Database,
    eyebrow: "01",
    title: "Information we collect",
    paragraphs: [
      "DormDrop collects only what a campus marketplace needs to run well. When you create an account we store your name, campus, and residence hall so other students at your college can recognise you and know where you're based.",
      "To earn a Verified Student badge, we use your official college email address to confirm campus eligibility. Listing photos you upload are stored securely with our cloud image provider (Cloudinary), and the messages you send through DormDrop chat are stored so your conversations stay available across your devices.",
    ],
  },
  {
    icon: BadgeCheck,
    eyebrow: "02",
    title: "How campus verification works",
    paragraphs: [
      "Verification is deliberately minimal. When you request a verification code, we send a one-time 6-digit code to your official college email address. Only a secure, one-way hash of that code is ever stored on our servers — never the code itself.",
      "We never email your campus contacts, never post on your behalf, and never share your college inbox with other students. Your college email is used strictly to verify that you belong to your selected campus.",
    ],
  },
  {
    icon: SlidersHorizontal,
    eyebrow: "03",
    title: "Your privacy controls",
    paragraphs: [
      "You decide what other students can see. From Profile → Settings → Privacy you can toggle your email visibility, your residence hall visibility, and whether other students can start direct message conversations with you — anytime, with instant effect.",
      "Turning any of these off immediately hides that detail from your marketplace profile and chat contact card. You can also update your name, campus, and profile photo whenever you like from Edit Profile.",
    ],
  },
  {
    icon: Lock,
    eyebrow: "04",
    title: "Data security & no data selling",
    paragraphs: [
      "Your password is stored only as a securely hashed value, and every session is protected by an authenticated token. Verification codes expire within minutes and are never displayed to other students.",
      "We do not sell, rent, or trade student data to third parties. Ever. DormDrop is built for campus trust, and that starts with treating your information as yours — used to run the marketplace, nothing more.",
    ],
  },
];

export default function Privacy() {
  return (
    <section className="bg-stone-50 text-stone-900">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">

          <p className="text-xs font-bold uppercase tracking-[0.22em] text-stone-400">
            Legal
          </p>

          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-stone-900">
            Privacy Policy
          </h1>

          <p className="mt-6 mx-auto max-w-2xl text-lg text-stone-500 leading-relaxed">
            What DormDrop collects, how campus verification works, and the
            controls you have over your own information.
          </p>

        </div>
      </div>

      {/* ── Policy sections ─────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-6 py-20 space-y-6">

        {sections.map(({ icon: Icon, eyebrow, title, paragraphs }) => (
          <div
            key={title}
            className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-700">
                <Icon size={22} />
              </div>

              <span className="text-4xl font-black text-stone-100">
                {eyebrow}
              </span>
            </div>

            <h2 className="mt-6 text-lg font-black text-stone-900">
              {title}
            </h2>

            <div className="mt-3 space-y-3">
              {paragraphs.map((text) => (
                <p
                  key={text.slice(0, 24)}
                  className="text-sm leading-relaxed text-stone-500"
                >
                  {text}
                </p>
              ))}
            </div>
          </div>
        ))}

      </div>

      {/* ── Bottom band ─────────────────────────────────────────────────── */}
      <div className="bg-stone-900">
        <div className="max-w-3xl mx-auto px-6 py-16 text-center">

          <h2 className="text-2xl font-black tracking-tight text-white">
            Questions about your data?
          </h2>

          <p className="mt-3 text-stone-300">
            Reach out any time and we'll walk you through exactly what's stored.
          </p>

          <Link
            to="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-bold text-stone-900 transition hover:bg-stone-200"
          >
            Contact us
            <ArrowRight size={16} />
          </Link>

        </div>
      </div>

    </section>
  );
}
