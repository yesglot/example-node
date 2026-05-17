import path from "node:path";
import { fileURLToPath } from "node:url";

import i18next from "i18next";
import Backend from "i18next-fs-backend";

import { DEFAULT_LANGUAGE, LANGUAGE_CODES } from "./config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const loadPath = path.resolve(__dirname, "../locales/{{lng}}/translation.json");

await i18next.use(Backend).init({
  initImmediate: false,
  fallbackLng: DEFAULT_LANGUAGE,
  preload: LANGUAGE_CODES,
  supportedLngs: LANGUAGE_CODES,
  backend: {
    loadPath
  },
  interpolation: {
    escapeValue: false
  }
});

export function resolveLanguage(value) {
  if (!value) {
    return DEFAULT_LANGUAGE;
  }

  const candidates = Array.isArray(value)
    ? value
    : String(value)
        .split(",")
        .map((part) => part.trim().split(";")[0])
        .filter(Boolean);

  for (const candidate of candidates) {
    const normalized = candidate.toLowerCase();

    if (LANGUAGE_CODES.includes(normalized)) {
      return normalized;
    }

    const base = normalized.split("-")[0];

    if (LANGUAGE_CODES.includes(base)) {
      return base;
    }
  }

  return DEFAULT_LANGUAGE;
}

export function tFor(language) {
  return i18next.getFixedT(resolveLanguage(language));
}
