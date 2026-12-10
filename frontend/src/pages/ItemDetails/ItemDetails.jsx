import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import ContactModal from "../../components/ui/ContactModal";
import api from "../../services/api";
import { ShieldCheck } from "lucide-react";

// ── Reusable: interactive star selector ──────────────────────────────────────
function StarSelector({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          className="text-2xl leading-none transition-transform hover:scale-110 focus:outline-none"
          aria-label={`${star} star`}
        >
          <span className={star <= (hovered || value) ? "text-amber-400" : "text-stone-300"}>
            ★
          </span>
        </button>
      ))}
    </div>
  );
}

// ── Reusable: read-only star row ─────────────────────────────────────────────
function StarRow({ rating }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className={`text-sm leading-none ${s <= rating ? "text-amber-400" : "text-stone-200"}`}
        >
          ★
        </span>
      ))}
    </div>
  );
}

// ── Rating summary badge ─────────────────────────────────────────────────────
// 4.0 baseline when reviewsCount === 0, real average otherwise.
function RatingBadge({ averageRating, reviewsCount }) {
  if (reviewsCount === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500">
        <span className="text-amber-400 text-base leading-none">★</span>
        4.0
        <span className="text-stone-400 font-normal">(no reviews yet)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-stone-700">
      <span className="text-amber-400 text-base leading-none">★</span>
      {averageRating.toFixed(1)}
      <span className="text-stone-400 font-normal">
        ({reviewsCount} {reviewsCount === 1 ? "review" : "reviews"})
      </span>
    </span>
  );
}

// ── Individual review card (handles edit + reply inline) ─────────────────────
function ReviewCard({ review, currentUserId, isSeller, onReviewUpdated, onReplyPosted }) {
  const isOwn    = String(review.reviewer?._id || review.reviewer) === String(currentUserId);
  const hasReply = !!review.sellerReply?.text;

  const [editMode,    setEditMode]    = useState(false);
  const [editRating,  setEditRating]  = useState(review.rating);
  const [editComment, setEditComment] = useState(review.comment || "");
  const [editSaving,  setEditSaving]  = useState(false);

  const [replyMode,   setReplyMode]   = useState(false);
  const [replyText,   setReplyText]   = useState(review.sellerReply?.text || "");
  const [replySaving, setReplySaving] = useState(false);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editRating) { toast.error("Please select a star rating."); return; }
    setEditSaving(true);
    try {
      const res = await api.put(`/reviews/${review._id}`, {
        rating: editRating,
        comment: editComment.trim(),
      });
      onReviewUpdated(res.data.review, res.data.averageRating, res.data.reviewsCount);
      toast.success("Review updated!");
      setEditMode(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update review.");
      console.error("Edit review error:", err);
    } finally {
      setEditSaving(false);
    }
  };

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
    <div className={`rounded-2xl border p-5 ${isOwn ? "border-stone-300 bg-stone-50" : "border-stone-100 bg-white"}`}>
      <div className="flex items-start gap-4">
        <img
          src={review.reviewer?.avatar || "https://placehold.co/100x100/E7E5E4/444?text=👤"}
          alt={review.reviewer?.name}
          className="h-10 w-10 rounded-full object-cover border border-stone-200 shrink-0"
          onError={(e) => { e.currentTarget.src = "https://placehold.co/100x100/E7E5E4/444?text=👤"; }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-stone-900 text-sm">
              {review.reviewer?.name || "Student"}
            </span>
            {isOwn && (
              <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                You
              </span>
            )}
            <span className="text-stone-400 text-xs">{review.reviewer?.campus}</span>
          </div>

          <div className="flex items-center gap-3 mt-1">
            <StarRow rating={review.rating} />
            {isOwn && !editMode && (
              <button
                type="button"
                onClick={() => {
                  setEditRating(review.rating);
                  setEditComment(review.comment || "");
                  setEditMode(true);
                }}
                className="text-xs font-semibold text-stone-500 underline underline-offset-2 hover:text-stone-900"
              >
                Edit review
              </button>
            )}
          </div>

          {editMode ? (
            <form onSubmit={handleEditSubmit} className="mt-3 space-y-3">
              <StarSelector value={editRating} onChange={setEditRating} />
              {editRating > 0 && (
                <p className="text-xs text-stone-500">
                  {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][editRating]}
                </p>
              )}
              <textarea
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                maxLength={500}
                rows={3}
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 resize-none focus:border-stone-500 focus:outline-none"
                placeholder="Update your comment…"
              />
              <div className="flex items-center gap-2">
                <button type="submit" disabled={editSaving}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 transition disabled:opacity-50">
                  {editSaving ? "Saving…" : "Save"}
                </button>
                <button type="button" onClick={() => setEditMode(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100">
                  Cancel
                </button>
                <span className="text-[11px] text-stone-400 ml-auto">{editComment.length}/500</span>
              </div>
            </form>
          ) : (
            <>
              {review.comment && (
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{review.comment}</p>
              )}
              <p className="mt-2 text-xs text-stone-400">
                {new Date(review.createdAt).toLocaleDateString(undefined, {
                  year: "numeric", month: "short", day: "numeric",
                })}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Seller reply — always visible to everyone */}
      {!editMode && hasReply && (
        <div className="mt-4 ml-14 rounded-xl bg-stone-100 border border-stone-200 px-4 py-3">
          <p className="text-[11px] font-bold text-stone-500 uppercase tracking-widest mb-1">
            Seller's reply
          </p>
          <p className="text-sm text-stone-700 leading-relaxed">{review.sellerReply.text}</p>
          <p className="mt-1 text-xs text-stone-400">
            {review.sellerReply.repliedAt
              ? new Date(review.sellerReply.repliedAt).toLocaleDateString(undefined, {
                  year: "numeric", month: "short", day: "numeric",
                })
              : ""}
          </p>
        </div>
      )}

      {/* Reply controls — only visible to the seller */}
      {isSeller && !editMode && (
        <div className="mt-3 ml-14">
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
                <button type="submit" disabled={replySaving}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 transition disabled:opacity-50">
                  {replySaving ? "Posting…" : "Post Reply"}
                </button>
                <button type="button"
                  onClick={() => { setReplyMode(false); setReplyText(review.sellerReply?.text || ""); }}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100">
                  Cancel
                </button>
                <span className="text-[11px] text-stone-400 ml-auto">{replyText.length}/500</span>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => { setReplyText(review.sellerReply?.text || ""); setReplyMode(true); }}
              className="text-xs font-semibold text-stone-500 underline underline-offset-2 hover:text-stone-900"
            >
              {hasReply ? "Edit reply" : "Reply to this review"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main page component ───────────────────────────────────────────────────────
export default function ItemDetails({ listings, favorites, onFavoriteToggle }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen]                   = useState(false);
  const [startingConversation, setStartingConversation] = useState(false);

  // Product reviews state (tied to this listing, not the seller globally)
  const [reviews, setReviews]               = useState([]);
  const [averageRating, setAverageRating]   = useState(4.0);
  const [reviewsCount, setReviewsCount]     = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // New-review form (always available to buyers)
  const [myRating,   setMyRating]   = useState(0);
  const [myComment,  setMyComment]  = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, []);

  const listing = listings.find((item) => item.id === id);
  const isSold  = (listing?.status || "Available") === "Sold";

  const currentUser = (() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  })();

  const listingId     = listing?._id || listing?.id || "";
  const sellerId      = listing?.seller?._id || listing?.seller?.id || "";
  const currentUserId = currentUser?._id || currentUser?.id || "";
  const isSeller      = sellerId && currentUserId && String(sellerId) === String(currentUserId);

  // ── Fetch product reviews ────────────────────────────────────────────────
  useEffect(() => {
    if (!listingId) return;
    const fetchReviews = async () => {
      setReviewsLoading(true);
      try {
        const res = await api.get(`/reviews/listing/${listingId}`);
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating ?? 4.0);
        setReviewsCount(res.data.reviewsCount || 0);
      } catch (err) {
        console.error("Fetch product reviews error:", err);
      } finally {
        setReviewsLoading(false);
      }
    };
    fetchReviews();
  }, [listingId]);

  // ── Contact seller ───────────────────────────────────────────────────────
  const handleContactSeller = async () => {
    if (!listing?._id && !listing?.id) return;
    try {
      setStartingConversation(true);
      const response = await api.post("/conversations", {
        listingId: listing._id || listing.id,
      });
      const conversation = response.data?.conversation;
      if (!conversation?._id) { toast.error("Unable to start conversation."); return; }
      setIsModalOpen(false);
      navigate("/messages", { state: { conversationId: conversation._id } });
    } catch (error) {
      console.error("Start Conversation Error:", error);
      toast.error(error.response?.data?.message || "Unable to contact the seller.");
    } finally {
      setStartingConversation(false);
    }
  };

  // ── Submit a new product review ──────────────────────────────────────────
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (myRating === 0) { toast.error("Please select a star rating."); return; }
    setSubmitting(true);
    try {
      const res = await api.post("/reviews", {
        listingId,
        rating: myRating,
        comment: myComment.trim(),
      });
      setAverageRating(res.data.averageRating);
      setReviewsCount(res.data.reviewsCount);
      // Prepend the new review — do NOT filter out previous ones from this buyer
      setReviews((prev) => [res.data.review, ...prev]);
      toast.success("Product review posted!");
      setMyRating(0);
      setMyComment("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not post review.");
      console.error("Submit review error:", error);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Callbacks for ReviewCard ─────────────────────────────────────────────
  const handleReviewUpdated = (updatedReview, newAvg, newCount) => {
    setAverageRating(newAvg);
    setReviewsCount(newCount);
    setReviews((prev) =>
      prev.map((r) => (r._id === updatedReview._id ? updatedReview : r))
    );
  };

  const handleReplyPosted = (updatedReview) => {
    setReviews((prev) =>
      prev.map((r) => (r._id === updatedReview._id ? updatedReview : r))
    );
  };

  if (!listing) {
    return (
      <div className="max-w-6xl mx-auto py-20 text-center">
        <h1 className="text-4xl font-black">Listing Not Found</h1>
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-12">
      <button
        onClick={() => window.history.back()}
        className="mb-8 text-sm font-semibold text-stone-600 hover:text-stone-900"
      >
        ← Back
      </button>

      {/* ── Main two-column grid ── */}
      <div className="grid lg:grid-cols-2 gap-14">
        <div>
          <img
            src={listing.image}
            alt={listing.title}
            className="w-full rounded-3xl shadow-xl object-cover"
          />
        </div>

        <div>
          <span className="text-blue-600 font-semibold">{listing.category}</span>
          <h1 className="mt-2 text-5xl font-black">{listing.title}</h1>

          {/* Product rating badge — right under the title */}
          <div className="mt-2">
            <RatingBadge averageRating={averageRating} reviewsCount={reviewsCount} />
          </div>

          {/* Status badge */}
          <div className="mt-3">
            {isSold ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-1.5 text-sm font-bold text-red-700 border border-red-200">
                <span className="h-2 w-2 rounded-full bg-red-500" />Sold
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-bold text-emerald-700 border border-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />Available
              </span>
            )}
          </div>

          <p className="mt-5 text-4xl font-black">{listing.price}</p>

          <div className="mt-8 space-y-3 text-stone-600">
            <p>✨ {listing.condition}</p>
            <p>📍 {listing.campus}</p>
            <p>🏠 {listing.residenceHall}</p>
          </div>

          <div className="mt-10 flex gap-4">
            <button
              onClick={() => !isSold && setIsModalOpen(true)}
              disabled={startingConversation || isSold}
              className={`px-6 py-4 rounded-2xl font-bold transition disabled:opacity-60 ${
                isSold
                  ? "bg-stone-300 text-stone-500 cursor-not-allowed"
                  : "bg-stone-900 text-white hover:bg-stone-800"
              }`}
            >
              {isSold ? "Item Sold" : startingConversation ? "Opening..." : "💬 Contact Seller"}
            </button>

            <button
              onClick={() => onFavoriteToggle(listing.id)}
              className={`px-6 py-4 rounded-2xl font-semibold transition ${
                favorites.includes(listing.id)
                  ? "bg-red-500 text-white border-red-500"
                  : "border border-stone-300 hover:bg-stone-100"
              }`}
            >
              {favorites.includes(listing.id) ? "❤️ Favorited" : "🤍 Favorite"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Description ── */}
      <div className="mt-16 rounded-3xl border border-stone-200 p-8">
        <h2 className="text-2xl font-black">Description</h2>
        <p className="mt-4 text-stone-600 leading-8">{listing.description}</p>
      </div>

      {/* ── Seller info ── */}
      <div className="mt-10 rounded-3xl border border-stone-200 p-8 flex items-center gap-6">
        <img
          src={listing.seller.avatar || "https://placehold.co/100x100/E7E5E4/444?text=👤"}
          alt={listing.seller.name}
          className="w-20 h-20 rounded-full object-cover"
          onError={(e) => { e.currentTarget.src = "https://placehold.co/100x100/E7E5E4/444?text=👤"; }}
        />
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-bold">{listing.seller.name}</h3>
            {listing.seller.isCampusVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                <ShieldCheck size={12} />Verified Student
              </span>
            )}
          </div>
          {listing.seller.verified && (
            <p className="mt-1 text-green-600 font-semibold text-sm">✔ Verified Seller</p>
          )}
        </div>
      </div>

      {/* ── Product Reviews ── */}
      <div className="mt-10 rounded-3xl border border-stone-200 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black">
            Product Reviews
            {reviewsCount > 0 && (
              <span className="ml-3 text-base font-semibold text-stone-400">
                ({reviewsCount})
              </span>
            )}
          </h2>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400 text-xl leading-none">★</span>
            <span className="text-2xl font-black text-stone-900">
              {averageRating.toFixed(1)}
            </span>
            <span className="text-sm text-stone-400">/ 5</span>
          </div>
        </div>

        {/* Write a review — always shown to any logged-in buyer (even if they already reviewed) */}
        {currentUser && !isSeller && (
          <div className="mb-8 rounded-2xl border border-stone-200 bg-stone-50 p-6">
            <h3 className="text-base font-black text-stone-900 mb-1">
              Write a Product Review
            </h3>
            <p className="text-xs text-stone-400 mb-4">
              Your review helps other students make better decisions.
            </p>
            <form onSubmit={handleSubmitReview}>
              <div className="mb-4">
                <StarSelector value={myRating} onChange={setMyRating} />
                {myRating > 0 && (
                  <p className="mt-1 text-xs text-stone-500">
                    {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][myRating]}
                  </p>
                )}
              </div>
              <textarea
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Share your experience with this product (optional)…"
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm text-stone-900 placeholder-stone-400 resize-none focus:border-stone-500 focus:outline-none"
              />
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-stone-400">{myComment.length}/500</span>
                <button
                  type="submit"
                  disabled={submitting || myRating === 0}
                  className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition disabled:opacity-50"
                >
                  {submitting ? "Posting…" : "Post Review"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Reviews list */}
        {reviewsLoading ? (
          <div className="py-8 text-center text-stone-400 text-sm">
            Loading reviews…
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-3xl mb-2">💬</p>
            <p className="font-semibold text-stone-700">No reviews yet</p>
            <p className="text-sm text-stone-400 mt-1">
              Be the first to review this product.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewCard
                key={review._id}
                review={review}
                currentUserId={currentUserId}
                isSeller={isSeller}
                onReviewUpdated={handleReviewUpdated}
                onReplyPosted={handleReplyPosted}
              />
            ))}
          </div>
        )}
      </div>

      <ContactModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        seller={listing.seller}
        onContact={handleContactSeller}
        loading={startingConversation}
      />
    </section>
  );
}
