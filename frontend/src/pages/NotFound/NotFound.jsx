import { Link } from "react-router-dom";
import { ArrowRight, Compass } from "lucide-react";

export default function NotFound() {
  const isLoggedIn = (() => {
    try {
      return Boolean(JSON.parse(localStorage.getItem("user") || "null"));
    } catch {
      return false;
    }
  })();

  return (
    <section className="min-h-[70vh] bg-stone-50 text-stone-900 flex items-center justify-center px-6 py-20">
      <div className="max-w-xl text-center">

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white border border-stone-200 shadow-sm">
          <Compass size={30} className="text-stone-400" />
        </div>

        <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-stone-400">
          404
        </p>

        <h1 className="mt-3 text-4xl sm:text-5xl font-black tracking-tight text-stone-900">
          This page dropped out
        </h1>

        <p className="mt-4 text-stone-500 leading-relaxed">
          The link you followed doesn't lead anywhere on DormDrop. Head back
          to the marketplace{isLoggedIn ? "" : ", or learn what DormDrop is about"}.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">

          <Link
            to={isLoggedIn ? "/home" : "/about"}
            className="inline-flex items-center gap-2 rounded-2xl bg-stone-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-stone-800"
          >
            {isLoggedIn ? "Back to Explore" : "Learn about DormDrop"}
            <ArrowRight size={16} />
          </Link>

          {!isLoggedIn && (
            <Link
              to="/"
              className="inline-flex items-center rounded-2xl border border-stone-300 bg-white px-7 py-4 text-sm font-bold text-stone-800 transition hover:bg-stone-100"
            >
              Go to Home
            </Link>
          )}

        </div>

      </div>
    </section>
  );
}
