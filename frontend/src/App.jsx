import Landing from "./pages/Landing/Landing";
import Register from "./pages/Register/Register";
import Login from "./pages/Login/Login";
import About from "./pages/About/About";
import Privacy from "./pages/Legal/Privacy";
import Terms from "./pages/Legal/Terms";
import Contact from "./pages/Contact/Contact";
import NotFound from "./pages/NotFound/NotFound";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import ProtectedRoute from "./components/ProtectedRoute";
import ItemDetails from "./pages/ItemDetails/ItemDetails";
import Layout from "./components/layout/Layout";
import CreateListing from "./pages/CreateListing/CreateListing";
import EditListing from "./pages/EditListing/EditListing";
import Profile from "./pages/Profile/Profile";
import Home from "./pages/Home/Home";
import Favorites from "./pages/Favorites/Favorites";
import toast, { Toaster } from "react-hot-toast";
import api from "./services/api";
import Messages from "./pages/Messages/Messages";

const playNotificationSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      1174.66,
      ctx.currentTime + 0.12
    );

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch (error) {
    console.error("Notification sound error:", error);
  }
};

export default function App() {
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [listings, setListings] = useState([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const lastNotifiedMessageIdRef = useRef(null);
  const initialCheckDoneRef = useRef(false);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const user = localStorage.getItem("user");
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const response = await api.get("/listings");
        const data = Array.isArray(response.data.listings) ? response.data.listings : [];
        setListings(data.map(item => ({
          ...item,
          id: item._id || item.id || item.listingId
        })));
      } catch (error) {
        console.error("Failed to fetch listings:", error);
        setListings([]);
      }
    };

    fetchListings();
  }, []);

  // Load persisted favorites from MongoDB whenever the user logs in or out.
  useEffect(() => {
    if (!currentUser) {
      setFavorites([]);
      return;
    }

    const fetchFavorites = async () => {
      setFavoritesLoading(true);
      try {
        const response = await api.get("/favorites");
        const ids = Array.isArray(response.data.favorites)
          ? response.data.favorites.map((id) => String(id))
          : [];
        setFavorites(ids);
      } catch (error) {
        console.error("Failed to fetch favorites:", error);
        // Don't wipe existing state on a transient network error.
      } finally {
        setFavoritesLoading(false);
      }
    };

    fetchFavorites();
  }, [currentUser]);

  const refreshUnreadCount = useCallback(async (notifyOnNew = false) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await api.get("/messages/unread/count");
      const count = response.data?.unreadCount || 0;
      const latest = response.data?.latestMessage;

      setUnreadMessagesCount(count);

      if (latest?._id) {
        const isViewingSameChat =
          activeConversationId &&
          String(latest.conversation) === String(activeConversationId);

        if (
          notifyOnNew &&
          initialCheckDoneRef.current &&
          !isViewingSameChat &&
          String(lastNotifiedMessageIdRef.current) !== String(latest._id)
        ) {
          // Respect notification settings stored in currentUser / localStorage
          const storedUser = (() => {
            try { return JSON.parse(localStorage.getItem("user") || "null"); }
            catch { return null; }
          })();
          const notifSettings = storedUser?.settings?.notifications;
          const messagesEnabled = notifSettings?.messages !== false;
          const soundEnabled    = notifSettings?.sound    !== false;

          if (messagesEnabled) {
            const senderName = latest.sender?.name || "Someone";
            if (soundEnabled) playNotificationSound();
            toast(`💬 New message from ${senderName}: "${latest.text}"`, {
              duration: 4500,
            });
          }
        }
        lastNotifiedMessageIdRef.current = latest._id;
      }

      initialCheckDoneRef.current = true;
    } catch (error) {
      console.error("Unread count check failed:", error);
    }
  }, [activeConversationId]);

  useEffect(() => {
    if (!currentUser) {
      lastNotifiedMessageIdRef.current = null;
      initialCheckDoneRef.current = false;
      return;
    }

    const initialTimer = setTimeout(() => {
      refreshUnreadCount(false);
    }, 0);

    const interval = setInterval(() => {
      refreshUnreadCount(true);
    }, 3000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [currentUser, refreshUnreadCount]);

  const addListing = (listing) => {
    if (!listing) return;

    setListings(prev => [
      {
        ...listing,
        id: listing._id || listing.id || listing.listingId
      },
      ...prev
    ]);
  };

  const updateListing = (updatedListing) => {
    if (!updatedListing) return;

    const updatedId =
      updatedListing._id ||
      updatedListing.id ||
      updatedListing.listingId;

    setListings(prev =>
      prev.map(item => {
        const itemId = item._id || item.id || item.listingId;

        return String(itemId) === String(updatedId)
          ? {
              ...updatedListing,
              id: updatedId
            }
          : item;
      })
    );
  };

  const deleteListing = async (id) => {
    try {
      await api.delete(`/listings/${id}`);

      setListings(prev =>
        prev.filter(
          item =>
            String(item._id || item.id || item.listingId) !== String(id)
        )
      );

      return true;
    } catch (error) {
      console.error("Delete listing error:", error);
      throw error;
    }
  };

  const toggleFavorite = async (id) => {
    if (!id) return;

    // Optimistic update so the UI responds instantly.
    const wasAlreadyFavorited = favorites.some((x) => String(x) === String(id));
    setFavorites((prev) =>
      wasAlreadyFavorited
        ? prev.filter((x) => String(x) !== String(id))
        : [...prev, String(id)]
    );

    try {
      const response = await api.post(`/favorites/${id}`);
      // Sync with the authoritative list returned by the server.
      const updated = Array.isArray(response.data.favorites)
        ? response.data.favorites.map((fid) => String(fid))
        : [];
      setFavorites(updated);

      toast(wasAlreadyFavorited ? "Removed from favorites" : "Added to favorites ❤️", {
        duration: 2000,
      });
    } catch (error) {
      // Roll back the optimistic update on failure.
      setFavorites((prev) =>
        wasAlreadyFavorited
          ? [...prev, String(id)]
          : prev.filter((x) => String(x) !== String(id))
      );

      const message =
        error.response?.data?.message || "Could not update favorites.";
      toast.error(message);
      console.error("Toggle favorite error:", error);
    }
  };

  // Keeps both React state and localStorage in sync after a profile edit.
  const updateCurrentUser = (updatedUser) => {
    setCurrentUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  // Calls PATCH /api/listings/:id/status and syncs listings state immediately.
  const updateListingStatus = async (id, status) => {
    const response = await api.patch(`/listings/${id}/status`, { status });
    const updatedListing = response.data.listing;
    updateListing({
      ...updatedListing,
      id: updatedListing._id || updatedListing.id,
    });
    return updatedListing;
  };

  const displayedUnreadCount = currentUser ? unreadMessagesCount : 0;

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />

      <Layout
        currentUser={currentUser}
        setCurrentUser={setCurrentUser}
        unreadMessagesCount={displayedUnreadCount}
      >
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route path="/about" element={<About />} />

          {/* Public legal & support pages */}
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/contact" element={<Contact />} />

          <Route
            path="/login"
            element={<Login setCurrentUser={setCurrentUser} />}
          />

          <Route path="/register" element={<Register />} />

          <Route
            path="/home"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <Home
                  listings={listings}
                  favorites={favorites}
                  onFavoriteToggle={toggleFavorite}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/listing/:id"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <ItemDetails
                  listings={listings}
                  favorites={favorites}
                  onFavoriteToggle={toggleFavorite}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/listing/:id/edit"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <EditListing updateListing={updateListing} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/create"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <CreateListing addListing={addListing} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/favorites"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <Favorites
                  listings={listings}
                  favorites={favorites}
                  onFavoriteToggle={toggleFavorite}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <Profile
                  currentUser={currentUser}
                  updateCurrentUser={updateCurrentUser}
                  listings={listings}
                  favorites={favorites}
                  deleteListing={deleteListing}
                  updateListingStatus={updateListingStatus}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <Messages
                  onMessagesRead={() => refreshUnreadCount(false)}
                  onSelectConversation={(convId) => setActiveConversationId(convId)}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Friendly fallback — MUST be last */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}