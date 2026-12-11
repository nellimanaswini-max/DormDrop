import axios from "axios";

// ── Base URL ──────────────────────────────────────────────────────────────────
// Uses VITE_API_URL in deployed environments and falls back to the local dev
// server. Trailing slashes are trimmed so `${base}/listings` never becomes
// `.../api//listings`.
const rawBase =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const baseURL = rawBase.replace(/\/+$/, "");

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ── Request: attach JWT ─────────────────────────────────────────────────────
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

// ── Response: expire stale sessions gracefully ────────────────────────────────
// On a 401 from any protected endpoint, clear the stale token/user and send
// the visitor to /login once. Login itself is skipped so a wrong password
// never triggers a redirect loop, and public pages are left alone.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isLoginRequest = requestUrl.includes("/auth/login");

    if (status === 401 && !isLoginRequest) {
      const hadSession = Boolean(localStorage.getItem("token"));

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      // Only redirect when a session actually existed (an expired token), and
      // never from the auth pages themselves — that's the loop guard.
      if (
        hadSession &&
        typeof window !== "undefined" &&
        !["/login", "/register"].includes(window.location.pathname)
      ) {
        window.location.assign("/login");
      }
    }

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
