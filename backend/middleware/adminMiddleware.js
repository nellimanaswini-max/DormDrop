/**
 * adminOnly — use after the `protect` middleware.
 * Checks that the authenticated user holds the "admin" role.
 */
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        return next();
    }

    return res.status(403).json({ message: "Admin access required." });
};

module.exports = adminOnly;
