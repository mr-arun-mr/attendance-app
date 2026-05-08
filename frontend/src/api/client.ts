import axios from "axios";

async function resolveBaseUrl(): Promise<string> {
  if (window.electronAPI) {
    return window.electronAPI.getBackendUrl();
  }
  return import.meta.env.VITE_API_URL || "http://localhost:8000";
}

// Resolution starts immediately; all callers share the same promise
const baseUrlPromise: Promise<string> = resolveBaseUrl();

export const api = axios.create({ baseURL: "http://localhost:8000" });

/** Must be awaited in main.tsx before ReactDOM.createRoot */
export async function initApiClient(): Promise<void> {
  const url = await baseUrlPromise;
  api.defaults.baseURL = url;
}

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem("auth");
  if (stored) {
    const { access_token } = JSON.parse(stored);
    config.headers.Authorization = `Bearer ${access_token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("auth");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;
