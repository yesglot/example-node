import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

import { DEFAULT_COUNTRY, DEFAULT_LANGUAGE, PORT } from "./config.js";
import {
  AppError,
  getAvailableCountries,
  getHolidayCheck,
  localizeCountries,
  normalizeCountryCode
} from "./holiday-service.js";
import { resolveLanguage, tFor } from "./i18n.js";
import { renderPage } from "./render-page.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDirectory = path.resolve(__dirname, "../public");

const app = express();

app.disable("x-powered-by");
app.use(express.static(publicDirectory));

app.get("/", async (req, res, next) => {
  try {
    const language = resolveLanguage(
      req.query.lang ?? req.headers["accept-language"] ?? DEFAULT_LANGUAGE
    );
    const t = tFor(language);
    const countries = localizeCountries(language, await getAvailableCountries());
    const countryFromQuery = normalizeCountryCode(req.query.country ?? DEFAULT_COUNTRY);
    const country =
      countries.find((entry) => entry.code === countryFromQuery)?.code ??
      DEFAULT_COUNTRY;

    res.type("html").send(
      renderPage({
        language,
        country,
        countries,
        t
      })
    );
  } catch (error) {
    next(error);
  }
});

app.get("/api/holiday-check", async (req, res, next) => {
  try {
    const language = resolveLanguage(
      req.query.lang ?? req.headers["accept-language"] ?? DEFAULT_LANGUAGE
    );
    const data = await getHolidayCheck({
      countryCode: req.query.country ?? DEFAULT_COUNTRY,
      isoDate: String(req.query.date ?? ""),
      language
    });

    res.json(data);
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const language = resolveLanguage(
    req.query.lang ?? req.headers["accept-language"] ?? DEFAULT_LANGUAGE
  );
  const t = tFor(language);
  const appError =
    error instanceof AppError
      ? error
      : new AppError(500, "internal_error", t("results.errorBody"));

  res.status(appError.statusCode).json({
    error: {
      code: appError.code,
      message: appError.message
    }
  });
});

app.listen(PORT, () => {
  console.log(`Holiday Check is running at http://localhost:${PORT}`);
});
