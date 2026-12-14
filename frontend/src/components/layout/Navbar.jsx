import { useState } from "react";
import { motion } from "framer-motion";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Heart,
  Plus,
  MessageSquare,
  User,
  MapPin,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

// The logged-in marketplace home route — used by the brand-logo click.
const MARKETPLACE_HOME = "/home";

export default function Navbar({
  currentUser,
  setCurrentUser,
  unreadMessagesCount = 0,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isLoggedIn = Boolean(currentUser);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setCurrentUser(null);
    setDropdownOpen(false);
    navigate("/login");
  };

  // ── Brand click ────────────────────────────────────────────────────────────
  // Logged in  → stay inside the marketplace: reload the feed if we're already
  //              on the marketplace home, otherwise route there and scroll up.
  // Logged out → return to the public video landing page.
  const handleBrandClick = () => {
    setDropdownOpen(false);

    if (!isLoggedIn) {
      navigate("/");
      return;
    }

    if (location.pathname === MARKETPLACE_HOME) {
      // Already on the marketplace home — reload to reset the feed cleanly.
      window.location.reload();
      return;
    }

    navigate(MARKETPLACE_HOME);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const navItems = [
    {
      label: "Explore",
      icon: Sparkles,
      path: "/home",
    },
    {
      label: "Favorites",
      icon: Heart,
      path: "/favorites",
    },
    {
      label: "Drop Item",
      icon: Plus,
      path: "/create",
      highlight: true,
    },
    {
      label: "Messages",
      icon: MessageSquare,
      path: "/messages",
      badge: unreadMessagesCount,
    },
    {
      label: "Profile",
      icon: User,
      path: "/profile",
    },
  ];

  // ── GUEST MODE ─────────────────────────────────────────────────────────────
  // Logged-out visitors (on /login, /register, /about, /privacy, /terms,
  // /contact) see only the brand plus minimal auth links — no campus
  // selector or marketplace nav items.
  if (!isLoggedIn) {
    return (
      <motion.header
        initial={{ y: -25, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35 }}
        className="sticky top-0 z-40 w-full border-b border-stone-200/60 bg-white/80 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

          {/* Brand */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="flex items-center gap-2 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-stone-900 flex items-center justify-center text-white font-black text-sm">
              DD
            </div>

            <span className="hidden sm:block text-lg font-bold tracking-tight text-stone-900">
              DormDrop
            </span>
          </button>

          {/* Minimal auth links */}
          <div className="flex items-center gap-2">

            {location.pathname !== "/login" && (
              <NavLink
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition"
              >
                Login
              </NavLink>
            )}

            {location.pathname !== "/register" && (
              <NavLink
                to="/register"
                className="px-4 py-2 rounded-xl bg-stone-900 text-sm font-semibold text-white hover:bg-stone-800 transition"
              >
                Create account
              </NavLink>
            )}

          </div>

        </div>
      </motion.header>
    );
  }

  // ── LOGGED-IN MODE (full marketplace navbar) ───────────────────────────────
  return (
    <motion.header
      initial={{ y: -25, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="sticky top-0 z-40 w-full border-b border-stone-200/60 bg-white/80 backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

        {/* Logo */}

        <div className="flex items-center gap-5">

          <button
            type="button"
            onClick={handleBrandClick}
            className="flex items-center gap-2 cursor-pointer"
            title="Back to marketplace home"
          >
            <div className="w-9 h-9 rounded-xl bg-stone-900 flex items-center justify-center text-white font-black text-sm">
              DD
            </div>

            <span className="hidden sm:block text-lg font-bold tracking-tight text-stone-900">
              DormDrop
            </span>
          </button>

          <div className="hidden sm:block h-5 w-px bg-stone-200" />

          {/* Campus */}

          <div className="relative">

            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 transition"
            >
              <MapPin size={15} />

              <span className="text-xs font-semibold">
                {currentUser?.campus || "Your Campus"}
              </span>

              <ChevronDown size={14} />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0"
                  onClick={() => setDropdownOpen(false)}
                />

                <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl border border-stone-200 shadow-lg py-3 z-50">
                  <div className="px-4 py-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Your Campus
                    </p>

                    <p className="mt-1 text-sm font-bold text-stone-900">
                      {currentUser?.campus || "Not selected"}
                    </p>

                    {currentUser?.residenceHall && (
                      <p className="mt-1 text-xs text-stone-500">
                        {currentUser.residenceHall}
                      </p>
                    )}
                  </div>
                </div>

              </>
            )}

          </div>

        </div>

        {/* Navigation */}

        <nav className="flex items-center gap-2">

          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `${
                    item.highlight
                      ? isActive
                        ? "bg-stone-900 text-white"
                        : "bg-stone-100 hover:bg-stone-200 text-stone-900"
                      : isActive
                      ? "bg-stone-100 text-stone-900"
                      : "text-stone-500 hover:bg-stone-50 hover:text-stone-900"
                  } relative flex items-center gap-2 px-4 py-2 rounded-xl transition`
                }
              >
                <Icon size={18} />

                <span className="hidden lg:block text-sm font-medium">
                  {item.label}
                </span>

                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Admin link — visible only to admin users */}
          {currentUser?.role === "admin" && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `relative flex items-center gap-2 px-4 py-2 rounded-xl transition ${
                  isActive
                    ? "bg-amber-100 text-amber-900"
                    : "text-amber-700 hover:bg-amber-50 hover:text-amber-900"
                }`
              }
            >
              <ShieldCheck size={18} />
              <span className="hidden lg:block text-sm font-medium">Admin</span>
            </NavLink>
          )}

          {/* Logged-in user */}
          <div className="flex items-center gap-2 ml-2 pl-2 border-l border-stone-200">

            {/* Avatar bubble */}
            <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-200 text-sm font-black text-stone-700 border border-stone-300">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                (currentUser.name || "?").charAt(0).toUpperCase()
              )}
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-stone-900">
                {currentUser.name}
              </p>

              <p className="text-[11px] text-stone-500">
                {currentUser.campus}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl text-sm font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition"
            >
              Logout
            </button>

          </div>

        </nav>

      </div>
    </motion.header>
  );
}
