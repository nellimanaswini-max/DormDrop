const cloudinary = require("cloudinary").v2;

/**
 * Returns true only when all three CLOUDINARY_* vars are present
 * in the currently-loaded process.env.
 */
const isCloudinaryConfigured = () =>
    Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );

/**
 * (Re)configures the SDK from the current process.env values.
 *
 * Called lazily at request time rather than at module load, so this module
 * never depends on dotenv having run before it was required. Idempotent and
 * cheap — safe to invoke on every upload request.
 *
 * Returns true when configured, false when keys are missing.
 */
const configureCloudinary = () => {
    if (!isCloudinaryConfigured()) {
        return false;
    }

    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    return true;
};

module.exports = { cloudinary, isCloudinaryConfigured, configureCloudinary };
