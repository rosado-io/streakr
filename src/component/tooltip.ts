import type { StreakrSource } from "../types";
import { fmtDateLong } from "./calendar";
import type { ComponentCtx } from "./config";
import { sourceCount } from "./config";
import { h } from "./dom";
import { applyAccentVars } from "./theme";
import type { RenderableDay } from "./types";

export interface Tooltip {
  el: HTMLElement;
  show: (event: MouseEvent, day: RenderableDay) => void;
  showSourceLabel: (event: MouseEvent, source: StreakrSource) => void;
  move: (event: MouseEvent) => void;
  hide: () => void;
  mount: (root: HTMLElement, activeTheme: "dark" | "light") => void;
  syncTheme: (activeTheme: "dark" | "light") => void;
  destroy: () => void;
  bindCellEvents: (rect: SVGElement, day: RenderableDay) => void;
}

const TOOLTIP_OFFSET = 14;
const TOOLTIP_VIEWPORT_MARGIN = 8;

// Unique per instance so heatmap cells can reference their own tooltip with
// aria-describedby when several streakr instances share a document.
let tooltipIdSeq = 0;

const supportsPopover = (el: HTMLElement): boolean =>
  typeof HTMLElement !== "undefined" &&
  "popover" in HTMLElement.prototype &&
  typeof el.showPopover === "function" &&
  typeof el.hidePopover === "function";

const formatTooltipDate = (date: Date, locale: string): string => {
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return fmtDateLong(date);
  }
};

export const createTooltip = (ctx: ComponentCtx): Tooltip => {
  const el = h("div", {
    class: "sk-tooltip",
    id: `sk-tooltip-${++tooltipIdSeq}`,
    role: "tooltip",
    "aria-live": "polite",
  }) as HTMLElement;

  let usePopover = false;
  let popoverOpen = false;
  let portalHost: HTMLElement | null = null;
  let mountedContainer: HTMLElement | null = null;

  const openPopover = (): void => {
    if (!usePopover || popoverOpen) return;
    try {
      el.showPopover();
      popoverOpen = true;
    } catch {
      // Ignore if environment rejects popover calls on detached or mocked nodes.
    }
  };

  const closePopover = (): void => {
    if (!usePopover || !popoverOpen) return;
    try {
      el.hidePopover();
    } catch {
      // Ignore if popover was already closed or detached.
    }
    popoverOpen = false;
  };

  const syncTheme = (activeTheme: "dark" | "light"): void => {
    if (!portalHost) return;
    portalHost.dataset.theme = activeTheme;
    applyAccentVars(portalHost, ctx.cfg.accent, ctx.cfg.tintHeatmap);
  };

  const mount = (root: HTMLElement, activeTheme: "dark" | "light"): void => {
    const nextUsePopover = ctx.cfg.tooltipContainer === null && supportsPopover(el);
    if (nextUsePopover) {
      if (portalHost) {
        portalHost.remove();
        portalHost = null;
        mountedContainer = null;
      }
      usePopover = true;
      el.setAttribute("popover", "manual");
      el.style.margin = "0";
      el.style.inset = "auto";
      if (el.parentNode !== root) {
        root.appendChild(el);
      }
      return;
    }

    closePopover();
    usePopover = false;
    el.removeAttribute("popover");
    el.style.margin = "";
    el.style.inset = "";

    const container = ctx.cfg.tooltipContainer ?? document.body;
    if (!portalHost) {
      portalHost = h("div", {
        class: "sk-root sk-tooltip-portal",
        style: { padding: "0", display: "contents" },
      });
      portalHost.appendChild(el);
    } else if (el.parentNode !== portalHost) {
      portalHost.appendChild(el);
    }

    if (portalHost.parentNode !== container || mountedContainer !== container) {
      container.appendChild(portalHost);
      mountedContainer = container;
    }

    syncTheme(activeTheme);
  };

  const renderDay = (day: RenderableDay): void => {
    el.replaceChildren();
    el.appendChild(
      h("div", { class: "tt-date", text: formatTooltipDate(day.date, ctx.cfg.locale) }),
    );
    el.appendChild(h("div", { class: "tt-total", text: ctx.cfg.labels.contributions(day.total) }));
    ctx.cfg.sources
      .filter((source) => ctx.state.sources[source.key])
      .map((source) => ({ source, value: sourceCount(day, source.key) }))
      .filter(({ value }) => value > 0)
      .forEach(({ source, value }) => {
        el.appendChild(
          h("div", { class: "tt-row" }, [
            h("span", { class: "tt-label" }, [
              h("span", { class: "dot", style: { background: source.color } }),
              source.name,
            ]),
            h("span", { class: "tt-val", text: value.toLocaleString(ctx.cfg.locale) }),
          ]),
        );
      });
  };

  const place = (x: number, y: number): void => {
    // Clamp to the viewport so cells near the right/bottom edges do not push
    // the tooltip off-screen. The tooltip is position: fixed and stays in the
    // a11y tree (opacity only), so offsetWidth/Height are always measurable.
    const maxX = window.innerWidth - el.offsetWidth - TOOLTIP_VIEWPORT_MARGIN;
    const maxY = window.innerHeight - el.offsetHeight - TOOLTIP_VIEWPORT_MARGIN;
    el.style.left = `${Math.max(TOOLTIP_VIEWPORT_MARGIN, Math.min(x + TOOLTIP_OFFSET, maxX))}px`;
    el.style.top = `${Math.max(TOOLTIP_VIEWPORT_MARGIN, Math.min(y + TOOLTIP_OFFSET, maxY))}px`;
  };

  const reveal = (x: number, y: number): void => {
    openPopover();
    place(x, y);
    el.classList.add("visible");
  };

  const show = (event: MouseEvent, day: RenderableDay): void => {
    renderDay(day);
    reveal(event.clientX, event.clientY);
  };

  const showSourceLabel = (event: MouseEvent, source: StreakrSource): void => {
    el.replaceChildren();
    el.appendChild(
      h("div", { class: "tt-row" }, [
        h("span", { class: "tt-label" }, [
          h("span", { class: "dot", style: { background: source.color } }),
          source.name,
        ]),
      ]),
    );
    reveal(event.clientX, event.clientY);
  };

  const move = (event: MouseEvent): void => {
    place(event.clientX, event.clientY);
  };

  const hide = (): void => {
    el.classList.remove("visible");
    closePopover();
  };

  const destroy = (): void => {
    hide();
    el.remove();
    portalHost?.remove();
    portalHost = null;
    mountedContainer = null;
  };

  const bindCellEvents = (rect: SVGElement, day: RenderableDay): void => {
    rect.addEventListener("mouseenter", (event) => show(event, day));
    rect.addEventListener("mousemove", move);
    rect.addEventListener("mouseleave", hide);
    rect.addEventListener("focus", () => {
      const bounds = rect.getBoundingClientRect();
      renderDay(day);
      rect.setAttribute("aria-describedby", el.id);
      reveal(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    });
    rect.addEventListener("blur", () => {
      rect.removeAttribute("aria-describedby");
      hide();
    });
  };

  return { el, show, showSourceLabel, move, hide, mount, syncTheme, destroy, bindCellEvents };
};
