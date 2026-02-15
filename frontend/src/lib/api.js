const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

const getAuthToken = () => localStorage.getItem("linkvault_token");

export const apiRequest = async (path, options = {}) => {
  const token = getAuthToken();
  const headers = {
    ...(options.headers || {})
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    throw new Error(payload?.message || "Request failed");
  }

  return payload;
};

export const getApiBaseUrl = () => API_BASE_URL;
