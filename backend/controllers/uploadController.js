const { cloudinary, configureCloudinary } = require("../config/cloudinary");

/**
 * Streams a multer memory-storage buffer up to Cloudinary.
 * Resolves with { url, publicId }; rejects on upload failure.
 */
const streamUpload = (buffer, folder) =>
    new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: "image" },
            (error, result) => {
                if (error) return reject(error);
                return resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                });
            }
        );
        stream.end(buffer);
    });

/**
 * POST /api/upload  (multipart/form-data, field "image", max 5 MB)
 * Protected. Uploads the image to the Cloudinary "dormdrop" folder and
 * returns { url, publicId }.
 *
 * If Cloudinary keys are not present in .env, responds 503 so the
 * frontend can fall back to its existing Data-URL / image-URL flow.
 */
const uploadImage = async (req, res) => {
    try {
        // 1. Configure the SDK from the currently-loaded env (request time,
        //    not module load). Returns false when keys are missing.
        if (!configureCloudinary()) {
            return res.status(503).json({
                message: "Cloudinary is not configured in .env",
            });
        }

        // 2. A file must have been attached
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({
                message: 'No image provided. Attach a file under the "image" field.',
            });
        }

        // 3. Basic type check (multer handles the size limit)
        if (!req.file.mimetype || !req.file.mimetype.startsWith("image/")) {
            return res.status(400).json({
                message: "Only image files are allowed.",
            });
        }

        // 4. Stream to Cloudinary under the "dormdrop" folder
        const result = await streamUpload(req.file.buffer, "dormdrop");

        return res.status(200).json(result);
    } catch (error) {
        console.error("Upload Error:", error.message);
        return res.status(500).json({
            message: "Image upload failed. Please try again.",
        });
    }
};

module.exports = { uploadImage };
