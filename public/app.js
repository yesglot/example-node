const app = window.HOLIDAY_APP;
const resultCard = document.querySelector("#result-card");
const countrySelect = document.querySelector("#country-select");
const languageSelect = document.querySelector("#language-select");
const browserDateValue = document.querySelector("#browser-date-value");
const heroAnswerTitle = document.querySelector("#hero-answer-title");
const heroAnswerBody = document.querySelector("#hero-answer-body");

const storageKey = "holiday-check.country";
const supportedCountryCodes = new Set(app.countries.map((entry) => entry.code));

languageSelect.addEventListener("change", () => {
  const params = new URLSearchParams(window.location.search);
  params.set("lang", languageSelect.value);
  params.set("country", countrySelect.value);
  window.location.search = params.toString();
});

countrySelect.addEventListener("change", () => {
  localStorage.setItem(storageKey, countrySelect.value);
  syncCountryInUrl(countrySelect.value);
  loadHolidayCheck(countrySelect.value);
});

initialize();

function initialize() {
  const selectedCountry = pickSupportedCountry([
    app.initialCountry,
    readStoredCountry(),
    detectBrowserCountry(),
    app.defaultCountry
  ]);

  countrySelect.value = selectedCountry;
  localStorage.setItem(storageKey, selectedCountry);
  renderBrowserDate();
  syncCountryInUrl(selectedCountry);
  loadHolidayCheck(selectedCountry);
}

function readStoredCountry() {
  const stored = localStorage.getItem(storageKey);
  return supportedCountryCodes.has(stored) ? stored : null;
}

function detectBrowserCountry() {
  const locales = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];

  for (const locale of locales) {
    if (!locale) {
      continue;
    }

    try {
      const region = new Intl.Locale(locale).region;

      if (region && supportedCountryCodes.has(region.toUpperCase())) {
        return region.toUpperCase();
      }
    } catch {
      const match = String(locale).match(/[-_]([A-Za-z]{2})$/);

      if (match && supportedCountryCodes.has(match[1].toUpperCase())) {
        return match[1].toUpperCase();
      }
    }
  }

  return null;
}

function pickSupportedCountry(candidates) {
  for (const candidate of candidates) {
    if (candidate && supportedCountryCodes.has(candidate)) {
      return candidate;
    }
  }

  return app.defaultCountry;
}

function getLocalIsoDate(date = new Date()) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function buildApiUrl(countryCode) {
  const url = new URL("/api/holiday-check", window.location.origin);
  url.searchParams.set("country", countryCode);
  url.searchParams.set("date", getLocalIsoDate());
  url.searchParams.set("lang", app.lang);
  return url;
}

function getLocalDateLabel(date = new Date()) {
  return new Intl.DateTimeFormat(app.lang, {
    dateStyle: "long"
  }).format(date);
}

function renderBrowserDate() {
  if (!browserDateValue) {
    return;
  }

  browserDateValue.textContent = getLocalDateLabel();
}

function setHeroAnswerTitle(value) {
  if (!heroAnswerTitle) {
    return;
  }

  heroAnswerTitle.textContent = value;
}

function setHeroAnswerBody(value) {
  if (!heroAnswerBody) {
    return;
  }

  heroAnswerBody.textContent = value;
}

function syncCountryInUrl(countryCode) {
  const url = new URL(window.location.href);
  url.searchParams.set("country", countryCode);
  url.searchParams.set("lang", app.lang);
  window.history.replaceState({}, "", url);
}

function setLoadingState() {
  setHeroAnswerTitle(app.messages.loadingTitle);
  setHeroAnswerBody(app.messages.loadingBody);
  resultCard.innerHTML = `
    <div class="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
      <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
        <div class="card-body gap-4 p-5">
          <div class="flex flex-wrap gap-2">
            <div class="badge badge-neutral badge-soft">${escapeHtml(app.messages.loadingTitle)}</div>
            <div class="badge badge-outline">${escapeHtml(app.messages.loadingTitle)}</div>
          </div>
          <div class="skeleton h-28 rounded-[1.25rem]"></div>
        </div>
      </div>
      <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
        <div class="card-body gap-3 p-5">
          <div class="skeleton h-4 w-28"></div>
          <div class="skeleton h-10 w-4/5"></div>
          <div class="skeleton h-4 w-1/2"></div>
        </div>
      </div>
    </div>
    <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
      <div class="card-body gap-3 p-5">
        <div class="skeleton h-4 w-20"></div>
        <div class="skeleton h-6 w-32"></div>
      </div>
    </div>
  `;
}

function renderError(message) {
  setHeroAnswerTitle(app.messages.errorTitle);
  setHeroAnswerBody(message || app.messages.errorBody);
  resultCard.innerHTML = `
    <div class="card rounded-[1.5rem] border border-error/30 bg-error/10 shadow-sm">
      <div class="card-body gap-4 p-5">
        <div class="alert alert-error alert-soft">
          <span class="font-semibold">${escapeHtml(app.messages.errorTitle)}</span>
        </div>
        <p class="text-base leading-7 text-base-content/70">${escapeHtml(message || app.messages.errorBody)}</p>
      </div>
    </div>
  `;
}

function renderResult(data) {
  setHeroAnswerTitle(data.status.title);
  setHeroAnswerBody(data.status.body);
  const holidayDetails = data.holiday
    ? `
      <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-100 shadow-sm">
        <div class="card-body gap-3 p-5">
          <span class="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/60">${escapeHtml(data.labels.holidayName)}</span>
          <strong class="text-2xl leading-tight">${escapeHtml(data.holiday.localName)}</strong>
          ${
            data.holiday.englishName !== data.holiday.localName
              ? `<span class="text-sm text-base-content/65">${escapeHtml(data.labels.englishName)}: ${escapeHtml(data.holiday.englishName)}</span>`
              : ""
          }
        </div>
      </div>
    `
    : "";

  const nextHolidayBlock = data.nextHoliday
    ? `
      <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-100 shadow-sm">
        <div class="card-body gap-2 p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/60">${escapeHtml(data.labels.nextHoliday)}</span>
            <span class="badge badge-outline">${escapeHtml(data.nextHoliday.countdown)}</span>
          </div>
          <strong class="text-lg leading-6">${escapeHtml(data.nextHoliday.localName)}</strong>
          <span class="text-sm text-base-content/65">${escapeHtml(data.nextHoliday.date.display)}</span>
        </div>
      </div>
    `
    : `
      <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-100 shadow-sm">
        <div class="card-body gap-2 p-5">
          <span class="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/60">${escapeHtml(data.labels.nextHoliday)}</span>
          <strong class="text-lg leading-6">${escapeHtml(data.status.title)}</strong>
          <span class="text-sm text-base-content/65">${escapeHtml(data.selectedDate.display)}</span>
        </div>
      </div>
    `;

  resultCard.innerHTML = `
    <div class="grid gap-4">
      ${holidayDetails}
      ${nextHolidayBlock}
    </div>

    <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
      <div class="card-body gap-3 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-sm text-base-content/65">
          <span class="font-semibold uppercase tracking-[0.18em]">${escapeHtml(data.labels.source)}</span>
          <a href="${escapeAttribute(data.source.url)}" target="_blank" rel="noreferrer" class="link link-hover font-medium text-primary">${escapeHtml(data.source.name)}</a>
        </div>
      </div>
    </div>
  `;
}

async function loadHolidayCheck(countryCode) {
  setLoadingState();

  try {
    const response = await fetch(buildApiUrl(countryCode), {
      headers: {
        accept: "application/json"
      }
    });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error?.message || app.messages.errorBody);
    }

    renderResult(payload);
  } catch (error) {
    renderError(error.message);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
