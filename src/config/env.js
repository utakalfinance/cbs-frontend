const stripTrailingSlash = (value = "") => String(value).trim().replace(/\/+$/, "");

export const API_BASE_URL = stripTrailingSlash(
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5002/api"
);

export const WEBSITE_URL = stripTrailingSlash(
  import.meta.env.VITE_WEBSITE_URL || ""
);

export const env = Object.freeze({
  apiBaseUrl: API_BASE_URL,
  websiteUrl: WEBSITE_URL,
  mode: import.meta.env.MODE,
  isDev: Boolean(import.meta.env.DEV),
  isProd: Boolean(import.meta.env.PROD),
});

export default env;
