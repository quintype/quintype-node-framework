const rp = require("request-promise");
const get = require("lodash/get");
const { DEFAULT_REQUEST_TIMEOUT } = require("@quintype/backend/constants");

const GOOGLE_FONTS_BASE_URL = "https://fonts.googleapis.com/css";
const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function getFontUrls(fonts) {
  if (!fonts || typeof fonts !== "object") return [];

  const queries = Object.values(fonts)
    .map((font) => get(font, ["url"], ""))
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter(Boolean);

  return [...new Set(queries)].map((query) =>
    /^https?:\/\//i.test(query)
      ? query.replace(/^http:\/\//i, "https://")
      : `${GOOGLE_FONTS_BASE_URL}?family=${query}&display=swap`
  );
}

function normalizeFontCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\n+/g, "")
    .trim();
}

function fetchCssUrl(uri) {
  // DEFAULT_REQUEST_TIMEOUT is 2000ms when NODE_ENV=production (50000ms in non-prod).
  return rp({
    uri,
    headers: {
      "User-Agent": BROWSER_USER_AGENT,
    },
    timeout: DEFAULT_REQUEST_TIMEOUT,
  });
}

/**
 * Fetches and normalizes font CSS for the given stylesheet URLs.
 *
 * Intentionally catches errors and resolves to "" instead of rejecting:
 * when wrapped in `config.memoizeAsync`, resolving to "" caches the fallback
 * for the current config refresh cycle (preventing repeated stalls during an
 * upstream outage) and lets FontsBase fall back to `<link rel="stylesheet">`.
 */
async function getFontCss(fontUrls = [], { fetchFn = fetchCssUrl } = {}) {
  if (!Array.isArray(fontUrls) || !fontUrls.length) return "";

  try {
    const cssParts = await Promise.all(fontUrls.map((url) => fetchFn(url)));
    const combinedCss = normalizeFontCss(cssParts.join(""));

    if (!combinedCss || !combinedCss.includes("@font-face")) {
      return "";
    }

    return combinedCss;
  } catch (error) {
    console.error(`font css fetching failed: ${error}`);
    return "";
  }
}

module.exports = {
  getFontCss,
  getFontUrls,
};
