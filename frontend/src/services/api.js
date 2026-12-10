import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Uploads an image File to POST /api/upload.
 * Returns { url, publicId } on success.
 *
 * Throws an error with `.cloudinaryUnavailable = true` when the server
 * responds 503 (Cloudinary not configured), so callers can fall back
 * to the existing Data-URL flow.
 */
export const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("image", file);

  try {
    const response = await api.post("/upload", formData, {
      // Let the browser set the multipart boundary
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data; // { url, publicId }
  } catch (error) {
    if (error.response?.status === 503) {
      error.cloudinaryUnavailable = true;
    }
    throw error;
  }
};

export default api;
