import { motion, AnimatePresence } from "framer-motion";
import { User } from "lucide-react";

export default function ContactModal({
  isOpen,
  onClose,
  seller,
  onContact,
  loading,
}) {
  if (!isOpen || !seller) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl"
          >
            <h2 className="text-2xl font-black mb-6 text-stone-900">
              Contact Seller
            </h2>

            <div className="flex items-center gap-4">
              {/* Avatar — graceful fallback when empty */}
              <div className="h-14 w-14 rounded-full overflow-hidden bg-stone-200 border border-stone-300 shrink-0 flex items-center justify-center">
                {seller.avatar ? (
                  <img
                    src={seller.avatar}
                    alt={seller.name}
                    className="h-full w-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                ) : (
                  <User size={22} className="text-stone-500" />
                )}
              </div>

              <div>
                <h3 className="font-bold text-lg text-stone-900">
                  {seller.name}
                </h3>

                {seller.averageRating != null && (
                  <p className="text-stone-500 text-sm">
                    ⭐ {Number(seller.averageRating).toFixed(1)}
                  </p>
                )}

                {seller.isCampusVerified && (
                  <p className="text-emerald-600 font-semibold text-sm">
                    ✔ Verified Student
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-700">
              📱 Continue in DormDrop Messaging for a safe, on-campus trade.
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={onContact}
                disabled={loading}
                className="flex-1 bg-stone-900 text-white py-3 rounded-xl hover:bg-stone-800 transition disabled:opacity-60 font-semibold"
              >
                {loading ? "Opening…" : "💬 Message Seller"}
              </button>

              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 bg-stone-100 text-stone-900 py-3 rounded-xl hover:bg-stone-200 transition disabled:opacity-60 font-semibold"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
