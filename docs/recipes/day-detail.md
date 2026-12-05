# Day detail panel

## Built-in day detail panel

If you want a ready-to-use per-source breakdown inside the Streakr card (matching light and
dark themes, locale formatting, source filtering, and `Clear` / `Escape` support), pass
`showDayDetail: true`:

```ts
import { createStreakr } from "@rosado-io/streakr";
import "@rosado-io/streakr/styles.css";

createStreakr({
  target: document.querySelector<HTMLElement>("#streakr")!,
  years: [2026],
  days: [{ date: "2026-07-28", count: 7, sources: { github: 5, gitlab: 2 } }],
  showDayDetail: true,
});
```

## Custom panel & async details

Keep activity records and fetching in your application when you need custom layouts or
server-fetched details. Streakr emits a `StreakrDay` with the date and filtered totals; it
does not fetch details.

```html
<div id="streakr"></div>
<p id="detail" role="status" aria-live="polite">Select a day to explore.</p>
<button id="clear-day" type="button" hidden>Clear</button>
```

```ts
import { createStreakr, type StreakrDay } from "@rosado-io/streakr";
import "@rosado-io/streakr/styles.css";

const target = document.querySelector<HTMLElement>("#streakr")!;
const detail = document.querySelector<HTMLElement>("#detail")!;
const clearBtn = document.querySelector<HTMLButtonElement>("#clear-day")!;
let pending: AbortController | undefined;

function clearDetail() {
  pending?.abort();
  detail.textContent = "Select a day to explore.";
  clearBtn.hidden = true;
}

async function showDay(day: StreakrDay) {
  pending?.abort();
  const request = new AbortController();
  pending = request;
  detail.textContent = `Loading activity for ${day.date}…`;
  clearBtn.hidden = false;
  try {
    // Pass the selected source keys to an application-owned endpoint.
    const query = new URLSearchParams({ date: day.date });
    if (day.sources) query.set("sources", Object.keys(day.sources).join(","));
    const response = await fetch(`/api/activity/details?${query}`, { signal: request.signal });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    // This example endpoint returns a plain-text summary.
    const summary = await response.text();
    if (request.signal.aborted) return;
    detail.textContent = `${day.date} · ${day.count} contributions. ${summary}`;
  } catch {
    if (request.signal.aborted) return;
    detail.textContent = `Could not load activity for ${day.date}. Select the day to retry.`;
  }
}

const streakr = createStreakr({
  target,
  years: [2026],
  days: [{ date: "2026-07-28", count: 7 }],
  onDaySelect: (day) => { void showDay(day); },
  onYearChange: clearDetail,
  onSourceToggle: clearDetail,
});

clearBtn.addEventListener("click", () => {
  streakr.clearSelection();
  clearDetail();
});

// On teardown, abort outstanding requests before removing the component.
function dispose() {
  pending?.abort();
  streakr.destroy();
}
```

Clear or recompute the detail panel when updating data or filters programmatically,
since `update()` and `setSources()` do not emit `onDaySelect`. Validate structured
API responses at your application boundary before rendering records.
