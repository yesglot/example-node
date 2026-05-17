import {
  DEFAULT_COUNTRY,
  FALLBACK_COUNTRIES,
  NAGER_BASE_URL
} from "./config.js";
import { tFor } from "./i18n.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const COUNTRY_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const HOLIDAY_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const countriesCache = {
  expiresAt: 0,
  value: null
};

const holidayCache = new Map();

export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function normalizeCountryCode(value) {
  return String(value ?? DEFAULT_COUNTRY).trim().toUpperCase();
}

export function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = toUtcDate(value);

  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(value);
}

export function toUtcDate(isoDate) {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function diffInDays(fromIsoDate, toIsoDate) {
  return Math.round((toUtcDate(toIsoDate) - toUtcDate(fromIsoDate)) / DAY_MS);
}

export function formatDateForLanguage(language, isoDate) {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(toUtcDate(isoDate));
}

export function formatCountryName(language, countryCode, fallbackName) {
  try {
    const displayNames = new Intl.DisplayNames([language], {
      type: "region"
    });

    return displayNames.of(countryCode) ?? fallbackName ?? countryCode;
  } catch {
    return fallbackName ?? countryCode;
  }
}

function translateHolidayType(t, type) {
  const translated = t(`types.${type}`);

  return translated === `types.${type}` ? type : translated;
}

function sortCountries(countries) {
  return [...countries].sort((left, right) => left.name.localeCompare(right.name));
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      accept: "application/json"
    },
    signal: AbortSignal.timeout(5000)
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  return response.json();
}

export async function getAvailableCountries() {
  if (countriesCache.value && countriesCache.expiresAt > Date.now()) {
    return countriesCache.value;
  }

  try {
    const payload = await fetchJson(`${NAGER_BASE_URL}/AvailableCountries`);
    const countries = sortCountries(
      payload
        .filter((entry) => entry && typeof entry.countryCode === "string")
        .map((entry) => ({
          code: entry.countryCode.toUpperCase(),
          name: entry.name ?? entry.countryCode.toUpperCase()
        }))
    );

    countriesCache.value = countries;
    countriesCache.expiresAt = Date.now() + COUNTRY_CACHE_TTL_MS;

    return countries;
  } catch {
    const fallbackCountries = sortCountries(FALLBACK_COUNTRIES);

    countriesCache.value = fallbackCountries;
    countriesCache.expiresAt = Date.now() + COUNTRY_CACHE_TTL_MS;

    return fallbackCountries;
  }
}

async function getPublicHolidays(year, countryCode) {
  const cacheKey = `${year}:${countryCode}`;
  const cached = holidayCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const payload = await fetchJson(
    `${NAGER_BASE_URL}/PublicHolidays/${year}/${countryCode}`
  );

  const holidays = payload
    .filter((entry) => entry && typeof entry.date === "string")
    .map((entry) => ({
      date: entry.date,
      localName: entry.localName ?? entry.name ?? entry.date,
      name: entry.name ?? entry.localName ?? entry.date,
      counties: Array.isArray(entry.counties) ? entry.counties : [],
      launchYear: Number.isInteger(entry.launchYear) ? entry.launchYear : null,
      types: Array.isArray(entry.types) ? entry.types : []
    }))
    .sort((left, right) => left.date.localeCompare(right.date));

  holidayCache.set(cacheKey, {
    expiresAt: Date.now() + HOLIDAY_CACHE_TTL_MS,
    value: holidays
  });

  return holidays;
}

export function localizeCountries(language, countries) {
  return countries
    .map((country) => ({
      code: country.code,
      name: formatCountryName(language, country.code, country.name)
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function mapHoliday(language, t, holiday) {
  return {
    localName: holiday.localName,
    englishName: holiday.name,
    date: {
      iso: holiday.date,
      display: formatDateForLanguage(language, holiday.date)
    },
    types: holiday.types.map((type) => ({
      code: type,
      label: translateHolidayType(t, type)
    })),
    launchYear: holiday.launchYear,
    counties: holiday.counties
  };
}

function mapNextHoliday(language, t, selectedDate, holiday) {
  return {
    localName: holiday.localName,
    englishName: holiday.name,
    date: {
      iso: holiday.date,
      display: formatDateForLanguage(language, holiday.date)
    },
    daysUntil: diffInDays(selectedDate, holiday.date),
    countdown: t("results.daysUntil", {
      count: diffInDays(selectedDate, holiday.date)
    })
  };
}

export async function getHolidayCheck({
  countryCode,
  isoDate,
  language
}) {
  const t = tFor(language);

  if (!isValidIsoDate(isoDate)) {
    throw new AppError(400, "date_invalid", t("errors.dateInvalid"));
  }

  const countries = await getAvailableCountries();
  const normalizedCountryCode = normalizeCountryCode(countryCode);
  const selectedCountry = countries.find(
    (country) => country.code === normalizedCountryCode
  );

  if (!selectedCountry) {
    throw new AppError(
      400,
      "country_unsupported",
      t("errors.countryUnsupported", {
        country: normalizedCountryCode
      })
    );
  }

  const year = Number.parseInt(isoDate.slice(0, 4), 10);
  let holidayList;

  try {
    const [currentYear, nextYear] = await Promise.all([
      getPublicHolidays(year, selectedCountry.code),
      getPublicHolidays(year + 1, selectedCountry.code)
    ]);

    holidayList = [...currentYear, ...nextYear].sort((left, right) =>
      left.date.localeCompare(right.date)
    );
  } catch {
    throw new AppError(502, "upstream_unavailable", t("errors.upstreamUnavailable"));
  }

  const currentHoliday =
    holidayList.find((holiday) => holiday.date === isoDate) ?? null;
  const nextHoliday =
    holidayList.find((holiday) => holiday.date > isoDate) ?? null;
  const countryName = formatCountryName(
    language,
    selectedCountry.code,
    selectedCountry.name
  );

  return {
    requested: {
      country: selectedCountry.code,
      date: isoDate,
      language
    },
    country: {
      code: selectedCountry.code,
      name: countryName
    },
    selectedDate: {
      iso: isoDate,
      display: formatDateForLanguage(language, isoDate)
    },
    isHoliday: Boolean(currentHoliday),
    status: currentHoliday
      ? {
          kind: "holiday",
          badge: t("badges.holiday"),
          title: t("results.holidayTitle"),
          body: t("results.holidayBody", {
            holidayName: currentHoliday.localName,
            countryName
          })
        }
      : {
          kind: "regular",
          badge: t("badges.regular"),
          title: t("results.regularTitle"),
          body: t("results.regularBody", {
            countryName
          })
        },
    holiday: currentHoliday ? mapHoliday(language, t, currentHoliday) : null,
    nextHoliday: nextHoliday
      ? mapNextHoliday(language, t, isoDate, nextHoliday)
      : null,
    labels: {
      selectedDate: t("results.selectedDateLabel"),
      holidayName: t("results.holidayNameLabel"),
      englishName: t("results.englishNameLabel"),
      holidayType: t("results.typeLabel"),
      nextHoliday: t("results.nextHolidayLabel"),
      countdown: t("results.countdownLabel"),
      country: t("results.countryLabel"),
      source: t("results.sourceLabel")
    },
    source: {
      name: "Nager.Date",
      url: "https://date.nager.at/api"
    }
  };
}
