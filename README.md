# Streakr

[![npm version](https://badge.fury.io/js/@rosado-io%2Fstreakr.svg)](https://www.npmjs.com/package/@rosado-io/streakr)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![CI](https://github.com/rosado-io/streakr/actions/workflows/ci.yml/badge.svg)](https://github.com/rosado-io/streakr/actions/workflows/ci.yml)

Streakr is a framework-agnostic presentation layer for contribution and activity
calendars. You own data acquisition, credentials, caching, and persistence.
Streakr receives one serializable contract and renders a responsive heatmap,
mobile ring, source filters, year navigation, lifecycle states, and statistics.

```text
your API / database / file / build script
                    ↓
              StreakrDay[]
                    ↓
       heatmap · ring · filters · stats
```

The package contains no network clients, token handling, filesystem access, or
runtime dependencies. Streakr is published as ESM.

## Installation

```sh
npm install @rosado-io/streakr
# pnpm add @rosado-io/streakr
# yarn add @rosado-io/streakr
```

## Quickstart

```html
<div id="streakr"></div>
```

```ts
import { createStreakr } from "@rosado-io/streakr";
import "@rosado-io/streakr/styles.css";

const streakr = createStreakr({
  target: document.querySelector<HTMLElement>("#streakr")!,
  years: [2025, 2026],
  year: 2026,
  days: [
    {
      date: "2026-07-28",
      count: 7,
      sources: { work: 5, personal: 2 },
    },
  ],
  sources: [
    { key: "work", name: "Work", color: "#39d353" },
    { key: "personal", name: "Personal", color: "#4f8cff" },
  ],
  onYearChange(year) {
    void loadYear(year);
  },
});

let requestId = 0;

async function loadYear(year: number) {
  const currentRequest = ++requestId;
  streakr.update({ year, status: "loading" });
  try {
    const response = await fetch(`/api/activity?year=${year}`);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const days = await response.json();
    if (currentRequest !== requestId) return;
    streakr.update({ days, status: "ready" });
  } catch {
    if (currentRequest !== requestId) return;
    streakr.update({
      status: "error",
      errorMessage: "Activity could not be loaded.",
    });
  }
}
```

Pass multiple years in one `days` array when they are already available.
Streakr selects the requested year without calling application code.

## Data contract

```ts
interface StreakrDay {
  readonly date: string; // YYYY-MM-DD
  readonly count: number;
  readonly sources?: Readonly<Record<string, number>>;
}
```

Streakr validates its inputs before rendering:

- Dates must be real calendar dates in `YYYY-MM-DD` form.
- Counts must be non-negative safe integers.
- Dates and source keys must be unique.
- Every source key in a day must be declared in `sources`.
- When `sources` is present, its values must add up to `count`.
- `year` must appear in `years`.

String dates prevent UTC parsing from shifting a contribution into an adjacent
local day.

## API

### `createStreakr(options)`

| Option             | Type                                            | Default                    | Purpose                                                               |
| ------------------ | ----------------------------------------------- | -------------------------- | --------------------------------------------------------------------- |
| `target`           | `HTMLElement`                                   | required                   | Element that receives the component.                                  |
| `days`             | `readonly StreakrDay[]`                         | required                   | Serializable activity data to present.                                |
| `years`            | `readonly number[]`                             | required                   | Available year tabs.                                                  |
| `year`             | `number`                                        | last year                  | Selected year (used when `range: "year"`).                            |
| `range`            | `"year" \| "rolling"`                           | `"year"`                   | Calendar window: full calendar year or rolling last 53 weeks.         |
| `weekStart`        | `0 \| 1`                                        | `0`                        | First day of the week: `0` (Sunday) or `1` (Monday).                  |
| `today`            | `string`                                        | current date               | `YYYY-MM-DD` reference for year-to-date and rolling ranges.           |
| `status`           | `"loading" \| "empty" \| "ready" \| "error"`    | `"ready"`                  | Presentation lifecycle state.                                         |
| `errorMessage`     | `string`                                        | `labels.errorFallback`     | Message rendered by the error state.                                  |
| `sources`          | `readonly StreakrSource[]`                      | host presets               | Labels, colors, icons, and filter keys.                               |
| `theme`            | `"dark" \| "light" \| "system"`                 | `"dark"`                   | Visual theme.                                                         |
| `accent`           | six-digit hex color                             | `"#39d353"`                | Accent and optional heatmap tint.                                     |
| `tintHeatmap`      | `boolean`                                       | `true`                     | Derive heat levels from the accent.                                   |
| `levels`           | `StreakrLevels`                                 | `"quantile"`               | Intensity mapping: `"quantile"`, `"linear"`, `[t1, t2, t3]`, or fn.   |
| `streakGraceToday` | `boolean`                                       | `true`                     | Preserve `currentStreak` from yesterday when today has `0` activity.  |
| `title`            | `string \| null`                                | `"streakr"`                | Header title text; pass `null` to omit the title.                     |
| `showBrand`        | `boolean`                                       | `true`                     | Render the brand mark in the header.                                  |
| `showHeader`       | `boolean`                                       | `true`                     | Render the header section.                                            |
| `showSources`      | `boolean`                                       | `true`                     | Show source filter chips when useful.                                 |
| `showStats`        | `boolean`                                       | `true`                     | Show computed records.                                                |
| `showDayDetail`    | `boolean`                                       | `false`                    | Render the built-in day explorer panel inside the card.               |
| `locale`           | `string`                                        | `"en-US"`                  | BCP 47 locale tag for `Intl` months, weekdays, dates, and numbers.    |
| `labels`           | `Partial<StreakrLabels>`                        | `DEFAULT_LABELS`           | Override user-visible strings and ARIA labels.                        |
| `selectedDate`     | `string \| null`                                | —                          | Initial or controlled selected date (`YYYY-MM-DD`), or `null`.        |
| `tooltipContainer` | `HTMLElement`                                   | Popover API / `body`       | Fallback portal container for tooltips when Popover API is bypassed.  |
| `onDaySelect`      | `((day: StreakrDay) => void) \| null`           | —                          | Observe a user-selected day with filtered counts.                     |
| `onYearChange`     | `(year: number) => void`                        | —                          | Observe a user-selected year.                                         |
| `onSourceToggle`   | `(key, enabled, sourceState) => void`           | —                          | Observe source filter changes (including "Enable all").               |

#### Intensity levels (`levels`)

`levels` controls how non-zero counts map to intensity tiers `1..4` (`0` is always level `0`):

- `"quantile"` (default): `[0.25, 0.55, 0.8]` percentiles over non-zero days.
- `"linear"`: evenly spaced buckets from `0` to `max`.
- `readonly [number, number, number]`: explicit ascending thresholds `[t1, t2, t3]` (values `<= t1` → `1`, `<= t2` → `2`, `<= t3` → `3`, `> t3` → `4`).
- `(count, { max, nonZero }) => 0 | 1 | 2 | 3 | 4`: custom mapper function.

#### Instance methods

```ts
streakr.update({ days, status: "ready" });
streakr.setYear(2025);
streakr.setSources({ work: false });
streakr.selectDay("2026-07-28"); // or streakr.selectDay(null)
streakr.clearSelection();
const state = streakr.getState(); // { year, range, activeSources, selectedDate, mode }
streakr.destroy();
```

`selectDay(date)` and `clearSelection()` update cell and ring selection in place without
rebuilding the SVG and do not emit `onDaySelect`. `target` is intentionally absent from
`update()` — destroy and recreate an instance to move it.

#### Localization (`locale` & `labels`)

Pass any BCP 47 `locale` to localize month labels, weekday labels, numbers, and tooltip
dates via `Intl.DateTimeFormat` and `Intl.NumberFormat`. Combine with `labels` (partial
overrides over `DEFAULT_LABELS`) to translate UI strings and ARIA labels:

```ts
import { createStreakr, DEFAULT_LABELS } from "@rosado-io/streakr";

createStreakr({
  target,
  years: [2026],
  days,
  locale: "es-MX",
  weekStart: 1,
  labels: {
    ...DEFAULT_LABELS,
    totalContributions: "Contribuciones totales",
    bestStreak: "Mejor racha",
    currentStreak: "Racha actual",
    activeDays: "Días activos",
    daysUnit: "días",
    less: "Menos",
    more: "Más",
  },
});
```

#### Tooltips

Tooltips render in the browser's Top Layer via the native Popover API (`popover="manual"`),
preventing clipping inside containers with `overflow: hidden` or `transform`. When Popover
API is unavailable (or when `tooltipContainer` is explicitly provided), tooltips mount in a
theme-synced portal inside `tooltipContainer` or `document.body`.

### Explore a day

Enable the built-in day explorer panel inside the card with `showDayDetail: true` — it
displays the selected date, filtered total, per-source breakdown with shares and progress
bars, and a Clear button (`Escape` also clears selection):

```ts
createStreakr({
  target,
  years,
  days,
  showDayDetail: true,
});
```

All panel strings are customizable via `labels` (`dayDetailTitle`, `dayDetailIdleHeading`,
`dayDetailIdleHint`, `dayDetailEmpty`, `dayDetailClear`, `dayDetailClearAria`).

For custom panels or asynchronous data fetching, use `onDaySelect`:

```ts
createStreakr({
  target,
  years,
  days,
  onDaySelect(day) {
    // Your application owns the custom detail panel and any data fetching.
    detail.textContent = `${day.date}: ${day.count} contributions`;
    // Use day.date to look up commits, sessions, or other activities.
  },
});
```

Click a heatmap cell or ring day, use Enter/Space or arrow keys, or drag the ring
and release. The selected day stays highlighted across updates and responsive
view changes. Changing year selects today in the current year, or January 1 in
other years. Future days in the current year cannot be selected.

`onDaySelect` receives a fresh `StreakrDay`: `count` and `sources` include only
enabled sources. Total-only input days still omit `sources`; missing days have
zero counts. Mutating the payload does not modify the component's data.
Mounting, resizing, changing filters, and calling `update()` do not emit the
event. A ring drag previews days locally and emits once on release; cancellation
does not emit. Clear or refresh application-owned details when filters or the
year change. Replace the handler with `update({ onDaySelect })`, or remove it
with `update({ onDaySelect: null })`.

See the [day-detail recipe](docs/recipes/day-detail.md) for asynchronous details with
stale-response protection.

### Visual presets (`@rosado-io/streakr/presets`)

Built-in brand icons live in a dedicated tree-shakeable entrypoint so the core bundle stays
small when you only use a subset of sources or bring your own icons.

- Collections: `DEFAULT_SOURCES` (`github`, `gitlab`, `bitbucket`) and `AGENT_SOURCES`
  (`claude`, `codex`, `opencode`, `copilot`, `kimi`, `antigravity`).
- Named presets: `github`, `gitlab`, `bitbucket`, `claude`, `codex`, `opencode`, `copilot`,
  `kimi`, `antigravity`.

```ts
import { createStreakr } from "@rosado-io/streakr";
import { AGENT_SOURCES, DEFAULT_SOURCES, github, claude } from "@rosado-io/streakr/presets";

// Import everything
createStreakr({
  target,
  years,
  days,
  sources: [...DEFAULT_SOURCES, ...AGENT_SOURCES],
});

// Or tree-shake to only the sources you render
createStreakr({
  target,
  years,
  days,
  sources: [github, claude],
});
```

A custom `StreakrSource.icon` accepts either an inline SVG string (parsed and sanitized in an
inert `<template>`) or a factory returning an `SVGElement`:

```ts
const source = {
  key: "work",
  name: "Work",
  color: "#39d353",
  icon: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><circle cx="8" cy="8" r="6"/></svg>',
};
```

### Web Component (`@rosado-io/streakr/element`)

`@rosado-io/streakr/element` exports `defineStreakrElement(tagName = "streakr-calendar")`
with zero import-time side effects. Call it once in browser code to register the custom element.

- **Observed attributes:** `theme`, `accent`, `year`, `range`, `locale`, `week-start`.
- **Properties:** `options` (`StreakrElementOptions`), `days` (`StreakrDay[]`), `instance`
  (read-only `StreakrInstance | null`).
- **Methods:** `selectDay(date)`, `clearSelection()`, `getState()`.

#### React

```tsx
import { useEffect, useRef } from "react";
import { defineStreakrElement, type StreakrElement } from "@rosado-io/streakr/element";
import "@rosado-io/streakr/styles.css";

defineStreakrElement();

export function ActivityCalendar({ days }: { days: StreakrDay[] }) {
  const ref = useRef<StreakrElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.options = { range: "rolling", weekStart: 1, onDaySelect: console.log };
    ref.current.days = days;
  }, [days]);

  return <streakr-calendar ref={ref} theme="dark" accent="#39d353" />;
}
```

#### Vue

```vue
<script setup lang="ts">
import { onMounted, ref, watchEffect } from "vue";
import { defineStreakrElement, type StreakrElement } from "@rosado-io/streakr/element";
import "@rosado-io/streakr/styles.css";

defineStreakrElement();

const props = defineProps<{ days: StreakrDay[] }>();
const el = ref<StreakrElement | null>(null);

onMounted(() => {
  watchEffect(() => {
    if (!el.value) return;
    el.value.days = props.days;
  });
});
</script>

<template>
  <streakr-calendar ref="el" theme="dark" range="rolling" locale="en-US" />
</template>
```

#### Astro

```astro
---
import "@rosado-io/streakr/styles.css";
const { days } = Astro.props;
---

<streakr-calendar id="activity" theme="dark" range="rolling" data-days={JSON.stringify(days)} />

<script>
  import { defineStreakrElement, type StreakrElement } from "@rosado-io/streakr/element";

  defineStreakrElement();
  const el = document.querySelector<StreakrElement>("#activity");
  if (el?.dataset.days) {
    el.days = JSON.parse(el.dataset.days);
  }
</script>
```

## Migrating from v1 to v2

`v2.0.0` moves built-in source presets (and their brand SVGs) out of the root entrypoint into
`@rosado-io/streakr/presets` to keep the core bundle lean and tree-shakeable.

```diff
- import { createStreakr, DEFAULT_SOURCES, AGENT_SOURCES } from "@rosado-io/streakr";
+ import { createStreakr } from "@rosado-io/streakr";
+ import { DEFAULT_SOURCES, AGENT_SOURCES } from "@rosado-io/streakr/presets";
```

Other notable v2 changes:

- **`streakGraceToday` defaults to `true`:** when today has `0` contributions, `Current Streak`
  continues counting backwards from yesterday instead of dropping to `0` at midnight. Pass
  `streakGraceToday: false` to restore v1 behavior.
- **`enableAllSources` emits `onSourceToggle`:** clicking "Enable all" when all sources are
  disabled now notifies `onSourceToggle` for each re-enabled source so external panels stay
  in sync.
- **Top-layer tooltips:** tooltips now use the native Popover API (`popover="manual"`) with an
  automatic portal fallback (`tooltipContainer` / `document.body`), removing the need for host
  `MutationObserver` workarounds.
- **Inline SVG string icons:** `StreakrSource.icon` now accepts a sanitized SVG `string` in
  addition to a `() => SVGElement` factory.

## Recipes

Recipes are application-owned examples, not runtime exports:

- [Recipe index](docs/recipes/README.md)
- [GitHub public calendar](docs/recipes/github.md)
- [Custom API with loading and errors](docs/recipes/custom-api.md)
- [Local Git snapshot](docs/recipes/local-git.md)
- [Merge several sources](docs/recipes/multiple-sources.md)
- [Day detail panel](docs/recipes/day-detail.md)

Copy a recipe, adapt it, or ignore it and produce the contract however you want.
Keep credentials in a server, CI job, or local build process—not in browser
code.

## Responsive and accessible interaction

Containers at least 520px wide render a weekly heatmap. Smaller containers use
the radial ring. Both views are keyboard accessible:

- Year and source controls use native buttons and expose their active state.
- Heatmap days use one roving tab stop and arrow-key navigation.
- Ring days support arrows, Home, End, Enter, and Space.
- Loading, empty, and error states have accessible announcements.
- Motion respects `prefers-reduced-motion`.

### Future days

In the current year, days after `today` are future days. The ring draws them
transparent and non-interactive; the heatmap keeps them visible and focusable
with a "No contributions" label and `aria-disabled="true"` so keyboard navigation covers a uniform grid. They do not emit selection events.

## Styling

Import `@rosado-io/streakr/styles.css`. Override `--sk-*` custom properties on
`.sk-root` for deeper customization. The package has no external CSS
dependencies.

## Development

```sh
pnpm install
pnpm typecheck
pnpm typecheck:demo
pnpm lint
pnpm test:ci
pnpm build
pnpm build:demo
pnpm check:size
pnpm audit:dead-code
pnpm check:package
```

## License

MIT
