import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStreakr } from "../component/streakr";
import { DEFAULT_LABELS, resolveLabels } from "../types/labels";
import type { StreakrDay, StreakrInstance, StreakrOptions } from "../types";

describe("core v2 API", () => {
  let target: HTMLDivElement;
  let instance: StreakrInstance | null = null;
  let width = 800;

  const baseOptions = (patch: Partial<Omit<StreakrOptions, "target">> = {}): StreakrOptions => ({
    target,
    years: [2025, 2026],
    year: 2026,
    today: "2026-01-10",
    sources: [
      { key: "work", name: "Work", color: "#39d353" },
      { key: "personal", name: "Personal", color: "#7ba8e8" },
    ],
    days: [
      { date: "2025-12-28", count: 4, sources: { work: 4 } },
      { date: "2026-01-02", count: 7, sources: { work: 5, personal: 2 } },
      { date: "2026-01-05", count: 3, sources: { work: 3 } },
      { date: "2026-01-10", count: 1, sources: { personal: 1 } },
    ],
    ...patch,
  });

  beforeEach(() => {
    width = 800;
    target = document.createElement("div");
    document.body.appendChild(target);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({
      width,
      height: 360,
      top: 0,
      left: 0,
      bottom: 360,
      right: width,
      x: 0,
      y: 0,
      toJSON: () => "",
    }));
  });

  afterEach(() => {
    instance?.destroy();
    instance = null;
    target.remove();
    document.body.querySelectorAll(".sk-tooltip-portal, .sk-tooltip").forEach((el) => el.remove());
    vi.restoreAllMocks();
  });

  describe("controlled selection and getState()", () => {
    it("respects initial selectedDate without firing onDaySelect", () => {
      const onDaySelect = vi.fn<(day: StreakrDay) => void>();
      instance = createStreakr(baseOptions({ selectedDate: "2026-01-02", onDaySelect }));

      expect(onDaySelect).not.toHaveBeenCalled();
      expect(target.querySelector('[data-date="2026-01-02"]')?.getAttribute("aria-pressed")).toBe(
        "true",
      );
      expect(instance.getState()).toEqual({
        year: 2026,
        range: "year",
        activeSources: ["work", "personal"],
        selectedDate: "2026-01-02",
        mode: "heatmap",
      });
    });

    it("supports selectedDate: null and keeps keyboard entry tabindex=0", () => {
      instance = createStreakr(baseOptions({ selectedDate: null }));
      expect(instance.getState().selectedDate).toBeNull();
      expect(target.querySelectorAll('[data-date][aria-pressed="true"]')).toHaveLength(0);
      expect(target.querySelectorAll('[data-date][tabindex="0"]')).toHaveLength(1);
    });

    it("selectDay() and clearSelection() mutate heatmap DOM in place without rebuilding SVG", () => {
      const onDaySelect = vi.fn();
      instance = createStreakr(baseOptions({ onDaySelect }));
      const svgBefore = target.querySelector(".sk-heatmap-svg");
      expect(svgBefore).toBeTruthy();

      instance.selectDay("2026-01-05");
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
      expect(onDaySelect).not.toHaveBeenCalled();
      expect(instance.getState().selectedDate).toBe("2026-01-05");
      expect(target.querySelector('[data-date="2026-01-05"]')?.getAttribute("aria-pressed")).toBe(
        "true",
      );

      instance.clearSelection();
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
      expect(onDaySelect).not.toHaveBeenCalled();
      expect(instance.getState().selectedDate).toBeNull();
      expect(target.querySelectorAll('[data-date][aria-pressed="true"]')).toHaveLength(0);
    });

    it("selectDay() updates ring selection in place without rebuilding SVG", () => {
      width = 375;
      const onDaySelect = vi.fn();
      instance = createStreakr(baseOptions({ onDaySelect }));
      const svgBefore = target.querySelector(".sk-ring-svg");
      expect(svgBefore).toBeTruthy();
      expect(instance.getState().mode).toBe("ring");

      instance.selectDay("2026-01-02");
      expect(target.querySelector(".sk-ring-svg")).toBe(svgBefore);
      expect(onDaySelect).not.toHaveBeenCalled();
      expect(target.querySelector(".sk-ring-count")?.textContent).toBe("7");
      expect(target.querySelector(".sk-ring-date")?.textContent).toBe("Jan 2");
      expect(target.querySelector('[data-date="2026-01-02"]')?.getAttribute("aria-pressed")).toBe(
        "true",
      );
    });

    it("update({ selectedDate }) updates selection without rebuilding SVG", () => {
      instance = createStreakr(baseOptions());
      const svgBefore = target.querySelector(".sk-heatmap-svg");

      instance.update({ selectedDate: "2026-01-02" });
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
      expect(instance.getState().selectedDate).toBe("2026-01-02");

      instance.update({ selectedDate: null });
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
      expect(instance.getState().selectedDate).toBeNull();
    });
  });

  describe("enableAllSources() callback", () => {
    it("fires onSourceToggle for each re-enabled source", () => {
      const onSourceToggle = vi.fn();
      instance = createStreakr(baseOptions({ onSourceToggle }));
      instance.setSources({ work: false, personal: false });

      const enableAllBtn = target.querySelector<HTMLButtonElement>(".sk-noprov .sk-year-tab");
      expect(enableAllBtn).toBeTruthy();
      enableAllBtn?.click();

      expect(onSourceToggle).toHaveBeenCalledTimes(2);
      expect(onSourceToggle).toHaveBeenNthCalledWith(1, "work", true, {
        work: true,
        personal: true,
      });
      expect(onSourceToggle).toHaveBeenNthCalledWith(2, "personal", true, {
        work: true,
        personal: true,
      });
      expect(instance.getState().activeSources).toEqual(["work", "personal"]);
    });
  });

  describe("non-destructive year modal", () => {
    it("opens and closes the year modal without rebuilding the SVG heatmap", () => {
      const manyYears = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
      instance = createStreakr(
        baseOptions({
          years: manyYears,
          labels: {
            moreYears: "Más años",
            selectYear: "Elegir año",
            close: "Cerrar",
          },
        }),
      );

      const svgBefore = target.querySelector(".sk-heatmap-svg");
      const moreBtn = target.querySelector<HTMLButtonElement>(".sk-year-more");
      expect(moreBtn?.getAttribute("aria-label")).toBe("Más años");

      moreBtn?.click();
      expect(target.querySelector(".sk-modal-overlay")).toBeTruthy();
      expect(target.querySelector(".sk-modal")?.getAttribute("aria-label")).toBe("Elegir año");
      expect(target.querySelector(".sk-modal-close")?.getAttribute("aria-label")).toBe("Cerrar");
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);

      // Closing via close button keeps the same SVG instance
      target.querySelector<HTMLButtonElement>(".sk-modal-close")?.click();
      expect(target.querySelector(".sk-modal-overlay")).toBeNull();
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);

      // Re-open and close via Escape
      moreBtn?.click();
      expect(target.querySelector(".sk-modal-overlay")).toBeTruthy();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      expect(target.querySelector(".sk-modal-overlay")).toBeNull();
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
    });
  });

  describe("header branding, visibility, and rolling range", () => {
    it("supports custom title, title: null, showBrand: false, and showHeader: false", () => {
      instance = createStreakr(baseOptions({ title: "My Activity", showBrand: false }));
      expect(target.querySelector(".sk-logo")).toBeNull();
      expect(target.querySelector(".sk-title")?.textContent).toBe("My Activity");

      instance.update({ title: null });
      expect(target.querySelector(".sk-title")).toBeNull();

      instance.update({ showHeader: false });
      expect(target.querySelector(".sk-header")).toBeNull();

      instance.update({ showHeader: true, showBrand: true, title: "Restored" });
      expect(target.querySelector(".sk-logo")).toBeTruthy();
      expect(target.querySelector(".sk-title")?.textContent).toBe("Restored");
    });

    it("hides year chips and uses last12Months label in rolling range", () => {
      instance = createStreakr(
        baseOptions({
          range: "rolling",
          weekStart: 1,
          labels: { last12Months: "Últimos 12 meses" },
        }),
      );
      expect(target.querySelector(".sk-years-list")).toBeNull();
      expect(target.querySelector(".sk-subtitle")?.textContent).toBe("Últimos 12 meses");
      expect(instance.getState().range).toBe("rolling");
      // Includes 2025-12-28 across the year boundary
      expect(target.querySelector('[data-date="2025-12-28"]')).toBeTruthy();

      instance.update({ range: "year", weekStart: 0 });
      expect(target.querySelector(".sk-years-list")).toBeTruthy();
    });
  });

  describe("tooltip Popover API and portal fallback", () => {
    it("portals to tooltipContainer and syncs theme/accent without rebuilding SVG", () => {
      const containerA = document.createElement("div");
      const containerB = document.createElement("div");
      document.body.append(containerA, containerB);

      instance = createStreakr(
        baseOptions({
          tooltipContainer: containerA,
          theme: "dark",
          accent: "#39d353",
          locale: "es-MX",
          labels: {
            contributions: (n) => `${n} aportes`,
          },
        }),
      );

      const portal = containerA.querySelector<HTMLElement>(".sk-tooltip-portal");
      expect(portal?.dataset.theme).toBe("dark");
      expect(portal?.style.getPropertyValue("--sk-accent")).toBe("#39d353");

      const svgBefore = target.querySelector(".sk-heatmap-svg");
      const cell = target.querySelector<SVGRectElement>('[data-date="2026-01-02"]')!;
      cell.dispatchEvent(new MouseEvent("mouseenter", { clientX: 40, clientY: 40 }));
      const tooltip = containerA.querySelector<HTMLElement>(".sk-tooltip");
      expect(tooltip?.textContent).toContain("7 aportes");

      instance.update({ theme: "light", accent: "#ff5500", tooltipContainer: containerB });
      expect(target.querySelector(".sk-heatmap-svg")).toBe(svgBefore);
      const portalB = containerB.querySelector<HTMLElement>(".sk-tooltip-portal");
      expect(portalB?.dataset.theme).toBe("light");
      expect(portalB?.style.getPropertyValue("--sk-accent")).toBe("#ff5500");

      instance.destroy();
      instance = null;
      expect(containerB.querySelector(".sk-tooltip")).toBeNull();
      containerA.remove();
      containerB.remove();
    });

    it("uses native Popover API when supported and handles errors safely", () => {
      const showPopover = vi.fn();
      const hidePopover = vi.fn();
      const proto = HTMLElement.prototype as HTMLElement & {
        popover?: string | null;
        showPopover?: () => void;
        hidePopover?: () => void;
      };
      const hadPopover = "popover" in proto;
      const origShow = proto.showPopover;
      const origHide = proto.hidePopover;

      Object.defineProperty(proto, "popover", {
        configurable: true,
        writable: true,
        value: null,
      });
      proto.showPopover = showPopover;
      proto.hidePopover = hidePopover;

      try {
        instance = createStreakr(baseOptions());
        const tooltip = target.querySelector<HTMLElement>(".sk-root > .sk-tooltip");
        expect(tooltip).toBeTruthy();
        expect(tooltip?.getAttribute("popover")).toBe("manual");

        const cell = target.querySelector<SVGRectElement>('[data-date="2026-01-02"]')!;
        cell.dispatchEvent(new MouseEvent("mouseenter", { clientX: 20, clientY: 20 }));
        expect(showPopover).toHaveBeenCalledTimes(1);

        cell.dispatchEvent(new MouseEvent("mouseleave"));
        expect(hidePopover).toHaveBeenCalledTimes(1);

        // Even if showPopover throws, component stays resilient
        showPopover.mockImplementationOnce(() => {
          throw new Error("detached");
        });
        expect(() =>
          cell.dispatchEvent(new MouseEvent("mouseenter", { clientX: 20, clientY: 20 })),
        ).not.toThrow();
      } finally {
        instance?.destroy();
        instance = null;
        if (!hadPopover) {
          Reflect.deleteProperty(proto, "popover");
        }
        proto.showPopover = origShow;
        proto.hidePopover = origHide;
      }
    });
  });

  describe("contract validation for v2 options and labels helper", () => {
    it("resolves partial labels while preserving defaults", () => {
      const resolved = resolveLabels({ less: "Menos" });
      expect(resolved.less).toBe("Menos");
      expect(resolved.more).toBe(DEFAULT_LABELS.more);
      expect(DEFAULT_LABELS.contributions(0)).toBe("No contributions");
      expect(DEFAULT_LABELS.contributions(1)).toBe("1 contribution");
      expect(DEFAULT_LABELS.contributions(5)).toBe("5 contributions");
      expect(DEFAULT_LABELS.emptyTitle("2026")).toBe("No contributions in 2026");
      expect(DEFAULT_LABELS.ringResetAria("Jan 2")).toContain("Jan 2");
      expect(DEFAULT_LABELS.heatmapAria("2026")).toContain("2026");
      expect(DEFAULT_LABELS.ringAria("2026")).toContain("2026");
    });

    it("validates range, weekStart, levels, title, locale, selectedDate, and tooltipContainer", () => {
      expect(() => createStreakr(baseOptions({ range: "month" as unknown as "year" }))).toThrow(
        /invalid range/,
      );
      expect(() => createStreakr(baseOptions({ weekStart: 2 as unknown as 0 }))).toThrow(
        /invalid weekStart/,
      );
      expect(() => createStreakr(baseOptions({ levels: "bad" as unknown as "quantile" }))).toThrow(
        /levels/,
      );
      expect(() => createStreakr(baseOptions({ levels: [5, 2, 1] }))).toThrow(/levels/);
      expect(() => createStreakr(baseOptions({ title: 123 as unknown as string }))).toThrow(
        /title/,
      );
      expect(() => createStreakr(baseOptions({ locale: "   " }))).toThrow(/locale/);
      expect(() => createStreakr(baseOptions({ selectedDate: "bad-date" }))).toThrow(
        /selectedDate/,
      );
      expect(() => createStreakr(baseOptions({ selectedDate: 42 as unknown as string }))).toThrow(
        /selectedDate/,
      );
      expect(() =>
        createStreakr(baseOptions({ tooltipContainer: {} as unknown as HTMLElement })),
      ).toThrow(/tooltipContainer/);

      // Valid levels variants & updates
      instance = createStreakr(baseOptions({ levels: [1, 5, 10], streakGraceToday: false }));
      instance.update({
        levels: "linear",
        streakGraceToday: true,
        locale: "en-US",
        labels: { yearToDate: "YTD" },
      });
      instance.update({ levels: (count) => (count > 0 ? 4 : 0) });
      expect(target.querySelector(".sk-subtitle")?.textContent).toBe("YTD");
    });
  });
});
