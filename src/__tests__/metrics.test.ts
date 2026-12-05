import { describe, it, expect, vi } from "vitest";
import { padDaysToRange, parseLocalDate } from "../component/calendar";
import { computeStats, formatTotalLabel, levelize } from "../component/metrics";
import type { LeveledDay, RenderableDay } from "../component/types";
import { computeLevels } from "../core/leveling";

function sday(date: string, total: number): RenderableDay {
  return { date: parseLocalDate(date), dateKey: date, total };
}

describe("levelize & computeLevels", () => {
  it("assigns level 0 to every day when there are no contributions", () => {
    const days = [sday("2025-06-15", 0), sday("2025-06-16", 0), sday("2025-06-17", 0)];
    const leveled = levelize(days);
    expect(leveled).toHaveLength(3);
    expect(leveled.every((d) => d.level === 0)).toBe(true);
  });

  it("assigns levels 0–4 from the active-day distribution (quantile default)", () => {
    const days = [
      sday("2025-06-15", 0),
      sday("2025-06-16", 1),
      sday("2025-06-17", 3),
      sday("2025-06-18", 7),
      sday("2025-06-19", 15),
      sday("2025-06-20", 30),
      sday("2025-06-21", 100),
    ];
    const byTotal = new Map<number, LeveledDay["level"]>(
      levelize(days).map((d) => [d.total, d.level]),
    );

    expect(byTotal.get(0)).toBe(0);
    expect(byTotal.get(1)).toBe(1);
    expect(byTotal.get(7)).toBe(2);
    expect(byTotal.get(30)).toBe(3);
    expect(byTotal.get(100)).toBe(4);
  });

  it("preserves day fields and returns levels in input order", () => {
    const days = [
      sday("2025-06-16", 1),
      sday("2025-06-17", 3),
      sday("2025-06-18", 7),
      sday("2025-06-19", 15),
      sday("2025-06-20", 30),
      sday("2025-06-21", 100),
    ];
    const leveled = levelize(days);
    expect(leveled.map((d) => d.dateKey)).toEqual([
      "2025-06-16",
      "2025-06-17",
      "2025-06-18",
      "2025-06-19",
      "2025-06-20",
      "2025-06-21",
    ]);
    expect(leveled.every((d) => d.sources === undefined)).toBe(true);
  });

  it("supports linear leveling strategy", () => {
    expect(computeLevels([0, 0, 0], "linear")).toEqual([0, 0, 0]);
    expect(computeLevels([0, 1, 2, 3, 4], "linear")).toEqual([0, 1, 2, 3, 4]);
    expect(computeLevels([0, 1, 50, 100, 150, 200], "linear")).toEqual([0, 1, 1, 2, 3, 4]);
    const days = [sday("2025-06-15", 0), sday("2025-06-16", 2), sday("2025-06-17", 4)];
    expect(levelize(days, "linear").map((d) => d.level)).toEqual([0, 2, 4]);
  });

  it("supports explicit threshold tuple leveling", () => {
    const thresholds = [2, 5, 10] as const;
    expect(computeLevels([0, 1, 2, 3, 5, 6, 10, 11], thresholds)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });

  it("supports custom callback leveling with max and nonZero context", () => {
    const fn = vi.fn((count: number, ctx: { max: number; nonZero: readonly number[] }) => {
      if (count === 0) return 0 as const;
      return count === ctx.max ? (4 as const) : (2 as const);
    });
    const levels = computeLevels([0, 3, 10, 5], fn);
    expect(levels).toEqual([0, 2, 4, 2]);
    expect(fn).toHaveBeenCalledWith(10, { max: 10, nonZero: [3, 10, 5] });
  });

  it("clamps out-of-range levels returned by a custom callback", () => {
    const levels = computeLevels([0, 1, 2], (c) => (c === 0 ? -2 : 9) as unknown as 0);
    expect(levels).toEqual([0, 4, 4]);
  });
});

describe("computeStats & streakGraceToday", () => {
  it("keeps the streak from yesterday when today has 0 contributions (default grace)", () => {
    const days = [
      sday("2026-03-06", 2),
      sday("2026-03-07", 4),
      sday("2026-03-08", 1),
      sday("2026-03-09", 0),
    ];
    const stats = computeStats(days);
    expect(stats.current).toBe(3);
    expect(stats.best).toBe(3);
    expect(stats.active).toBe(3);
    expect(stats.total).toBe(7);
  });

  it("drops currentStreak to 0 when today is 0 and streakGraceToday is false", () => {
    const days = [
      sday("2026-03-06", 2),
      sday("2026-03-07", 4),
      sday("2026-03-08", 1),
      sday("2026-03-09", 0),
    ];
    const stats = computeStats(days, { streakGraceToday: false });
    expect(stats.current).toBe(0);
    expect(stats.best).toBe(3);
  });

  it("counts today when today has contributions regardless of streakGraceToday", () => {
    const days = [sday("2026-03-07", 0), sday("2026-03-08", 2), sday("2026-03-09", 3)];
    expect(computeStats(days, { streakGraceToday: true }).current).toBe(2);
    expect(computeStats(days, { streakGraceToday: false }).current).toBe(2);
  });

  it("breaks the streak when both today and yesterday have 0 contributions", () => {
    const days = [sday("2026-03-07", 5), sday("2026-03-08", 0), sday("2026-03-09", 0)];
    expect(computeStats(days, { streakGraceToday: true }).current).toBe(0);
  });

  it("handles empty and single-day inputs cleanly", () => {
    expect(computeStats([])).toEqual({ total: 0, active: 0, best: 0, current: 0 });
    expect(computeStats([sday("2026-03-09", 0)]).current).toBe(0);
    expect(computeStats([sday("2026-03-09", 1)]).current).toBe(1);
  });

  it("preserves streak counts across DST transitions", () => {
    const springDays = padDaysToRange(
      [sday("2026-03-07", 2), sday("2026-03-08", 3), sday("2026-03-09", 0)],
      parseLocalDate("2026-03-07"),
      parseLocalDate("2026-03-09"),
    );
    expect(springDays.map((d) => d.dateKey)).toEqual(["2026-03-07", "2026-03-08", "2026-03-09"]);
    expect(computeStats(springDays).current).toBe(2);
    expect(computeStats(springDays, { streakGraceToday: false }).current).toBe(0);

    const fallDays = padDaysToRange(
      [sday("2026-10-31", 1), sday("2026-11-01", 4), sday("2026-11-02", 0)],
      parseLocalDate("2026-10-31"),
      parseLocalDate("2026-11-02"),
    );
    expect(fallDays.map((d) => d.dateKey)).toEqual(["2026-10-31", "2026-11-01", "2026-11-02"]);
    expect(computeStats(fallDays).current).toBe(2);
  });
});

describe("formatTotalLabel", () => {
  it("formats default English contribution counts", () => {
    expect(formatTotalLabel(0)).toBe("No contributions");
    expect(formatTotalLabel(1)).toBe("1 contribution");
    expect(formatTotalLabel(12)).toBe("12 contributions");
  });

  it("uses custom labels.contributions when provided", () => {
    const labels = { contributions: (n: number) => `${n} aportes` };
    expect(formatTotalLabel(5, labels)).toBe("5 aportes");
  });
});
