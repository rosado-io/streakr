import type { ComponentCtx } from "./config";
import type { RenderableDay } from "./types";

/** The payload is detached from internal data and obeys the public day contract. */
export const notifyDaySelection = (ctx: ComponentCtx, day: RenderableDay): void => {
  ctx.state.selectedDate = day.dateKey;
  const sources =
    day.sources === undefined
      ? undefined
      : Object.fromEntries(Object.entries(day.sources).filter(([key]) => ctx.state.sources[key]));
  ctx.cfg.onDaySelect?.({
    date: day.dateKey,
    count: day.total,
    ...(sources === undefined ? {} : { sources }),
  });
};

export const markSelectedDay = (root: Element, date: string | null): void => {
  const cells = Array.from(root.querySelectorAll<SVGElement>('[data-date][role="button"]'));
  let matched = false;
  cells.forEach((cell) => {
    const selected =
      date !== null && cell.dataset.date === date && cell.getAttribute("aria-disabled") !== "true";
    if (selected) matched = true;
    cell.setAttribute("aria-pressed", String(selected));
    cell.setAttribute("tabindex", selected ? "0" : "-1");
  });
  if (!matched) {
    const firstFocusable = cells.find((cell) => cell.getAttribute("aria-disabled") !== "true");
    firstFocusable?.setAttribute("tabindex", "0");
  }
};
