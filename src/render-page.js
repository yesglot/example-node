import {
  DEFAULT_COUNTRY,
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES
} from "./config.js";

const YESGLOT_URL = "https://yesglot.com";
const REPOSITORY_URL = "https://github.com/yesglot/yesglot-nodejs-example";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function serializeForScript(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export function renderPage({ language, country, countries, t }) {
  const initialCountry =
    countries.find((entry) => entry.code === country)?.code ?? DEFAULT_COUNTRY;
  const selectedLanguage =
    SUPPORTED_LANGUAGES.find((entry) => entry.code === language)?.code ??
    DEFAULT_LANGUAGE;

  const languageOptions = SUPPORTED_LANGUAGES.map(
    (entry) =>
      `<option value="${escapeHtml(entry.code)}"${
        entry.code === selectedLanguage ? " selected" : ""
      }>${escapeHtml(entry.label)}</option>`
  ).join("");

  const countryOptions = countries
    .map(
      (entry) =>
        `<option value="${escapeHtml(entry.code)}"${
          entry.code === initialCountry ? " selected" : ""
        }>${escapeHtml(entry.name)}</option>`
    )
    .join("");

  const state = {
    defaultCountry: DEFAULT_COUNTRY,
    lang: selectedLanguage,
    initialCountry,
    countries,
    messages: {
      loadingTitle: t("page.loadingTitle"),
      loadingBody: t("page.loadingBody"),
      errorTitle: t("results.errorTitle"),
      errorBody: t("results.errorBody")
    }
  };
  const footerPromoHtml = t("page.footerPromo", {
    languageCount: SUPPORTED_LANGUAGES.length,
    yesglot: `<a href="${YESGLOT_URL}" target="_blank" rel="noreferrer" class="link link-hover font-semibold text-primary">yesglot.com</a>`,
    github: `<a href="${REPOSITORY_URL}" target="_blank" rel="noreferrer" class="link link-hover font-semibold text-primary">Source code on GitHub</a>`
  });

  return `<!doctype html>
<html lang="${escapeHtml(selectedLanguage)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(t("meta.appName"))}</title>
    <link rel="stylesheet" href="/output.css">
  </head>
  <body class="min-h-screen bg-base-200 text-base-content">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div class="absolute left-[6%] top-20 h-64 w-64 rounded-full bg-secondary/20 blur-3xl"></div>
      <div class="absolute bottom-10 right-[8%] h-80 w-80 rounded-full bg-primary/12 blur-3xl"></div>
      <div class="absolute inset-x-0 top-0 h-72 bg-linear-to-b from-base-100/80 via-base-200/40 to-transparent"></div>
    </div>

    <div class="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-4 sm:px-6 lg:px-8">
      <header class="navbar mt-2 rounded-[2rem] border border-base-300/70 bg-base-100/80 px-4 shadow-sm backdrop-blur md:px-6">
        <div class="flex-1">
          <div>
            <div class="font-display text-2xl font-black tracking-tight">${escapeHtml(
              t("page.headerTitle")
            )}</div>
          </div>
        </div>

        <div class="flex-none">
          <label class="form-control w-40 sm:w-48" for="language-select">
            <div class="label pb-1">
              <span class="label-text text-xs font-semibold uppercase tracking-[0.18em] text-base-content/65">${escapeHtml(
                t("page.languageLabel")
              )}</span>
            </div>
            <select id="language-select" name="language" class="select select-bordered select-sm w-full bg-base-100">
              ${languageOptions}
            </select>
          </label>
        </div>
      </header>

      <main class="flex flex-1 items-center py-8">
        <section class="w-full">
          <div class="card overflow-hidden rounded-[2rem] border border-base-300/70 bg-base-100/85 shadow-2xl backdrop-blur">
            <div class="card-body gap-8 p-6 sm:p-8">
              <div class="space-y-4">
                <h1 id="hero-answer-title" class="font-display max-w-4xl text-4xl leading-none font-black tracking-tight text-balance sm:text-5xl lg:text-6xl">${escapeHtml(
                  t("page.loadingTitle")
                )}</h1>
                <p id="hero-answer-body" class="max-w-3xl text-base leading-7 text-base-content/72 sm:text-lg">${escapeHtml(
                  t("page.loadingBody")
                )}</p>
              </div>

              <div class="grid gap-4 xl:grid-cols-[minmax(18rem,0.9fr)_minmax(0,1.1fr)]">
                <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
                  <div class="card-body gap-3 p-5">
                    <label class="label px-0 pb-0" for="country-select">
                      <span class="label-text text-xs font-semibold uppercase tracking-[0.18em] text-base-content/65">${escapeHtml(
                        t("page.countryLabel")
                      )}</span>
                    </label>
                    <select id="country-select" name="country" class="select select-bordered select-lg w-full bg-base-100">
                      ${countryOptions}
                    </select>
                  </div>
                </div>

                <div class="stats stats-vertical rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
                  <div class="stat px-5 py-5">
                    <div class="stat-title text-base-content/60">${escapeHtml(
                      t("results.selectedDateLabel")
                    )}</div>
                    <div id="browser-date-value" class="stat-value text-xl sm:text-2xl">--</div>
                  </div>
                </div>
              </div>

              <section id="result-card" class="grid gap-4" aria-live="polite">
                <div class="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
                  <div class="card rounded-[1.5rem] border border-base-300/60 bg-base-200/70 shadow-sm">
                    <div class="card-body gap-4 p-5">
                      <div class="flex flex-wrap gap-2">
                        <div class="skeleton h-7 w-28"></div>
                        <div class="skeleton h-7 w-36"></div>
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
              </section>
            </div>
          </div>
        </section>
      </main>

      <footer class="pb-4 pt-2 text-center text-sm text-base-content/55">
        ${footerPromoHtml}
      </footer>
    </div>

    <script>
      window.HOLIDAY_APP = ${serializeForScript(state)};
    </script>
    <script type="module" src="/app.js"></script>
  </body>
</html>`;
}
