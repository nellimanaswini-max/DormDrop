import Navbar from "./Navbar";
import Footer from "./Footer";
import { useLocation } from "react-router-dom";

// These pages manage their own full-bleed width internally — the Layout
// wrapper should not constrain them with max-w-7xl or px/py padding.
const FULL_BLEED_ROUTES = ["/", "/about", "/privacy", "/terms", "/contact"];

export default function Layout({
  children,
  currentUser,
  setCurrentUser,
  unreadMessagesCount = 0,
}) {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";
  const isFullBleed = FULL_BLEED_ROUTES.includes(location.pathname);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {!isLandingPage && (
        <Navbar
          currentUser={currentUser}
          setCurrentUser={setCurrentUser}
          unreadMessagesCount={unreadMessagesCount}
        />
      )}

      <main className={`flex-1 w-full ${isFullBleed ? "" : "max-w-7xl mx-auto px-4 py-8"}`}>
        {children}
      </main>

      {!isLandingPage && <Footer />}
    </div>
  );
}
