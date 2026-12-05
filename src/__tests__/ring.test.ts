import { describe, expect, it, vi } from "vitest";
import {
  dayToHandRotation,
  padDaysToRange,
  parseLocalDate,
  rollingRange,
} from "../component/calendar";
import { createInitialState, resolveConfig, type ComponentCtx } from "../component/config";
import { createRingRenderer, findDayByDateKey, updateRingCenter } from "../component/render/ring";
import type { LeveledDay } from "../component/types";

const lday = (dateKey: string, total: number, level: LeveledDay["level"] = 0): LeveledDay => ({
  date: parseLocalDate(dateKey),
  dateKey,
  total,
  level,
  sources: {},
});

const makeCtx = (overrides: Partial<Parameters<typeof resolveConfig>[0]> = {}): ComponentCtx => {
  const target = document.createElement("div");
  const cfg = resolveConfig({
    target,
    days: [],
    years: [2025, 2026],
    year: 2026,
    today: "2026-03-15",
    ...overrides,
  });
  const state = createInitialState(cfg);
  return { cfg, state };
};

describe("parseLocalDate", () => {
  it("parses the key as a local calendar day", () => {
    const date = parseLocalDate("2026-12-31");
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(31);
    expect(date.getHours()).toBe(0);
  });
});

describe("findDayByDateKey", () => {
  it("returns the matching day", () => {
    const days = [lday("2026-01-01", 1), lday("2026-01-02", 2)];
    expect(findDayByDateKey(days, "2026-01-02").total).toBe(2);
  });

  it("falls back to the first day when the key is missing", () => {
    const days = [lday("2026-01-01", 1)];
    expect(findDayByDateKey(days, "2026-03-03").dateKey).toBe("2026-01-01");
  });

  it("synthesizes an empty local day for an empty list", () => {
    const day = findDayByDateKey([], "2026-06-15");
    expect(day.dateKey).toBe("2026-06-15");
    expect(day.total).toBe(0);
    expect(day.level).toBe(0);
    expect(day.date.getFullYear()).toBe(2026);
    expect(day.date.getMonth()).toBe(5);
    expect(day.date.getDate()).toBe(15);
  });
});

describe("ring rolling range & localization", () => {
  it("computes hand rotation relative to a custom rolling startDate", () => {
    const start = parseLocalDate("2025-03-16");
    expect(dayToHandRotation(start, 365, start)).toBeCloseTo(0, 5);
    const mid = parseLocalDate("2025-09-14");
    expect(dayToHandRotation(mid, 365, start)).toBeGreaterThan(Math.PI * 0.9);
  });

  it("renders rolling ring with 12 month labels, no future days, and localized labels", () => {
    const ctx = makeCtx({
      range: "rolling",
      locale: "es-MX",
      labels: {
        last12Months: "Últimos 12 meses",
        reset: "HOY",
        ringAria: (period) => `Anillo de actividad para ${period}`,
        ringResetAria: (dateLabel) => `Seleccionado ${dateLabel}`,
        contributions: (n) => `${n} aportes`,
      },
    });
    const { start, end } = rollingRange(ctx.cfg.today, ctx.cfg.weekStart);
    const days = padDaysToRange([], start, end).map((d): LeveledDay => ({
      ...d,
      level: d.dateKey === "2026-03-15" ? 3 : 0,
    }));
    const wrap = document.createElement("div");
    const renderer = createRingRenderer(ctx, vi.fn());
    renderer.renderRing(wrap, days);

    const svgEl = wrap.querySelector(".sk-ring-svg");
    expect(svgEl?.getAttribute("aria-label")).toBe("Anillo de actividad para Últimos 12 meses");
    expect(wrap.querySelectorAll(".sk-ring-line--future")).toHaveLength(0);
    expect(wrap.querySelectorAll(".sk-ring-months text")).toHaveLength(12);
    expect(wrap.querySelector(".sk-ring-reset")?.textContent).toBe("HOY");

    const skeletonSvg = renderer.renderSkeletonRing();
    expect(skeletonSvg.querySelectorAll(".sk-ring-skeleton-line").length).toBe(days.length);
    const skeletonCenter = renderer.renderSkeletonRingCenter();
    expect(skeletonCenter.querySelector(".sk-ring-reset")?.textContent).toBe("HOY");
  });

  it("formats ring center count and date using the provided locale", () => {
    const center = document.createElement("div");
    const count = document.createElement("div");
    count.className = "sk-ring-count";
    const date = document.createElement("div");
    date.className = "sk-ring-date";
    center.append(count, date);

    updateRingCenter(center, lday("2026-03-15", 1234), "de-DE", {
      ringResetAria: (d) => `Gewählt ${d}`,
    });

    expect(count.textContent).toBe(new Intl.NumberFormat("de-DE").format(1234));
    expect(date.textContent).toBe(
      new Intl.DateTimeFormat("de-DE", { month: "short", day: "numeric" }).format(
        parseLocalDate("2026-03-15"),
      ),
    );
    expect(center.getAttribute("aria-label")).toContain("Gewählt");
  });
});
