import axios from "axios";

// In dev, .env sets VITE_API_URL to the standalone backend (localhost:8000)
// since frontend and backend run on different ports. In production the
// backend serves the built frontend itself (see main.py), so requests can
// just be relative -- same origin, no CORS involved.
const API_URL = import.meta.env.VITE_API_URL || "";

export const api = axios.create({
  baseURL: API_URL,
});

const TOKEN_KEY = "auth_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Centralized 401 handling: any expired/invalid token bounces the user back
// to login instead of every page having to check for it individually.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearToken();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  }
  return fallback;
}

// Uploaded photos come back as relative paths (e.g. "/media/avatars/x.jpg").
// In production the frontend is served by the same backend, so relative
// paths just work. In dev (frontend on :5173, backend on :8000) they need
// the backend origin prefixed, same as the axios baseURL above.
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path}`;
}
