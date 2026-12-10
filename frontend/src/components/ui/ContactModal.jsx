import { motion, AnimatePresence } from "framer-motion";

export default function ContactModal({
  isOpen,
  onClose,
  seller,
  onContact,
  loading,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-8 w-[420px] shadow-2xl"
          >
            <h2 className="text-2xl font-black mb-6">
              Contact Seller
            </h2>

            <div className="flex items-center gap-4">
              <img
                src={seller.avatar}
                alt={seller.name}
                className="w-16 h-16 rounded-full object-cover"
              />

              <div>
                <h3 className="font-bold text-lg">
                  {seller.name}
                </h3>

                <p className="text-stone-500">
                  ⭐ {seller.rating}
                </p>

                {seller.verified && (
                  <p className="text-green-600 font-semibold">
                    ✔ Verified Seller
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <div className="p-4 rounded-xl bg-stone-100">
                📧 {seller.email || "Email unavailable"}
              </div>

              <div className="p-4 rounded-xl bg-stone-100">
                📱 Contact through DormDrop messaging
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={onContact}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition disabled:opacity-60"
              >
                {loading ? "Opening..." : "💬 Message Seller"}
              </button>

              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 bg-stone-100 text-stone-900 py-3 rounded-xl hover:bg-stone-200 transition disabled:opacity-60"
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