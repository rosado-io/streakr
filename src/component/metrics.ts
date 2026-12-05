import { computeLevels } from "../core/leveling";
import type { StreakrLabels, StreakrLevels } from "../types";
import { DEFAULT_LABELS } from "../types/labels";
import type { LeveledDay, RenderableDay } from "./types";

export interface StreakrStats {
  total: number;
  active: number;
  best: number;
  current: number;
}

export const levelize = (
  days: RenderableDay[],
  strategy: StreakrLevels = "quantile",
): LeveledDay[] => {
  const levels = computeLevels(
    days.map((day) => day.total),
    strategy,
  );
  return days.map((day, i) => ({ ...day, level: levels[i] ?? 0 }));
};

const nextStreakState = (
  acc: { count: number; halted: boolean },
  total: number,
): { count: number; halted: boolean } => {
  if (acc.halted) return acc;
  if (total > 0) return { count: acc.count + 1, halted: false };
  return { count: acc.count, halted: true };
};

export const computeStats = (
  days: RenderableDay[],
  options: { readonly streakGraceToday?: boolean } = {},
): StreakrStats => {
  const streakGraceToday = options.streakGraceToday ?? true;
  const total = days.reduce((sum, d) => sum + d.total, 0);
  const active = days.reduce((count, d) => count + (d.total > 0 ? 1 : 0), 0);
  const best = days.reduce(
    (acc, d) => {
      const curRun = d.total > 0 ? acc.curRun + 1 : 0;
      return {
        best: Math.max(acc.best, curRun),
        curRun,
      };
    },
    { best: 0, curRun: 0 },
  ).best;

  const lastDay = days.at(-1);
  const streakDays =
    streakGraceToday && lastDay !== undefined && lastDay.total === 0 ? days.slice(0, -1) : days;
  const current = streakDays.reduceRight((acc, d) => nextStreakState(acc, d.total), {
    count: 0,
    halted: false,
  }).count;

  return { total, active, best, current };
};

export const formatTotalLabel = (
  total: number,
  labels?: Pick<StreakrLabels, "contributions">,
): string => (labels?.contributions ?? DEFAULT_LABELS.contributions)(total);
