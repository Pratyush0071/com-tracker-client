import axios from "axios";
const TOKEN_KEY = "lakshyasales_token";
const USER_KEY = "lakshyasales_user";
function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}
function storeAuthSession(token, userJson, remember) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, userJson);
}
function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}
function getStoredUserJson() {
  return localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
}
const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
const apiBaseUrl = rawApiUrl ? rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api` : "/api";
const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 3e4
});
apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login")) {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent("lakshya:session-expired"));
    }
    return Promise.reject(error);
  }
);
function getApiErrorMessage(err, fallback = "Something went wrong") {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
async function downloadExcelFile(url, filename, params) {
  const response = await apiClient.get(url, {
    params,
    responseType: "blob"
  });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
export {
  apiClient,
  clearAuthSession,
  downloadExcelFile,
  getApiErrorMessage,
  getStoredToken,
  getStoredUserJson,
  storeAuthSession
};
