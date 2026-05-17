import assert from "node:assert/strict";
import test from "node:test";

import {
  diffInDays,
  formatCountryName,
  isValidIsoDate,
  normalizeCountryCode
} from "../src/holiday-service.js";
import { resolveLanguage } from "../src/i18n.js";

test("resolveLanguage falls back to base language", () => {
  assert.equal(resolveLanguage("fr-CA,fr;q=0.9,en;q=0.8"), "fr");
  assert.equal(resolveLanguage("de-DE"), "de");
  assert.equal(resolveLanguage("es-ES"), "en");
});

test("normalizeCountryCode uppercases values", () => {
  assert.equal(normalizeCountryCode("nl"), "NL");
  assert.equal(normalizeCountryCode(" tr "), "TR");
});

test("isValidIsoDate accepts only real ISO dates", () => {
  assert.equal(isValidIsoDate("2026-05-17"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("17-05-2026"), false);
});

test("diffInDays returns whole day differences", () => {
  assert.equal(diffInDays("2026-05-17", "2026-05-18"), 1);
  assert.equal(diffInDays("2026-12-30", "2027-01-02"), 3);
});

test("formatCountryName uses localized display names when available", () => {
  assert.equal(formatCountryName("fr", "DE", "Germany"), "Allemagne");
});
