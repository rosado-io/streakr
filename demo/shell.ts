import { version } from "../package.json";
import { AGENT_SOURCES, DEFAULT_SOURCES } from "../src/presets";

const REPO_URL = "https://github.com/rosado-io/streakr";
const NPM_URL = "https://www.npmjs.com/package/@rosado-io/streakr";
export const INSTALL_CMD = "npm i @rosado-io/streakr";

type SourceCard = { key: string; name: string; kind: string; note: string };

const sourceCard = (key: string, name: string, note: string): SourceCard => ({
  key,
  name,
  kind: "Preset · /presets",
  note,
});

const SOURCES: SourceCard[] = [
  sourceCard(
    "github",
    "GitHub",
    "Import github from /presets and send counts under the github key.",
  ),
  sourceCard(
    "gitlab",
    "GitLab",
    "Display GitLab activity from your API, snapshot, database, or build.",
  ),
  sourceCard(
    "bitbucket",
    "Bitbucket",
    "Use the built-in Bitbucket color and icon with data you provide.",
  ),
  sourceCard(
    "claude",
    "Claude",
    "Attribute activity to Claude after your own pipeline classifies it.",
  ),
  sourceCard("codex", "Codex", "Give Codex its own source count, color, icon, and toggle."),
  sourceCard(
    "opencode",
    "opencode",
    "Present opencode activity without coupling Streakr to your collector.",
  ),
  sourceCard(
    "copilot",
    "Copilot",
    "Present Copilot counts from whichever acquisition flow you trust.",
  ),
  sourceCard("kimi", "Kimi", "Attribute activity to Kimi after your own pipeline classifies it."),
  sourceCard(
    "antigravity",
    "Antigravity",
    "Give Antigravity its own source count, color, icon, and toggle.",
  ),
];

const PRESET_ICONS: Record<string, string> = Object.fromEntries(
  [...DEFAULT_SOURCES, ...AGENT_SOURCES].map((source) => [
    source.key,
    typeof source.icon === "string" ? source.icon : "",
  ]),
);

const PILLARS: { n: string; t: string; d: string }[] = [
  {
    n: "01",
    t: "One explicit contract",
    d: "Pass YYYY-MM-DD, count, and optional source counts. Streakr validates them before drawing.",
  },
  {
    n: "02",
    t: "You own acquisition",
    d: "Fetch on a server, read a snapshot, query your database, or build the array locally.",
  },
  {
    n: "03",
    t: "Recipes when useful",
    d: "Start from an official recipe, copy it into your app, and change every detail you need.",
  },
];

const RECORDS: { label: string; note: string }[] = [
  {
    label: "Total Contributions",
    note: "Sum of every enabled source across the selected year or rolling range.",
  },
  {
    label: "Best Streak",
    note: "Longest unbroken run of days with at least one contribution.",
  },
  {
    label: "Current Streak",
    note: "Counted back from today; if today has no activity yet, the streak from yesterday is kept (streakGraceToday). Past years show Active Rate instead.",
  },
  {
    label: "Active Days",
    note: "Days with any contribution from an enabled source.",
  },
];

const API_FEATURES: { n: string; t: string; d: string; code: string }[] = [
  {
    n: "01",
    t: "Day explorer",
    d: "Built-in per-source breakdown for the selected day, with Clear and Escape.",
    code: "showDayDetail: true",
  },
  {
    n: "02",
    t: "Controlled selection",
    d: "Drive selection from your app and read state back without re-rendering.",
    code: "selectDay(date) · clearSelection() · getState()",
  },
  {
    n: "03",
    t: "Localization",
    d: "Months, weekdays, numbers and every label via Intl and partial overrides.",
    code: "locale: 'es-MX', labels: { … }",
  },
  {
    n: "04",
    t: "Range & week start",
    d: "Calendar year or the last 53 weeks, starting Sunday or Monday.",
    code: "range: 'rolling', weekStart: 1",
  },
  {
    n: "05",
    t: "Intensity levels",
    d: "Quantile, linear, fixed thresholds or your own mapper.",
    code: "levels: [2, 5, 10]",
  },
  {
    n: "06",
    t: "Header & branding",
    d: "Rename or hide the title, brand mark or the whole header.",
    code: "title: 'Activity', showBrand: false",
  },
  {
    n: "07",
    t: "Web Component",
    d: "&lt;streakr-calendar&gt; for React, Vue, Astro or plain HTML.",
    code: "defineStreakrElement()",
  },
  {
    n: "08",
    t: "Tooltip & events",
    d: "Top-layer tooltips that never clip; observe days, years and sources.",
    code: "onDaySelect · onYearChange · onSourceToggle",
  },
];

const HERO_FACTS: { k: string; v: string }[] = [
  { k: "Bundle", v: "ESM + 1 CSS file" },
  { k: "Entrypoints", v: "core · presets · element" },
  { k: "Runtime deps", v: "0" },
  { k: "Data contract", v: "1 serializable shape" },
  { k: "Layouts", v: "heatmap + ring + day explorer" },
  { k: "License", v: "MIT" },
];

const MOUNT_TAIL = [
  "",
  "// mount",
  "import { createStreakr } from '@rosado-io/streakr'",
  "import { DEFAULT_SOURCES } from '@rosado-io/streakr/presets'",
  "import '@rosado-io/streakr/styles.css'",
  "",
  "createStreakr({",
  "  target: document.querySelector('#streakr'),",
  "  theme: 'dark',",
  "  sources: DEFAULT_SOURCES,",
  "  years: [2024, 2025, 2026],",
  "  days: activity,",
  "  showDayDetail: true,",
  "})",
].join("\n");

export const INSTALL_SNIPPETS: Record<string, string> = {
  npm: `# install\nnpm install @rosado-io/streakr\n${MOUNT_TAIL}`,
  pnpm: `# install\npnpm add @rosado-io/streakr\n${MOUNT_TAIL}`,
  yarn: `# install\nyarn add @rosado-io/streakr\n${MOUNT_TAIL}`,
  cdn: [
    "<!-- stylesheet -->",
    `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@rosado-io/streakr@${version}/dist/streakr.css">`,
    "",
    "<!-- module -->",
    '<script type="module">',
    `  import { createStreakr } from 'https://cdn.jsdelivr.net/npm/@rosado-io/streakr@${version}/dist/streakr.js'`,
    `  import { DEFAULT_SOURCES } from 'https://cdn.jsdelivr.net/npm/@rosado-io/streakr@${version}/dist/presets.js'`,
    "",
    "  createStreakr({",
    "    target: document.querySelector('#streakr'),",
    "    theme: 'dark',",
    "    sources: DEFAULT_SOURCES,",
    "    years: [2024, 2025, 2026],",
    "    days: activity,",
    "    showDayDetail: true,",
    "  })",
    "</" + "script>",
  ].join("\n"),
  element: [
    "import { defineStreakrElement } from '@rosado-io/streakr/element'",
    "import { DEFAULT_SOURCES } from '@rosado-io/streakr/presets'",
    "import '@rosado-io/streakr/styles.css'",
    "",
    "defineStreakrElement() // <streakr-calendar>",
    "",
    "const el = document.querySelector('streakr-calendar')",
    "el.options = { sources: DEFAULT_SOURCES, showDayDetail: true }",
    "el.days = activity",
    "",
    "<!-- works the same in React, Vue, Astro or plain HTML -->",
    '<streakr-calendar theme="dark" range="rolling" locale="en-US"></streakr-calendar>',
  ].join("\n"),
};

export const RECIPE_SNIPPETS: Record<string, string> = {
  github: [
    "// recipe: adapt a public GitHub calendar response",
    "const response = await fetch(",
    "  'https://github-contributions-api.jogruber.de/v4/octocat?y=2026'",
    ")",
    "const payload = await response.json()",
    "",
    "const days = payload.contributions.map((day) => ({",
    "  date: day.date,",
    "  count: day.count,",
    "  sources: { github: day.count },",
    "}))",
    "",
    "createStreakr({",
    "  target: document.querySelector('#streakr'),",
    "  years: [2026],",
    "  days,",
    "})",
  ].join("\n"),
  local: [
    "// your own endpoint, cache, auth, and error policy",
    "const response = await fetch('/api/activity?year=2026')",
    "const days = await response.json()",
    "",
    "createStreakr({",
    "  target: document.querySelector('#streakr'),",
    "  years: [2024, 2025, 2026],",
    "  days,",
    "  sources: [",
    "    { key: 'work', name: 'Work', color: '#39d353' },",
    "    { key: 'personal', name: 'Personal', color: '#4f8cff' },",
    "  ],",
    "})",
  ].join("\n"),
  detail: [
    "// built-in day detail panel (zero host boilerplate)",
    "createStreakr({",
    "  target: document.querySelector('#streakr'),",
    "  years: [2026],",
    "  days,",
    "  showDayDetail: true,",
    "})",
    "",
    "// or build a custom panel with onDaySelect + clearSelection()",
    "const streakr = createStreakr({",
    "  target: document.querySelector('#streakr'),",
    "  years: [2026],",
    "  days,",
    "  onDaySelect(day) {",
    "    panel.textContent = `${day.date}: ${day.count} contributions`",
    "  },",
    "})",
    "clearBtn.addEventListener('click', () => streakr.clearSelection())",
  ].join("\n"),
};

const KEYWORDS =
  "import|from|const|let|await|async|function|export|return|new|true|false|null|undefined|npm|pnpm|yarn|bun|add|install|link|rel|href|script|type|stylesheet";

const HIGHLIGHT_RE = new RegExp(
  String.raw`(//[^\n]*|#[^\n]*|'[^']*'|"[^"]*"|\b(${KEYWORDS})\b|\b[A-Za-z_$][\w$]*(?=\())`,
  "g",
);

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => HTML_ESCAPES[char] ?? char);
}

function tokenClass(token: string, isKeyword: boolean): string {
  if (token.startsWith("//") || token.startsWith("#")) return "c-c";
  if (token.startsWith("'") || token.startsWith('"')) return "c-s";
  return isKeyword ? "c-k" : "c-fn";
}

export function highlight(source: string): string {
  return source
    .split("\n")
    .map((line) => {
      let out = "";
      let last = 0;
      let match: RegExpExecArray | null;
      HIGHLIGHT_RE.lastIndex = 0;
      while ((match = HIGHLIGHT_RE.exec(line)) !== null) {
        if (match.index > last) out += escapeHtml(line.slice(last, match.index));
        const token = match[0];
        out += `<span class="${tokenClass(token, Boolean(match[2]))}">${escapeHtml(token)}</span>`;
        last = match.index + token.length;
      }
      if (last < line.length) out += escapeHtml(line.slice(last));
      return out.length ? out : "&nbsp;";
    })
    .join("\n");
}

const GITHUB_MARK =
  '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

export function logoSvg(size = 22): string {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="7" y="1" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="13" y="1" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="1" y="7" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="7" y="7" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="13" y="7" width="4" height="4" rx="1" class="lv2-logo-off"/>
      <rect x="1" y="13" width="4" height="4" rx="1" class="lv2-logo-on"/>
      <rect x="7" y="13" width="4" height="4" rx="1" class="lv2-logo-off"/>
      <rect x="13" y="13" width="4" height="4" rx="1" class="lv2-logo-on"/>
    </svg>
  `;
}

const FAVICON_ON: [number, number][] = [
  [4, 4],
  [13, 4],
  [22, 4],
  [4, 13],
  [13, 13],
  [4, 22],
  [22, 22],
];
const FAVICON_OFF: [number, number][] = [
  [22, 13],
  [13, 22],
];

export function faviconSvg(on: string, off: string): string {
  const group = (cells: [number, number][], fill: string): string =>
    `<g fill="${fill}">` +
    cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="6" rx="1.6"/>`).join("") +
    `</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">` +
    `<rect width="32" height="32" rx="7" fill="#0a0a0a"/>` +
    group(FAVICON_ON, on) +
    group(FAVICON_OFF, off) +
    `</svg>`
  );
}

function eyebrow(text: string): string {
  return `<div class="lv2-eyebrow"><span class="lv2-eyebrow-dot"></span><span>${text}</span></div>`;
}

function sourceCards(): string {
  return SOURCES.map(
    (s) => `
      <div class="lv2-source">
        <div class="lv2-source-head">
          <span class="lv2-source-icon">${PRESET_ICONS[s.key] ?? ""}</span>
          <span class="lv2-source-name">${s.name}</span>
        </div>
        <div class="lv2-source-kind">${s.kind}</div>
        <div class="lv2-source-note">${s.note}</div>
      </div>`,
  ).join("");
}

function pillarCards(): string {
  return PILLARS.map(
    (p) => `
      <div class="lv2-pillar">
        <div class="lv2-pillar-n">${p.n}</div>
        <div class="lv2-pillar-t">${p.t}</div>
        <div class="lv2-pillar-d">${p.d}</div>
      </div>`,
  ).join("");
}

function apiFeatureCards(): string {
  return API_FEATURES.map(
    (f) => `
      <div class="lv2-pillar">
        <div class="lv2-pillar-n">${f.n}</div>
        <div class="lv2-pillar-t">${f.t}</div>
        <div class="lv2-pillar-d">${f.d}</div>
        <code class="lv2-pillar-code">${f.code}</code>
      </div>`,
  ).join("");
}

function recordRows(): string {
  return RECORDS.map(
    (r) => `
      <div class="lv2-record">
        <div class="lv2-record-main">
          <div class="lv2-record-label">${r.label}</div>
          <div class="lv2-record-note">${r.note}</div>
        </div>
      </div>`,
  ).join("");
}

function heroFactRows(): string {
  return HERO_FACTS.map(
    (f) => `
      <div class="lv2-fact">
        <span class="lv2-fact-k">${f.k}</span>
        <span class="lv2-fact-v">${f.v}</span>
      </div>`,
  ).join("");
}

export function shellHtml(): string {
  return `
  <div class="lv2">
    <a class="lv2-skip" href="#main">Skip to content</a>
    <header class="lv2-nav">
      <div class="lv2-nav-inner">
        <a class="lv2-brand" href="#top">
          <span data-logo></span>
          <span>streakr</span>
        </a>
        <nav class="lv2-nav-links">
          <a href="#live">Live demo</a>
          <a href="#universal">Contract</a>
          <a href="#records">Records</a>
          <a href="#install">Install</a>
          <a href="#api">API</a>
          <a href="#recipes">Recipes</a>
        </nav>
        <a class="lv2-star" href="${REPO_URL}" target="_blank" rel="noreferrer">
          ${GITHUB_MARK}
          <span>Star</span>
          <span class="lv2-star-count" data-real-stars hidden></span>
        </a>
      </div>
    </header>

    <main id="main">
    <section class="lv2-hero" id="top">
      <div class="lv2-hero-glow" aria-hidden="true"></div>
      <div class="lv2-hero-inner">
        <div class="lv2-hero-copy">
          ${eyebrow("Vanilla JS &nbsp;·&nbsp; MIT &nbsp;·&nbsp; any framework")}
          <h1 class="lv2-h1">
            Your activity data.<br />
            <span class="lv2-h1-accent">Beautifully presented.</span>
          </h1>
          <p class="lv2-sub">
            Streakr renders contribution data from anywhere. You own acquisition, caching and
            credentials; Streakr owns the responsive heatmap, ring, filters, statistics and day
            explorer.
          </p>
          <div class="lv2-cta">
            <a class="lv2-btn lv2-btn-primary" href="${REPO_URL}" target="_blank" rel="noreferrer">
              ${GITHUB_MARK}
              Star on GitHub
            </a>
            <button class="lv2-btn lv2-btn-ghost" type="button" data-copy="install">
              <code>${INSTALL_CMD}</code>
              <span class="lv2-copy-flag">copy</span>
            </button>
          </div>
        </div>
        <div class="lv2-facts">${heroFactRows()}</div>
      </div>
    </section>

    <section class="lv2-section" id="live">
      <div class="lv2-section-head">
        <div>
          ${eyebrow("01 — Live demo")}
          <h2 class="lv2-h2">Both layouts, side by side</h2>
        </div>
        <p class="lv2-section-sub">
          The same component draws a 53-week heatmap in wide containers and a radial year ring
          under 520px — it switches on container width, not on user agent. Everything here is a
          real instance: toggle a source chip and the grid, the ring, the records and the day
          explorer recompute. Use the controls to try range, week start, locale and states.
        </p>
      </div>

      <div class="lv2-stage">
        <div class="lv2-stage-desktop">
          <div class="lv2-stage-label">
            <span>Desktop — heatmap</span>
            <span>container ≥ 520px</span>
          </div>
          <div class="lv2-slot-frame">
            <div class="lv2-slot" id="slot-desktop" data-theme="dark"></div>
          </div>
        </div>

        <div class="lv2-stage-mobile">
          <div class="lv2-stage-label">
            <span>Mobile — ring</span>
            <span>&lt; 520px</span>
          </div>
          <div class="lv2-phone">
            <div class="lv2-phone-screen" data-theme="dark">
              <div class="lv2-phone-status">
                <span>9:41</span>
                <span data-device-badge>ring</span>
              </div>
              <div class="lv2-slot" id="slot-mobile"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="lv2-pg">
        <div class="lv2-panel lv2-controls">
          <div class="lv2-panel-title">Controls</div>
          <div class="lv2-control-groups" id="pg-controls"></div>
        </div>
        <div class="lv2-panel lv2-codepanel">
          <div class="lv2-panel-bar">
            <div class="lv2-panel-title">Your config, as code</div>
            <button class="lv2-copy" type="button" data-copy="live">copy</button>
          </div>
          <pre class="lv2-code"><code id="live-code"></code></pre>
        </div>
      </div>
    </section>

    <section class="lv2-section" id="universal">
      ${eyebrow("02 — Contract")}
      <h2 class="lv2-h2 lv2-h2-block">Any data. One shape.</h2>
      <p class="lv2-sub lv2-sub-sm">
        Brand presets ship from a separate, tree-shakeable entrypoint — import only the sources
        you render from <code>@rosado-io/streakr/presets</code>, or define your own key, name,
        color and SVG icon.
      </p>
      <div class="lv2-sources">${sourceCards()}</div>
      <div class="lv2-pillars">${pillarCards()}</div>
    </section>

    <section class="lv2-section" id="records">
      <div class="lv2-split">
        <div class="lv2-split-copy">
          ${eyebrow("03 — Records")}
          <h2 class="lv2-h2">Four numbers, computed for you</h2>
          <p class="lv2-sub lv2-sub-sm">
            Streaks come out of the validated daily series, so they respect whichever sources
            are switched on. Select the current year — or use the rolling range — and the card
            shows Current Streak; past years show Active Rate.
          </p>
        </div>
        <div class="lv2-records">${recordRows()}</div>
      </div>
    </section>

    <section class="lv2-section" id="install">
      <div class="lv2-section-head">
        <div>
          ${eyebrow("04 — Install")}
          <h2 class="lv2-h2">Data in. Calendar out.</h2>
        </div>
        <p class="lv2-section-sub">
          Ships ESM plus one stylesheet with no CSS dependencies, with separate entrypoints for
          presets and a Web Component. Drop it into a bundler, use any framework, or pull it off
          a CDN.
        </p>
      </div>
      <div class="lv2-panel">
        <div class="lv2-panel-bar">
          <div class="lv2-tabs" id="install-tabs">
            <button class="lv2-tab active" type="button" data-tab="npm">npm</button>
            <button class="lv2-tab" type="button" data-tab="pnpm">pnpm</button>
            <button class="lv2-tab" type="button" data-tab="yarn">yarn</button>
            <button class="lv2-tab" type="button" data-tab="cdn">CDN</button>
            <button class="lv2-tab" type="button" data-tab="element">Web Component</button>
          </div>
          <button class="lv2-copy" type="button" data-copy="install-tab">copy</button>
        </div>
        <pre class="lv2-code"><code id="install-code">${highlight(INSTALL_SNIPPETS.npm ?? "")}</code></pre>
      </div>
    </section>

    <section class="lv2-section" id="api">
      ${eyebrow("05 — API")}
      <h2 class="lv2-h2 lv2-h2-block">Customize everything that matters.</h2>
      <div class="lv2-pillars">${apiFeatureCards()}</div>
    </section>

    <section class="lv2-section" id="recipes">
      ${eyebrow("06 — Recipes")}
      <h2 class="lv2-h2 lv2-h2-block">Bring your data. Or borrow a recipe.</h2>
      <div class="lv2-agents">
        <div class="lv2-agents-copy">
          <p class="lv2-sub lv2-sub-sm">
            Recipes show one way to acquire and adapt data, but they stay in your application.
            Keep them, replace them, or connect your own API—the renderer only cares about its
            small serializable contract. Need a detail panel? <code>showDayDetail</code> covers
            the common case; the Day detail recipe shows a custom panel.
          </p>
          <div class="lv2-trailer">
            <div class="lv2-trailer-subject">fix(grid): pad trailing week columns</div>
            <div class="lv2-trailer-gap"></div>
            <div class="lv2-trailer-line">Co-authored-by: Claude &lt;noreply@anthropic.com&gt;</div>
            <div class="lv2-trailer-line">Co-authored-by: Codex &lt;codex@openai.com&gt;</div>
            <div class="lv2-trailer-gap"></div>
            <div class="lv2-trailer-out">
              <span class="lv2-trailer-arrow">→</span>
              <span class="lv2-pill">human 1</span>
              <span class="lv2-pill lv2-pill-claude">claude 1</span>
              <span class="lv2-pill lv2-pill-codex">codex 1</span>
            </div>
          </div>
        </div>
        <div class="lv2-panel">
          <div class="lv2-panel-bar">
            <div class="lv2-tabs" id="recipes-tabs">
              <button class="lv2-tab active" type="button" data-tab="github">GitHub JSON</button>
              <button class="lv2-tab" type="button" data-tab="local">Your API</button>
              <button class="lv2-tab" type="button" data-tab="detail">Day detail</button>
            </div>
            <button class="lv2-copy" type="button" data-copy="recipes-tab">copy</button>
          </div>
          <pre class="lv2-code"><code id="recipes-code">${highlight(RECIPE_SNIPPETS.github ?? "")}</code></pre>
        </div>
      </div>
    </section>

    <section class="lv2-outro">
      <div class="lv2-outro-glow" aria-hidden="true"></div>
      <h2 class="lv2-outro-h">Put your year on the page.</h2>
      <p class="lv2-outro-p">
        Free, MIT and framework-agnostic. Read the docs, or clone the repo and run the demo locally.
      </p>
      <div class="lv2-cta lv2-cta-center">
        <a class="lv2-btn lv2-btn-primary" href="${REPO_URL}#readme" target="_blank" rel="noreferrer">Read the docs</a>
        <a class="lv2-btn lv2-btn-ghost" href="${NPM_URL}" target="_blank" rel="noreferrer">View on npm</a>
      </div>
    </section>
    </main>

    <footer class="lv2-footer">
      <div class="lv2-footer-inner">
        <div class="lv2-brand">
          <span data-logo></span>
          <span>streakr</span>
        </div>
        <div class="lv2-footer-links">
          <a href="${REPO_URL}#readme" target="_blank" rel="noreferrer">Docs</a>
          <a href="${REPO_URL}/tree/main/docs/recipes" target="_blank" rel="noreferrer">Recipes</a>
          <a href="${REPO_URL}" target="_blank" rel="noreferrer">GitHub</a>
          <a href="${NPM_URL}" target="_blank" rel="noreferrer">npm</a>
          <a href="${REPO_URL}/blob/main/CHANGELOG.md" target="_blank" rel="noreferrer">Changelog</a>
          <a href="${REPO_URL}/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT</a>
        </div>
      </div>
      <div class="lv2-footer-bot">
        <span>© 2026 rosado.io</span>
        <span>Open source · MIT</span>
      </div>
    </footer>
  </div>
`;
}
