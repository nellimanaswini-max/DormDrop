import { Link } from "react-router-dom";
import {
  GraduationCap,
  Ban,
  MapPin,
  HandHeart,
  ArrowRight,
} from "lucide-react";

const sections = [
  {
    icon: GraduationCap,
    eyebrow: "01",
    title: "Eligibility",
    paragraphs: [
      "DormDrop is restricted to verified students of supported campuses. To participate in buying, selling, or donating, you need an account with your selected campus and a verified official college email address.",
      "Your Verified Student badge confirms you belong to your campus community. Sharing your account with non-students or lending your credentials breaks campus trust and isn't permitted.",
    ],
  },
  {
    icon: Ban,
    eyebrow: "02",
    title: "Prohibited items",
    paragraphs: [
      "DormDrop exists so campus essentials find a second life. To keep it that way, the following are strictly prohibited: illegal items of any kind, weapons, alcohol and tobacco, stolen goods, academic cheating services, and counterfeit items.",
      "Listings that break these rules are removed, and repeat offences end the account. If you're ever unsure whether an item is allowed, ask before you list it.",
    ],
  },
  {
    icon: MapPin,
    eyebrow: "03",
    title: "Safe campus meetups",
    paragraphs: [
      "DormDrop connects campus peers directly and charges zero commission — prices you agree are prices you pay. Because hand-offs happen in person, always inspect items before completing a trade.",
      "Meet in public, well-lit campus locations such as libraries, cafeterias, or student centers. Tell a friend where you're going, and if a meetup feels off, reschedule it somewhere you're comfortable with.",
    ],
  },
  {
    icon: HandHeart,
    eyebrow: "04",
    title: "Honest listings & respectful conduct",
    paragraphs: [
      "List what you actually have. Photos, condition, and price should describe the real item — not a flattering approximation. Mark items Sold the moment they're gone so nobody chases a dead listing.",
      "Product reviews and messaging exist to help students make good decisions and coordinate trades. Keep reviews honest and messages respectful. Harassment, spam, and fake reviews have no place on DormDrop.",
    ],
  },
];

export default function Terms() {
  return (
    <section className="bg-stone-50 text-stone-900">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">

          <p className="text-xs font-bold uppercase tracking-[0.22em] text-stone-400">
            Legal
          </p>

          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-stone-900">
            Terms of Service
            <br />
            &amp; Campus Guidelines
          </h1>

          <p className="mt-6 mx-auto max-w-2xl text-lg text-stone-500 leading-relaxed">
            The simple rules that keep DormDrop a trusted, student-only
            marketplace on your campus.
          </p>

        </div>
      </div>

      {/* ── Terms sections ───────────────────────────────────────────────── */}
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
            Spotted something that breaks the rules?
          </h2>

          <p className="mt-3 text-stone-300">
            Report the listing and we'll take a look right away.
          </p>

          <Link
            to="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-bold text-stone-900 transition hover:bg-stone-200"
          >
            Report an issue
            <ArrowRight size={16} />
          </Link>

        </div>
      </div>

    </section>
  );
}
