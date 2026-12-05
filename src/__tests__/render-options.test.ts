import { describe, expect, it, vi } from "vitest";
import {
  fmtDateLong,
  fmtDateShort,
  fmtNumber,
  getMonthLabelsShort,
  getWeekdayLabels,
  gridFromDays,
  localDateKey,
  monthHeaders,
  padDaysToRange,
  padDaysToYear,
  parseLocalDate,
  rollingRange,
} from "../component/calendar";
import { createInitialState, resolveConfig, type ComponentCtx } from "../component/config";
import { createBodyRenderer } from "../component/render/body";
import { renderHeatmap, renderSkeletonHeatmap } from "../component/render/heatmap";
import { createRingRenderer } from "../component/render/ring";
import { formatActiveRate } from "../component/render/stats";
import { createTooltip } from "../component/tooltip";
import type { LeveledDay } from "../component/types";

const makeCtx = (overrides: Partial<Parameters<typeof resolveConfig>[0]> = {}): ComponentCtx => {
  const target = document.createElement("div");
  const cfg = resolveConfig({
    target,
    days: [],
    years: [2024, 2025, 2026],
    year: 2026,
    today: "2026-03-15",
    ...overrides,
  });
  const state = createInitialState(cfg);
  return { cfg, state };
};

describe("rollingRange", () => {
  it("always produces 53 columns ending on today for every weekday and both weekStarts", () => {
    const weekStarts = [0, 1] as const;
    // 2026-03-08 (Sun) through 2026-03-14 (Sat) covers all 7 weekdays and crosses US DST
    for (const weekStart of weekStarts) {
      for (let day = 8; day <= 14; day++) {
        const today = new Date(2026, 2, day);
        const { start, end } = rollingRange(today, weekStart);
        expect(start.getDay()).toBe(weekStart);
        expect(localDateKey(end)).toBe(localDateKey(today));
        const days = padDaysToRange([], start, end);
        expect(days.length).toBeGreaterThanOrEqual(365);
        expect(days.length).toBeLessThanOrEqual(371);
        const cols = gridFromDays(days, weekStart);
        expect(cols).toHaveLength(53);
        expect(cols[0]?.[0]?.dateKey).toBe(localDateKey(start));
      }
    }
  });

  it("crosses year boundaries cleanly", () => {
    const today = parseLocalDate("2026-01-10");
    const { start, end } = rollingRange(today, 0);
    expect(start.getFullYear()).toBe(2025);
    expect(end.getFullYear()).toBe(2026);
    const days = padDaysToRange([], start, end);
    expect(days.at(0)?.dateKey).toBe(localDateKey(start));
    expect(days.at(-1)?.dateKey).toBe("2026-01-10");
  });
});

describe("weekStart alignment", () => {
  it("aligns leading nulls for Sunday-start (0) vs Monday-start (1)", () => {
    // 2026-01-01 is a Thursday (getDay() === 4)
    const days = padDaysToYear([], 2026);
    const colsSun = gridFromDays(days, 0);
    const colsMon = gridFromDays(days, 1);

    // Sunday-start: Sun(0), Mon(1), Tue(2), Wed(3) are null; Thu(4) is Jan 1
    expect(colsSun[0]?.slice(0, 4).every((d) => d === null)).toBe(true);
    expect(colsSun[0]?.[4]?.dateKey).toBe("2026-01-01");

    // Monday-start: Mon(0), Tue(1), Wed(2) are null; Thu(3) is Jan 1
    expect(colsMon[0]?.slice(0, 3).every((d) => d === null)).toBe(true);
    expect(colsMon[0]?.[3]?.dateKey).toBe("2026-01-01");
  });

  it("aligns weekday row labels for Sunday-start vs Monday-start", () => {
    expect(getWeekdayLabels("en-US", 0)).toEqual([
      { row: 1, label: "Mon" },
      { row: 3, label: "Wed" },
      { row: 5, label: "Fri" },
    ]);
    expect(getWeekdayLabels("en-US", 1)).toEqual([
      { row: 0, label: "Mon" },
      { row: 2, label: "Wed" },
      { row: 4, label: "Fri" },
    ]);
  });

  it("positions SVG weekday labels differently for weekStart 0 vs 1", () => {
    const days = padDaysToYear([], 2026).map((d): LeveledDay => ({ ...d, level: 0 }));
    const wrap0 = document.createElement("div");
    const wrap1 = document.createElement("div");
    const noop = () => {};

    renderHeatmap(wrap0, days, 820, "Heatmap 0", noop, parseLocalDate("2026-01-01"), undefined, {
      weekStart: 0,
      locale: "en-US",
    });
    renderHeatmap(wrap1, days, 820, "Heatmap 1", noop, parseLocalDate("2026-01-01"), undefined, {
      weekStart: 1,
      locale: "en-US",
    });

    const getMonY = (wrap: HTMLElement) =>
      Array.from(wrap.querySelectorAll("text"))
        .find((el) => el.textContent === "Mon")
        ?.getAttribute("y");

    expect(Number(getMonY(wrap1))).toBeLessThan(Number(getMonY(wrap0)));
  });
});

describe("locale & labels formatting", () => {
  it("formats months, dates, numbers, and active rate with Intl", () => {
    const esMonths = getMonthLabelsShort("es-MX");
    expect(esMonths).toHaveLength(12);
    expect(esMonths[0]).toBe(
      new Intl.DateTimeFormat("es-MX", { month: "short" }).format(new Date(2024, 0, 1)),
    );

    const date = parseLocalDate("2026-03-15");
    expect(fmtDateLong(date, "en-US")).toBe("Sunday, March 15, 2026");
    expect(fmtDateShort(date, "en-US")).toBe("Mar 15");
    expect(fmtDateLong(date, "es-MX")).toBe(
      new Intl.DateTimeFormat("es-MX", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(date),
    );
    expect(fmtNumber(12345, "de-DE")).toBe(new Intl.NumberFormat("de-DE").format(12345));
    expect(formatActiveRate(182, 2025, "de-DE")).toBe(
      new Intl.NumberFormat("de-DE", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format((182 / 365) * 100),
    );
    expect(formatActiveRate(10, null, "en-US")).toBe("0");

    const cols = gridFromDays(padDaysToYear([], 2026));
    const headers = monthHeaders(cols, "es-MX");
    expect(headers[0]?.label).toBe(esMonths[0]);
  });

  it("renders heatmap cells and skeleton with custom locale and labels", () => {
    const ctx = makeCtx({
      range: "rolling",
      weekStart: 1,
      locale: "es-MX",
      labels: {
        loadingHeatmap: "Cargando mapa de calor",
        contributions: (n) => `${n} contribuciones`,
      },
    });
    const skeleton = renderSkeletonHeatmap(ctx, 820);
    expect(skeleton.getAttribute("aria-label")).toBe("Cargando mapa de calor");
    expect(skeleton.querySelectorAll("g > g")).toHaveLength(53);

    const wrap = document.createElement("div");
    const { start, end } = rollingRange(ctx.cfg.today, 1);
    const days = padDaysToRange([], start, end).map((d): LeveledDay => ({
      ...d,
      total: d.dateKey === "2026-03-15" ? 7 : 0,
      level: 2,
    }));
    renderHeatmap(wrap, days, 820, "Mapa", () => {}, ctx.cfg.today, undefined, {
      weekStart: 1,
      locale: "es-MX",
      labels: ctx.cfg.labels,
    });
    const todayCell = wrap.querySelector('[data-date="2026-03-15"]');
    expect(todayCell?.getAttribute("aria-label")).toContain("7 contribuciones");
  });

  it("renders body states (ready, loading, empty, noSources, error) with custom locale & labels", () => {
    const customLabels = {
      less: "Menos",
      more: "Más",
      last12Months: "Últimos 12 meses",
      totalContributions: "Contribuciones",
      bestStreak: "Mejor racha",
      currentStreak: "Racha actual",
      activeDays: "Días activos",
      daysUnit: "días",
      enableAll: "Activar todas",
      emptyTitle: (period: string) => `Sin actividad en ${period}`,
      emptySubtitle: "Vuelve más tarde.",
      noSources: "Todas las fuentes están desactivadas.",
      errorTitle: "Error al cargar",
      loadingActivity: "Cargando actividad",
      heatmapAria: (period: string) => `Mapa de actividad para ${period}`,
    };
    const ctx = makeCtx({
      range: "rolling",
      year: 2024,
      locale: "de-DE",
      labels: customLabels,
    });
    const tooltip = createTooltip(ctx);
    const ring = createRingRenderer(ctx, vi.fn());
    const body = createBodyRenderer(ctx, {
      tooltip,
      ring,
      onSelectDay: vi.fn(),
      onEnableAll: vi.fn(),
      setCurrentDraw: vi.fn(),
    });

    const { start, end } = rollingRange(ctx.cfg.today, ctx.cfg.weekStart);
    const leveled = padDaysToRange([], start, end).map((d): LeveledDay => ({ ...d, level: 1 }));

    const readyEl = body.renderReadyBody(
      leveled,
      { total: 1234, active: 200, best: 45, current: 12 },
      false,
    );
    // Simulate wide container for desktop heatmap draw
    const wrap = readyEl.querySelector<HTMLElement>(".sk-heatmap-wrap");
    if (wrap) {
      vi.spyOn(wrap, "getBoundingClientRect").mockReturnValue({
        width: 820,
        height: 150,
        top: 0,
        left: 0,
        bottom: 150,
        right: 820,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
    }
    (readyEl as HTMLElement & { __skDraw?: () => void }).__skDraw?.();

    expect(readyEl.querySelector(".sk-legend")?.textContent).toBe("MenosMás");
    expect(readyEl.querySelector(".sk-heatmap-svg")?.getAttribute("aria-label")).toBe(
      "Mapa de actividad para Últimos 12 meses",
    );
    const text = readyEl.textContent ?? "";
    expect(text).toContain("Contribuciones");
    expect(text).toContain(new Intl.NumberFormat("de-DE").format(1234));
    expect(text).toContain("Mejor racha");
    expect(text).toContain("Racha actual");
    expect(text).toContain("días");
    expect(text).toContain("Días activos");

    const loadingEl = body.renderLoadingBody();
    expect(loadingEl.getAttribute("aria-label")).toBe("Cargando actividad");
    expect(loadingEl.textContent).toContain("Racha actual");

    const emptyEl = body.renderEmpty(true);
    expect(emptyEl.querySelector(".sk-empty-title")?.textContent).toBe(
      "Sin actividad en Últimos 12 meses",
    );
    expect(emptyEl.querySelector(".sk-empty-sub")?.textContent).toBe("Vuelve más tarde.");
    expect(emptyEl.querySelector("button")?.textContent).toBe("Activar todas");

    const noSourcesEl = body.renderNoSources();
    expect(noSourcesEl.textContent).toContain("Todas las fuentes están desactivadas.");
    expect(noSourcesEl.querySelector("button")?.textContent).toBe("Activar todas");

    const errorEl = body.renderError();
    expect(errorEl.querySelector(".sk-empty-title")?.textContent).toBe("Error al cargar");
  });
});
