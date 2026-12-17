import {
  MapPin,
  Home,
  Heart,
  Star,
  MessageCircle,
  Package,
  Pencil,
  ShieldCheck,
  LockKeyhole,
  Bell,
  Eye,
  CreditCard,
  LogOut,
  Plus,
  ChevronRight,
  Camera,
  Trash2,
  X,
  UploadCloud,
  Link,
  Tag,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useRef, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import api, { uploadImage } from "../../services/api";

import { CAMPUSES, getCampus, getDomainHint } from "../../config/campuses";

// CAMPUS_OPTIONS alias keeps the rest of the file working without changes
const CAMPUS_OPTIONS = CAMPUSES;

// ── Star display (read-only) ───────────────────────────────────────────────────
function StarDisplay({ rating, max = 5 }) {
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={`text-sm leading-none ${
            i < Math.round(rating) ? "text-amber-400" : "text-stone-200"
          }`}
        >
          ★
        </span>
      ))}
    </span>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function Profile({
  currentUser: currentUserProp,
  updateCurrentUser,
  listings = [],
  favorites = [],
  deleteListing,
  updateListingStatus,
}) {
  const navigate = useNavigate();

  const currentUser = currentUserProp ?? (() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  })();

  const userName      = currentUser?.name          || "Student";
  const userEmail     = currentUser?.email         || "No email available";
  const campus        = currentUser?.campus        || "Campus not available";
  const residenceHall = currentUser?.residenceHall || "Not specified";
  const avatar        = currentUser?.avatar        || "";
  const currentUserId = currentUser?._id || currentUser?.id;

  // ── Edit Profile modal ────────────────────────────────────────────────────
  const [editOpen, setEditOpen]         = useState(false);
  const [saving, setSaving]             = useState(false);
  const [avatarTab, setAvatarTab]       = useState("file");
  const [formName, setFormName]         = useState("");
  const [formCampus, setFormCampus]     = useState("");
  const [formHall, setFormHall]         = useState("");
  const [formAvatar, setFormAvatar]     = useState("");
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const fileInputRef = useRef(null);

  const openEdit = () => {
    setFormName(currentUser?.name          || "");
    setFormCampus(currentUser?.campus      || "");
    setFormHall(currentUser?.residenceHall || "");
    setFormAvatar(currentUser?.avatar      || "");
    setAvatarUrlInput(currentUser?.avatar  || "");
    setAvatarTab("file");
    setEditOpen(true);
  };

  const closeEdit = () => { if (!saving) setEditOpen(false); };

  // File → Cloudinary (preferred) → canvas Data URL (fallback when 503)
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    // ── Try Cloudinary first ────────────────────────────────────────────────
    setAvatarUploading(true);
    const upToast = toast.loading("Uploading avatar…");
    try {
      const result = await uploadImage(file);
      setFormAvatar(result.url);
      setAvatarUrlInput(result.url);
      toast.success("Avatar uploaded to cloud.", { id: upToast });
      e.target.value = "";
      return;
    } catch (err) {
      if (err.cloudinaryUnavailable) {
        toast("Cloud storage not configured — using local preview.", {
          id: upToast, icon: "ℹ️", duration: 3000,
        });
      } else {
        toast.error(err.response?.data?.message || "Avatar upload failed.", { id: upToast });
        console.error("Avatar upload error:", err);
        e.target.value = "";
        return;
      }
    } finally {
      setAvatarUploading(false);
    }

    // ── Fallback: canvas Data URL (existing behaviour) ──────────────────────
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 400;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          if (width > height) { height = Math.round((height * MAX) / width); width = MAX; }
          else                { width  = Math.round((width  * MAX) / height); height = MAX; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) { toast.error("Could not process image."); return; }
        ctx.drawImage(img, 0, 0, width, height);
        setFormAvatar(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => toast.error("Could not load this image.");
      img.src = reader.result;
    };
    reader.onerror = () => toast.error("Could not read the file.");
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const applyAvatarUrl = () => {
    const val = avatarUrlInput.trim();
    if (!val) { setFormAvatar(""); return; }
    if (!val.startsWith("http://") && !val.startsWith("https://") && !val.startsWith("data:")) {
      toast.error("Please enter a valid image URL."); return;
    }
    setFormAvatar(val);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formName.trim()) { toast.error("Name cannot be empty."); return; }
    setSaving(true);
    try {
      const response = await api.put("/auth/profile", {
        name: formName.trim(),
        campus: formCampus.trim(),
        residenceHall: formHall.trim(),
        avatar: formAvatar,
      });
      updateCurrentUser(response.data.user);
      toast.success("Profile updated!");
      setEditOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save profile.");
      console.error("Update Profile Error:", error);
    } finally {
      setSaving(false);
    }
  };

  // ── Listings ──────────────────────────────────────────────────────────────
  const myListings = Array.isArray(listings)
    ? listings.filter((listing) => {
        const seller = listing?.seller;
        const sellerId    = seller?._id || seller?.id || seller;
        const sellerEmail = seller?.email?.toLowerCase();
        return (
          (currentUserId && sellerId && String(sellerId) === String(currentUserId)) ||
          (userEmail && sellerEmail && sellerEmail === userEmail.toLowerCase())
        );
      })
    : [];

  const favoriteListings = Array.isArray(listings)
    ? listings.filter((listing) => {
        const id = listing?._id || listing?.id || listing?.listingId;
        return favorites.some((f) => String(f) === String(id));
      })
    : [];

  // ── Status toggle ─────────────────────────────────────────────────────────
  const [togglingStatus, setTogglingStatus] = useState({});

  const handleToggleStatus = async (listing) => {
    const id = listing?._id || listing?.id || listing?.listingId;
    if (!id) return;
    const newStatus = (listing?.status || "Available") === "Available" ? "Sold" : "Available";
    setTogglingStatus((prev) => ({ ...prev, [id]: true }));
    try {
      await updateListingStatus(id, newStatus);
      toast.success(`Marked as ${newStatus}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update status.");
      console.error("Toggle status error:", error);
    } finally {
      setTogglingStatus((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDelete = async (listing) => {
    const id = listing?._id || listing?.id || listing?.listingId;
    if (!id) return toast.error("Listing ID not found.");
    if (!window.confirm(`Delete "${listing?.title || "this listing"}"?`)) return;
    try {
      await deleteListing(id);
      toast.success("Listing deleted successfully.");
    } catch { toast.error("Failed to delete listing."); }
  };

  const handleEdit = (listing) => {
    const id = listing?._id || listing?.id || listing?.listingId;
    if (id) navigate(`/listing/${id}/edit`);
  };

  // ── Reviews received ──────────────────────────────────────────────────────
  const [myReviews, setMyReviews]           = useState([]);
  const [myAvgRating, setMyAvgRating]       = useState(currentUser?.averageRating ?? 4.0);
  const [myReviewsCount, setMyReviewsCount] = useState(currentUser?.reviewsCount  || 0);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    if (!currentUserId) return;
    const fetch = async () => {
      setReviewsLoading(true);
      try {
        const res = await api.get(`/reviews/seller/${currentUserId}`);
        setMyReviews(res.data.reviews || []);
        setMyAvgRating(res.data.averageRating ?? 4.0);
        setMyReviewsCount(res.data.reviewsCount || 0);
      } catch (err) {
        console.error("Fetch own reviews error:", err);
      } finally {
        setReviewsLoading(false);
      }
    };
    fetch();
  }, [currentUserId]);

  // Update a single review in myReviews (after a reply is posted)
  const handleReplyPosted = useCallback((updatedReview) => {
    setMyReviews((prev) =>
      prev.map((r) => (r._id === updatedReview._id ? updatedReview : r))
    );
  }, []);

  // ── Settings modals ───────────────────────────────────────────────────────
  // Helper: get current settings with safe defaults
  const getSettings = () => ({
    notifications: {
      messages: true,
      sound:    true,
      reviews:  true,
      ...(currentUser?.settings?.notifications || {}),
    },
    privacy: {
      showEmail:           true,
      showResidenceHall:   true,
      allowDirectMessages: true,
      ...(currentUser?.settings?.privacy || {}),
    },
    payments: {
      upiId:           "",
      preferredMethod: "UPI",
      acceptingOffers: true,
      ...(currentUser?.settings?.payments || {}),
    },
  });

  // ── Password modal ──────────────────────────────────────────────────────
  const [pwdOpen, setPwdOpen]           = useState(false);
  const [pwdCurrent, setPwdCurrent]     = useState("");
  const [pwdNew, setPwdNew]             = useState("");
  const [pwdConfirm, setPwdConfirm]     = useState("");
  const [pwdSaving, setPwdSaving]       = useState(false);

  const openPwd  = () => { setPwdCurrent(""); setPwdNew(""); setPwdConfirm(""); setPwdOpen(true); };
  const closePwd = () => {
    if (pwdSaving) return;
    // Clear sensitive state whenever the modal is dismissed (cancel OR ESC).
    setPwdCurrent("");
    setPwdNew("");
    setPwdConfirm("");
    setPwdOpen(false);
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!pwdCurrent || !pwdNew || !pwdConfirm) {
      toast.error("Please fill in all password fields."); return;
    }
    if (pwdNew.length < 6) {
      toast.error("New password must be at least 6 characters."); return;
    }
    if (pwdNew !== pwdConfirm) {
      toast.error("New passwords do not match."); return;
    }
    setPwdSaving(true);
    try {
      await api.put("/auth/password", { currentPassword: pwdCurrent, newPassword: pwdNew });
      toast.success("Password updated successfully!");
      // Clear sensitive fields before closing.
      setPwdCurrent("");
      setPwdNew("");
      setPwdConfirm("");
      setPwdOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update password.");
      console.error("Password update error:", err);
    } finally {
      setPwdSaving(false);
    }
  };

  // ── Notifications modal ─────────────────────────────────────────────────
  const [notifOpen, setNotifOpen]   = useState(false);
  const [notifForm, setNotifForm]   = useState({});
  const [notifSaving, setNotifSaving] = useState(false);

  const openNotif = () => { setNotifForm({ ...getSettings().notifications }); setNotifOpen(true); };
  const closeNotif = () => { if (!notifSaving) setNotifOpen(false); };

  const handleNotifSave = async (e) => {
    e.preventDefault();
    setNotifSaving(true);
    try {
      const res = await api.put("/auth/settings", { notifications: notifForm });
      updateCurrentUser(res.data.user);
      toast.success("Notification settings saved!");
      setNotifOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save settings.");
      console.error("Notif settings error:", err);
    } finally {
      setNotifSaving(false);
    }
  };

  // ── Privacy modal ───────────────────────────────────────────────────────
  const [privOpen, setPrivOpen]     = useState(false);
  const [privForm, setPrivForm]     = useState({});
  const [privSaving, setPrivSaving] = useState(false);

  const openPriv = () => { setPrivForm({ ...getSettings().privacy }); setPrivOpen(true); };
  const closePriv = () => { if (!privSaving) setPrivOpen(false); };

  const handlePrivSave = async (e) => {
    e.preventDefault();
    setPrivSaving(true);
    try {
      const res = await api.put("/auth/settings", { privacy: privForm });
      updateCurrentUser(res.data.user);
      toast.success("Privacy settings saved!");
      setPrivOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save settings.");
      console.error("Privacy settings error:", err);
    } finally {
      setPrivSaving(false);
    }
  };

  // ── Payments modal ──────────────────────────────────────────────────────
  const [payOpen, setPayOpen]       = useState(false);
  const [payForm, setPayForm]       = useState({});
  const [paySaving, setPaySaving]   = useState(false);

  const openPay = () => { setPayForm({ ...getSettings().payments }); setPayOpen(true); };
  const closePay = () => { if (!paySaving) setPayOpen(false); };

  const handlePaySave = async (e) => {
    e.preventDefault();
    setPaySaving(true);
    try {
      const res = await api.put("/auth/settings", { payments: payForm });
      updateCurrentUser(res.data.user);
      toast.success("Payment settings saved!");
      setPayOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save settings.");
      console.error("Payment settings error:", err);
    } finally {
      setPaySaving(false);
    }
  };

  // ── Campus verification modal ─────────────────────────────────────────────
  const [verifyOpen, setVerifyOpen]       = useState(false);
  const [verifyStep, setVerifyStep]       = useState(1); // 1 = send OTP, 2 = confirm OTP
  const [verifyEmail, setVerifyEmail]     = useState("");
  const [otpInput, setOtpInput]           = useState("");
  const [verifySending, setVerifySending] = useState(false);
  const [verifyConfirming, setVerifyConfirming] = useState(false);

  const domainHint = getDomainHint(campus); // e.g. "@mlrit.ac.in"
  const campusEntry = getCampus(campus);
  const verificationSupported = campusEntry && campusEntry.domains.length > 0;

  const openVerify = () => {
    setVerifyStep(1);
    setVerifyEmail(currentUser?.email || "");
    setOtpInput("");
    setVerifyOpen(true);
  };
  const closeVerify = () => {
    if (verifySending || verifyConfirming) return;
    setVerifyOpen(false);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!verifyEmail.trim()) { toast.error("Please enter your college email."); return; }
    setVerifySending(true);
    try {
      const res = await api.post("/auth/verify-campus/send-otp", { collegeEmail: verifyEmail.trim() });
      toast.success(res.data.message || "Code sent!");
      setVerifyStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send verification code.");
      console.error("Send OTP error:", err);
    } finally {
      setVerifySending(false);
    }
  };

  const handleConfirmOtp = async (e) => {
    e.preventDefault();
    if (!otpInput.trim()) { toast.error("Please enter the 6-digit code."); return; }
    setVerifyConfirming(true);
    try {
      const res = await api.post("/auth/verify-campus/confirm-otp", { otp: otpInput.trim() });
      updateCurrentUser(res.data.user);
      toast.success("Campus verified! 🎓");
      setVerifyOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid or expired code.");
      console.error("Confirm OTP error:", err);
    } finally {
      setVerifyConfirming(false);
    }
  };

  const handleLogout = () => {
    if (!window.confirm("Are you sure you want to logout?")) return;
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    toast.success("Logged out successfully.");
    navigate("/login");
  };

  // ── Helpers to check ownership ────────────────────────────────────────────
  const isOwner = (listing) => {
    const seller    = listing?.seller;
    const sellerId  = seller?._id || seller?.id || seller;
    const sellerEmail = seller?.email?.toLowerCase();
    return (
      (currentUserId && sellerId && String(sellerId) === String(currentUserId)) ||
      (userEmail && sellerEmail && sellerEmail === userEmail.toLowerCase())
    );
  };

  // ── ListingPreview card ───────────────────────────────────────────────────
  const ListingPreview = ({ listing, showOwnerControls = false }) => {
    const id           = listing?._id || listing?.id || listing?.listingId;
    const listingStatus = listing?.status || "Available";
    const isSold       = listingStatus === "Sold";
    const isToggling   = togglingStatus[id] || false;
    const image        =
      listing?.image && !listing.image.startsWith("blob:")
        ? listing.image
        : "https://placehold.co/600x600/F5F5F4/444?text=DormDrop";

    return (
      <div className="group overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
        <div className="relative aspect-square overflow-hidden bg-stone-100">
          <img
            src={image}
            alt={listing?.title || "Listing"}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />

          {/* Condition badge */}
          <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-stone-800 shadow">
            {listing?.condition || "Good"}
          </span>

          {/* Status badge */}
          <span
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
              isSold ? "bg-red-600 text-white" : "bg-emerald-500 text-white"
            }`}
          >
            {listingStatus}
          </span>

          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-[11px] text-white backdrop-blur">
            <MapPin size={11} />
            {listing?.campus || listing?.seller?.campus || campus}
          </div>
        </div>

        <div className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
            {listing?.category || "Other"}
          </p>
          <h3 className="mt-2 line-clamp-1 text-lg font-black text-stone-900">
            {listing?.title || "Untitled Item"}
          </h3>
          <p className="mt-2 text-2xl font-black text-stone-900">
            {listing?.isDonation ? "Free" : `₹${listing?.price ?? 0}`}
          </p>

          {/* Owner controls — ONLY shown for the seller's own listings */}
          {showOwnerControls && isOwner(listing) ? (
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-stone-100 pt-4">
              <button
                onClick={() => handleEdit(listing)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 px-2 py-2.5 text-xs font-bold text-stone-800 hover:bg-stone-100"
              >
                <Pencil size={13} />Edit
              </button>

              <button
                onClick={() => handleToggleStatus(listing)}
                disabled={isToggling}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition disabled:opacity-60 ${
                  isSold
                    ? "border border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    : "border border-amber-300 text-amber-700 hover:bg-amber-50"
                }`}
              >
                <Tag size={13} />
                {isToggling ? "…" : isSold ? "Available" : "Sold"}
              </button>

              <button
                onClick={() => handleDelete(listing)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-2 py-2.5 text-xs font-bold text-white hover:bg-red-700"
              >
                <Trash2 size={13} />Delete
              </button>
            </div>
          ) : (
            /* Read-only footer — shown in Favorites and for non-owner listings */
            <div className="mt-5 border-t border-stone-100 pt-4">
              <button
                onClick={() => navigate(`/listing/${id}`)}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 px-3 py-2.5 text-sm font-bold text-stone-800 hover:bg-stone-100"
              >
                View Details
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {/* Page heading */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Account</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-stone-900 sm:text-5xl">
            Your Profile
          </h1>
          <p className="mt-3 text-base text-stone-500">
            Manage your account, listings, favorites and marketplace activity.
          </p>
        </div>

        {/* Profile card */}
        <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
          <div className="h-28 border-b border-stone-200 bg-gradient-to-r from-stone-100 via-stone-50 to-white" />
          <div className="px-6 pb-8 sm:px-10">
            <div className="-mt-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
                <div className="relative">
                  <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-stone-200 text-4xl font-black text-stone-700 shadow-xl">
                    {avatar
                      ? <img src={avatar} alt={userName} className="h-full w-full object-cover" />
                      : userName.charAt(0).toUpperCase()
                    }
                  </div>
                  <button
                    onClick={openEdit}
                    className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-stone-900 text-white shadow-lg hover:bg-stone-700 transition"
                    title="Edit profile"
                  >
                    <Camera size={15} />
                  </button>
                </div>

                <div className="pb-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-3xl font-black tracking-tight text-stone-900">{userName}</h2>
                    {currentUser?.verified && <ShieldCheck size={21} className="text-emerald-500" />}
                  </div>
                  <p className="mt-1 text-base font-medium text-stone-500">{userEmail}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700">
                      <MapPin size={14} />{campus}
                    </span>
                    <span className="flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700">
                      <Home size={14} />{residenceHall}
                    </span>
                    {/* Campus verification badge */}
                    {currentUser?.isCampusVerified ? (
                      <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700">
                        <ShieldCheck size={14} />Verified Student
                      </span>
                    ) : verificationSupported ? (
                      <button
                        type="button"
                        onClick={openVerify}
                        className="flex items-center gap-1.5 rounded-full border border-dashed border-stone-400 px-4 py-2 text-sm font-semibold text-stone-500 hover:border-stone-600 hover:text-stone-900 transition"
                      >
                        <ShieldCheck size={14} />Verify Campus Email
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                onClick={openEdit}
                className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-800 shadow-sm hover:bg-stone-50 transition"
              >
                <Pencil size={16} />Edit Profile
              </button>
            </div>
          </div>
        </section>

        {/* Stats — reviewsCount pulled live from API */}
        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={<Package size={21} />}       label="My Listings"   value={myListings.length} />
          <StatCard icon={<Heart size={21} />}         label="Favorites"     value={favoriteListings.length} />
          <StatCard
            icon={<Star size={21} />}
            label="Avg Rating"
            value={myAvgRating.toFixed(1)}
          />
          <StatCard icon={<MessageCircle size={21} />} label="Reviews"       value={myReviewsCount} />
        </section>

        {/* My Listings — owner controls visible */}
        <section className="mt-12">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Marketplace</p>
              <h2 className="mt-1 text-3xl font-black text-stone-900">My Listings</h2>
              <p className="mt-2 text-sm text-stone-500">Items you've posted on DormDrop.</p>
            </div>
            <button
              onClick={() => navigate("/create")}
              className="flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-bold text-white hover:bg-stone-800"
            >
              <Plus size={17} />Add Item
            </button>
          </div>

          {myListings.length === 0 ? (
            <EmptyState
              title="No listings yet"
              text="Your posted items will appear here."
              button="Create Your First Listing"
              onClick={() => navigate("/create")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {myListings.map((listing) => (
                <ListingPreview
                  key={listing?._id || listing?.id}
                  listing={listing}
                  showOwnerControls
                />
              ))}
            </div>
          )}
        </section>

        {/* Favorites — read-only, no owner controls */}
        <section className="mt-14">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Saved</p>
              <h2 className="mt-1 text-3xl font-black">Favorites</h2>
            </div>
            <button onClick={() => navigate("/favorites")} className="text-sm font-bold text-stone-700 hover:text-black">
              View All →
            </button>
          </div>

          {favoriteListings.length === 0 ? (
            <EmptyState
              title="No favorites yet"
              text="Save items you want to come back to."
              button="Explore Listings"
              onClick={() => navigate("/home")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {favoriteListings.slice(0, 4).map((listing) => (
                /* showOwnerControls intentionally omitted (defaults to false) */
                <ListingPreview key={listing?._id || listing?.id} listing={listing} />
              ))}
            </div>
          )}
        </section>

        {/* Reviews received */}
        <section className="mt-14">
          <div className="mb-6 flex flex-col gap-1">
            <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Reputation</p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-black text-stone-900">Reviews Received</h2>
              <div className="flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1">
                <span className="text-amber-400 text-base leading-none">★</span>
                <span className="font-black text-stone-900">{myAvgRating.toFixed(1)}</span>
                {myReviewsCount > 0 && (
                  <span className="text-xs text-stone-400">({myReviewsCount})</span>
                )}
                {myReviewsCount === 0 && (
                  <span className="text-xs text-stone-400">baseline</span>
                )}
              </div>
            </div>
            <p className="text-sm text-stone-500">What other students say about you as a seller.</p>
          </div>

          {reviewsLoading ? (
            <div className="py-8 text-center text-stone-400 text-sm">Loading reviews…</div>
          ) : myReviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              text="Sell items to start building your campus reputation."
              button="Post a Listing"
              onClick={() => navigate("/create")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myReviews.map((review) => (
                <ProfileReviewCard
                  key={review._id}
                  review={review}
                  onReplyPosted={handleReplyPosted}
                />
              ))}
            </div>
          )}
        </section>

        {/* Account info + Settings */}
        <section className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Account</p>
            <h2 className="mt-1 text-2xl font-black">Account Information</h2>
            <div className="mt-4">
              <InfoRow label="Full Name"      value={userName} />
              <InfoRow label="Email"          value={userEmail} />
              <InfoRow label="Campus"         value={campus} />
              <InfoRow label="Residence Hall" value={residenceHall} />
              <InfoRow label="Status"         value={currentUser?.verified ? "Verified Student" : "Not Verified"} />
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Preferences</p>
            <h2 className="mt-1 text-2xl font-black">Settings</h2>
            <div className="mt-4">
              <SettingRow icon={<Pencil size={18} />}      title="Edit Profile"        text="Update your personal information" onClick={openEdit} />
              <SettingRow icon={<LockKeyhole size={18} />} title="Password & Security" text="Keep your account secure"            onClick={openPwd} />
              <SettingRow icon={<Bell size={18} />}        title="Notifications"       text="Manage alerts and updates"           onClick={openNotif} />
              <SettingRow icon={<Eye size={18} />}         title="Privacy"             text="Control your profile visibility"     onClick={openPriv} />
              <SettingRow icon={<CreditCard size={18} />}  title="Payments"            text="Manage marketplace transactions"     onClick={openPay} />
            </div>
          </div>
        </section>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="mt-8 flex w-full items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 text-left hover:bg-red-100"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-red-500">
              <LogOut size={18} />
            </div>
            <div>
              <p className="font-bold text-red-600">Log Out</p>
              <p className="text-xs text-red-400">Sign out from your DormDrop account</p>
            </div>
          </div>
          <ChevronRight size={19} className="text-red-400" />
        </button>

        <footer className="py-10 text-center text-xs text-stone-400">
          DormDrop · Your campus marketplace
        </footer>
      </main>

      {/* ── Edit Profile Modal ──────────────────────────────────────────────── */}
      {editOpen && (        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeEdit(); }}
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden">

            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Edit Profile</h2>
                <p className="text-xs text-stone-400 mt-0.5">Changes save to your account instantly.</p>
              </div>
              <button onClick={closeEdit} disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
              <form onSubmit={handleSave} id="edit-profile-form">

                {/* Avatar preview */}
                <div className="flex flex-col items-center gap-3 mb-6">
                  <div className="relative h-24 w-24">
                    <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-stone-100 bg-stone-200 flex items-center justify-center text-3xl font-black text-stone-600 shadow">
                      {formAvatar
                        ? <img src={formAvatar} alt="Avatar preview" className="h-full w-full object-cover" onError={() => setFormAvatar("")} />
                        : formName.charAt(0).toUpperCase() || "?"
                      }
                    </div>
                    {formAvatar && (
                      <button type="button"
                        onClick={() => { setFormAvatar(""); setAvatarUrlInput(""); }}
                        className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                        title="Remove avatar">
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-stone-400">Profile Photo</p>
                </div>

                {/* Avatar tabs */}
                <div className="mb-5">
                  <div className="flex rounded-xl overflow-hidden border border-stone-200 mb-3">
                    <button type="button" onClick={() => setAvatarTab("file")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold transition ${avatarTab === "file" ? "bg-stone-900 text-white" : "text-stone-500 hover:bg-stone-50"}`}>
                      <UploadCloud size={15} />Upload File
                    </button>
                    <button type="button" onClick={() => setAvatarTab("url")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold transition ${avatarTab === "url" ? "bg-stone-900 text-white" : "text-stone-500 hover:bg-stone-50"}`}>
                      <Link size={15} />Image URL
                    </button>
                  </div>

                  {avatarTab === "file" ? (
                    <label className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 transition ${
                      avatarUploading
                        ? "border-stone-400 opacity-60 cursor-wait"
                        : "border-stone-300 cursor-pointer hover:border-stone-500"
                    }`}>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                        onChange={handleAvatarFile} disabled={avatarUploading} />
                      <UploadCloud size={28} className={`text-stone-400 ${avatarUploading ? "animate-pulse" : ""}`} />
                      <p className="text-sm font-semibold text-stone-600">
                        {avatarUploading ? "Uploading…" : "Click to upload"}
                      </p>
                      <p className="text-xs text-stone-400">JPG, PNG · max 5 MB</p>
                    </label>
                  ) : (
                    <div className="flex gap-2">
                      <input type="text" value={avatarUrlInput} onChange={(e) => setAvatarUrlInput(e.target.value)}
                        placeholder="https://example.com/photo.jpg"
                        className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none" />
                      <button type="button" onClick={applyAvatarUrl}
                        className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition">
                        Apply
                      </button>
                    </div>
                  )}
                </div>

                {/* Name */}
                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} required
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="Your full name" />
                </div>

                {/* Campus dropdown */}
                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Campus
                  </label>
                  <select value={formCampus} onChange={(e) => setFormCampus(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 focus:border-stone-500 focus:outline-none bg-white">
                    <option value="" disabled>Select your campus</option>
                    {CAMPUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                    {formCampus && !CAMPUS_OPTIONS.some((o) => o.value === formCampus) && (
                      <option value={formCampus}>{formCampus}</option>
                    )}
                  </select>
                </div>

                {/* Residence Hall */}
                <div className="mb-6">
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Residence Hall
                  </label>
                  <input type="text" value={formHall} onChange={(e) => setFormHall(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="e.g. North Hall A" />
                </div>

              </form>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closeEdit} disabled={saving}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="edit-profile-form" disabled={saving}
                className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── Campus Verification Modal ───────────────────────────────────────── */}
      {verifyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeVerify(); }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Verify Campus Email</h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  {verifyStep === 1
                    ? `Prove you're a ${campusEntry?.label || campus} student.`
                    : "Enter the 6-digit code sent to your college email."}
                </p>
              </div>
              <button onClick={closeVerify} disabled={verifySending || verifyConfirming}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>

            <div className="px-6 py-5">
              {verifyStep === 1 ? (
                <form onSubmit={handleSendOtp} id="verify-send-form" className="space-y-4">
                  <div className="rounded-xl bg-stone-50 border border-stone-200 px-4 py-3 text-sm">
                    <p className="font-semibold text-stone-700">
                      Selected campus: <span className="text-stone-900">{campusEntry?.label || campus}</span>
                    </p>
                    {domainHint && (
                      <p className="mt-1 text-stone-500">
                        Required domain: <span className="font-mono font-bold text-stone-700">{domainHint}</span>
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                      College Email Address
                    </label>
                    <input
                      type="email"
                      value={verifyEmail}
                      onChange={(e) => setVerifyEmail(e.target.value)}
                      required
                      autoComplete="email"
                      className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                      placeholder={domainHint ? `you${domainHint}` : "your@college.edu"}
                    />
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConfirmOtp} id="verify-confirm-form" className="space-y-4">
                  <div className="text-center py-2">
                    <p className="text-sm text-stone-500">Code sent to</p>
                    <p className="font-bold text-stone-900 mt-0.5">{verifyEmail}</p>
                    <p className="text-xs text-stone-400 mt-2">
                      Check your inbox (and Spam/Junk folder) — the code expires in 10 minutes.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      required
                      maxLength={6}
                      autoFocus
                      className="w-full rounded-xl border border-stone-300 px-4 py-3 text-2xl font-black tracking-[0.3em] text-center text-stone-900 focus:border-stone-500 focus:outline-none"
                      placeholder="000000"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => { setVerifyStep(1); setOtpInput(""); }}
                    className="text-xs text-stone-400 underline underline-offset-2 hover:text-stone-700"
                  >
                    ← Use a different email
                  </button>
                </form>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closeVerify} disabled={verifySending || verifyConfirming}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              {verifyStep === 1 ? (
                <button type="submit" form="verify-send-form" disabled={verifySending}
                  className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                  {verifySending ? "Sending…" : "Send Code"}
                </button>
              ) : (
                <button type="submit" form="verify-confirm-form" disabled={verifyConfirming || otpInput.length < 6}
                  className="rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-60">
                  {verifyConfirming ? "Verifying…" : "Verify Code"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Password & Security Modal ──────────────────────────────────────── */}
      {pwdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closePwd(); }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Password & Security</h2>
                <p className="text-xs text-stone-400 mt-0.5">Choose a strong password (min. 6 characters).</p>
              </div>
              <button onClick={closePwd} disabled={pwdSaving}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5">
              <form onSubmit={handlePasswordSave} id="pwd-form" className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Current Password
                  </label>
                  <input type="password" value={pwdCurrent} onChange={(e) => setPwdCurrent(e.target.value)} required
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="Enter current password" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    New Password
                  </label>
                  <input type="password" value={pwdNew} onChange={(e) => setPwdNew(e.target.value)} required
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="At least 6 characters" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Confirm New Password
                  </label>
                  <input type="password" value={pwdConfirm} onChange={(e) => setPwdConfirm(e.target.value)} required
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="Repeat new password" />
                </div>
              </form>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closePwd} disabled={pwdSaving}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="pwd-form" disabled={pwdSaving}
                className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                {pwdSaving ? "Saving…" : "Update Password"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Notifications Modal ─────────────────────────────────────────────── */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeNotif(); }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Notifications</h2>
                <p className="text-xs text-stone-400 mt-0.5">Choose what alerts you receive.</p>
              </div>
              <button onClick={closeNotif} disabled={notifSaving}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5">
              <form onSubmit={handleNotifSave} id="notif-form" className="space-y-1">
                <ToggleRow
                  label="Message pop-up alerts"
                  description="Show a toast when a new message arrives"
                  checked={notifForm.messages ?? true}
                  onChange={(v) => setNotifForm((p) => ({ ...p, messages: v }))}
                />
                <ToggleRow
                  label="Notification chime"
                  description="Play a sound with new message alerts"
                  checked={notifForm.sound ?? true}
                  onChange={(v) => setNotifForm((p) => ({ ...p, sound: v }))}
                />
                <ToggleRow
                  label="Review & reply alerts"
                  description="Notify when someone reviews or replies to you"
                  checked={notifForm.reviews ?? true}
                  onChange={(v) => setNotifForm((p) => ({ ...p, reviews: v }))}
                />
              </form>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closeNotif} disabled={notifSaving}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="notif-form" disabled={notifSaving}
                className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                {notifSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Privacy Modal ───────────────────────────────────────────────────── */}
      {privOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closePriv(); }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Privacy</h2>
                <p className="text-xs text-stone-400 mt-0.5">Control what other students can see.</p>
              </div>
              <button onClick={closePriv} disabled={privSaving}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5">
              <form onSubmit={handlePrivSave} id="priv-form" className="space-y-1">
                <ToggleRow
                  label="Show email address"
                  description="Display your email in contact info & profiles"
                  checked={privForm.showEmail ?? true}
                  onChange={(v) => setPrivForm((p) => ({ ...p, showEmail: v }))}
                />
                <ToggleRow
                  label="Show residence hall"
                  description="Display your hall on your profile and in chat"
                  checked={privForm.showResidenceHall ?? true}
                  onChange={(v) => setPrivForm((p) => ({ ...p, showResidenceHall: v }))}
                />
                <ToggleRow
                  label="Allow direct messages"
                  description="Let any student start a conversation with you"
                  checked={privForm.allowDirectMessages ?? true}
                  onChange={(v) => setPrivForm((p) => ({ ...p, allowDirectMessages: v }))}
                />
              </form>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closePriv} disabled={privSaving}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="priv-form" disabled={privSaving}
                className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                {privSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Payments Modal ──────────────────────────────────────────────────── */}
      {payOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) closePay(); }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-black text-stone-900">Payments</h2>
                <p className="text-xs text-stone-400 mt-0.5">Set your campus payment preferences.</p>
              </div>
              <button onClick={closePay} disabled={paySaving}
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-stone-100 text-stone-500 transition">
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-5">
              <form onSubmit={handlePaySave} id="pay-form" className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    Preferred Payment Method
                  </label>
                  <select
                    value={payForm.preferredMethod ?? "UPI"}
                    onChange={(e) => setPayForm((p) => ({ ...p, preferredMethod: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 focus:border-stone-500 focus:outline-none bg-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash on Campus">Cash on Campus</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-1.5">
                    UPI ID / Handle
                  </label>
                  <input
                    type="text"
                    value={payForm.upiId ?? ""}
                    onChange={(e) => setPayForm((p) => ({ ...p, upiId: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-500 focus:outline-none"
                    placeholder="e.g. yourname@upi"
                  />
                </div>

                <ToggleRow
                  label="Accept campus meetup offers"
                  description="Let buyers propose a campus pickup location"
                  checked={payForm.acceptingOffers ?? true}
                  onChange={(v) => setPayForm((p) => ({ ...p, acceptingOffers: v }))}
                />
              </form>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-stone-100 px-6 py-4">
              <button type="button" onClick={closePay} disabled={paySaving}
                className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="pay-form" disabled={paySaving}
                className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-60">
                {paySaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ProfileReviewCard: review card for the seller's own Profile page ──────────
// The profile owner is always the seller here, so they can reply/edit-reply.
function ProfileReviewCard({ review, onReplyPosted }) {
  const hasReply = !!review.sellerReply?.text;
  const [replyMode, setReplyMode]     = useState(false);
  const [replyText, setReplyText]     = useState(review.sellerReply?.text || "");
  const [replySaving, setReplySaving] = useState(false);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) { toast.error("Reply cannot be empty."); return; }
    setReplySaving(true);
    try {
      const res = await api.post(`/reviews/${review._id}/reply`, { text: replyText.trim() });
      onReplyPosted(res.data.review);
      toast.success("Reply posted!");
      setReplyMode(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not post reply.");
      console.error("Reply error:", err);
    } finally {
      setReplySaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm flex flex-col gap-3">
      {/* Reviewer info */}
      <div className="flex items-start gap-3">
        <img
          src={review.reviewer?.avatar || "https://placehold.co/100x100/E7E5E4/444?text=👤"}
          alt={review.reviewer?.name}
          className="h-10 w-10 rounded-full object-cover border border-stone-200 shrink-0"
          onError={(e) => { e.currentTarget.src = "https://placehold.co/100x100/E7E5E4/444?text=👤"; }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-stone-900 text-sm truncate">
              {review.reviewer?.name || "Student"}
            </span>
            <span className="text-stone-400 text-xs">{review.reviewer?.campus}</span>
          </div>
          {/* Show which product this review is for */}
          {review.listing?.title && (
            <p className="text-[11px] font-semibold text-stone-500 mt-0.5">
              📦 {review.listing.title}
            </p>
          )}
          <StarDisplay rating={review.rating} />
          {review.comment && (
            <p className="mt-2 text-sm text-stone-600 leading-relaxed line-clamp-3">
              {review.comment}
            </p>
          )}
          <p className="mt-2 text-xs text-stone-400">
            {new Date(review.createdAt).toLocaleDateString(undefined, {
              year: "numeric", month: "short", day: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Existing seller reply display */}
      {hasReply && !replyMode && (
        <div className="rounded-xl bg-stone-50 border border-stone-200 px-4 py-3">
          <p className="text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-1">Your reply</p>
          <p className="text-sm text-stone-700 leading-relaxed">{review.sellerReply.text}</p>
        </div>
      )}

      {/* Reply form */}
      {replyMode ? (
        <form onSubmit={handleReplySubmit} className="space-y-2">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            maxLength={500}
            rows={2}
            autoFocus
            className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 resize-none focus:border-stone-500 focus:outline-none"
            placeholder="Write your reply…"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={replySaving}
              className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 transition disabled:opacity-50"
            >
              {replySaving ? "Posting…" : "Post Reply"}
            </button>
            <button
              type="button"
              onClick={() => { setReplyMode(false); setReplyText(review.sellerReply?.text || ""); }}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              Cancel
            </button>
            <span className="text-[11px] text-stone-400 ml-auto">{replyText.length}/500</span>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => { setReplyText(review.sellerReply?.text || ""); setReplyMode(true); }}
          className="self-start text-xs font-semibold text-stone-500 underline underline-offset-2 hover:text-stone-900"
        >
          {hasReply ? "Edit reply" : "Reply to this review"}
        </button>
      )}
    </div>
  );
}

// ── Shared helper components ───────────────────────────────────────────────────
function StatCard({ icon, label, value }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-700">{icon}</div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-stone-400">{label}</p>
      <p className="mt-1 text-3xl font-black">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-100 py-4">
      <span className="text-sm text-stone-500">{label}</span>
      <span className="text-right text-sm font-semibold text-stone-800">{value}</span>
    </div>
  );
}

function SettingRow({ icon, title, text, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick ?? (() => toast(`${title} settings coming next.`))}
      className="group flex w-full items-center gap-4 border-b border-stone-100 py-4 text-left hover:bg-stone-50"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700 group-hover:bg-stone-900 group-hover:text-white">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="text-xs text-stone-500">{text}</p>
      </div>
      <ChevronRight size={18} className="text-stone-300" />
    </button>
  );
}

// ── ToggleRow: labelled boolean toggle used inside settings modals ────────────
function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-stone-100 py-4 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-stone-900">{label}</p>
        {description && <p className="text-xs text-stone-400 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
          checked ? "bg-stone-900" : "bg-stone-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function EmptyState({ title, text, button, onClick }) {  return (
    <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
      <Package size={36} className="mx-auto text-stone-300" />
      <h3 className="mt-4 text-xl font-black">{title}</h3>
      <p className="mt-2 text-sm text-stone-500">{text}</p>
      <button type="button" onClick={onClick}
        className="mt-5 rounded-xl bg-stone-900 px-5 py-3 text-sm font-bold text-white hover:bg-stone-800">
        {button}
      </button>
    </div>
  );
}
