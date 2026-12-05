import type { StreakrLevel, StreakrLevels } from "../types";

export type Level = StreakrLevel;

const LEVEL_PERCENTILES = [0.25, 0.55, 0.8] as const;

const clampLevel = (value: number): Level => {
  const n = Math.trunc(value);
  if (n <= 0) return 0;
  if (n >= 4) return 4;
  return n as Level;
};

const computeQuantileThresholds = (
  nonZeroSorted: readonly number[],
): readonly [number, number, number] => {
  if (nonZeroSorted.length === 0) return [0, 0, 0];
  const at = (q: number): number =>
    nonZeroSorted[Math.min(nonZeroSorted.length - 1, Math.floor(nonZeroSorted.length * q))] ?? 0;
  return [at(LEVEL_PERCENTILES[0]), at(LEVEL_PERCENTILES[1]), at(LEVEL_PERCENTILES[2])];
};

const computeLinearThresholds = (max: number): readonly [number, number, number] => {
  if (max <= 0) return [0, 0, 0];
  return [max * 0.25, max * 0.5, max * 0.75];
};

const countToLevel = (count: number, [t1, t2, t3]: readonly [number, number, number]): Level => {
  if (count <= 0) return 0;
  if (count <= t1) return 1;
  if (count <= t2) return 2;
  if (count <= t3) return 3;
  return 4;
};

const isThresholdTuple = (strategy: StreakrLevels): strategy is readonly [number, number, number] =>
  Array.isArray(strategy);

export const computeLevels = (
  counts: readonly number[],
  strategy: StreakrLevels = "quantile",
): Level[] => {
  if (typeof strategy === "function") {
    const nonZero = counts.filter((c) => c > 0);
    const max = nonZero.reduce((acc, c) => (c > acc ? c : acc), 0);
    const ctx = { max, nonZero };
    return counts.map((c) => clampLevel(strategy(c, ctx)));
  }

  if (isThresholdTuple(strategy)) {
    return counts.map((c) => countToLevel(c, strategy));
  }

  if (strategy === "linear") {
    const max = counts.reduce((acc, c) => (c > acc ? c : acc), 0);
    const thresholds = computeLinearThresholds(max);
    return counts.map((c) => countToLevel(c, thresholds));
  }

  const active = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const thresholds = computeQuantileThresholds(active);
  return counts.map((c) => countToLevel(c, thresholds));
};
