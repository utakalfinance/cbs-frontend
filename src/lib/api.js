import axios from "axios";
import { env } from "../config/env";

const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_SILENT_401_PATHS = [
  "/auth/me",
  "/auth/login",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = String(error?.config?.url || "");
    const isSilentAuthCall = AUTH_SILENT_401_PATHS.some((path) =>
      reqUrl.includes(path)
    );

    if (
      status === 401 &&
      !isSilentAuthCall &&
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      window.location.replace("/login?reason=expired");
    }

    return Promise.reject(error);
  }
);

export default api;
