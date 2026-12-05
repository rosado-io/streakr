import type {
  StreakrDay,
  StreakrLabels,
  StreakrLevels,
  StreakrMode,
  StreakrOptions,
  StreakrRange,
  StreakrSource,
  StreakrSourceState,
  StreakrStatus,
  StreakrThemeMode,
  StreakrWeekStart,
} from "../types";
import { resolveLabels } from "../types/labels";
import {
  currentDateKey,
  normalizeDays,
  normalizeSources,
  normalizeYears,
  parseDateKey,
  validateAccent,
  validateBoolean,
  validateLevels,
  validateLocale,
  validateRange,
  validateSelectedDate,
  validateSelectedYear,
  validateStatus,
  validateTheme,
  validateTitle,
  validateTooltipContainer,
  validateWeekStart,
} from "./contract";
import { DEFAULT_SOURCES, enabledSourceState } from "./sources";
import type { RenderableDay } from "./types";

export interface InternalState {
  year: number | null;
  sources: Record<string, boolean>;
  yearModalOpen: boolean;
  selectedDay: Date;
  selectedDate: string | null;
  mode: StreakrMode;
}

export interface ResolvedConfig {
  target: HTMLElement;
  theme: StreakrThemeMode;
  accent: string;
  tintHeatmap: boolean;
  showSources: boolean;
  showStats: boolean;
  showDayDetail: boolean;
  title: string | null;
  showBrand: boolean;
  showHeader: boolean;
  locale: string;
  labels: StreakrLabels;
  range: StreakrRange;
  weekStart: StreakrWeekStart;
  levels: StreakrLevels;
  streakGraceToday: boolean;
  selectedDate: string | null | undefined;
  tooltipContainer: HTMLElement | null;
  status: StreakrStatus;
  errorMessage: string;
  years: number[];
  year: number | null;
  today: Date;
  inputDays: StreakrDay[];
  days: RenderableDay[];
  sources: StreakrSource[];
  onDaySelect: ((day: StreakrDay) => void) | null;
  onYearChange: ((year: number) => void) | null;
  onSourceToggle: ((key: string, enabled: boolean, sources: StreakrSourceState) => void) | null;
}

export interface ComponentCtx {
  cfg: ResolvedConfig;
  state: InternalState;
}

export const sourceCount = (day: RenderableDay, key: string): number => day.sources?.[key] ?? 0;

const assertTarget = (target: HTMLElement | undefined): HTMLElement => {
  if (!target || typeof target.appendChild !== "function") {
    throw new Error("streakr: `target` is required");
  }
  return target;
};

const assertArray = (value: unknown, key: string): readonly unknown[] => {
  if (!Array.isArray(value)) {
    throw new TypeError(`streakr: \`${key}\` is required`);
  }
  return value;
};

export const resolveConfig = (options: StreakrOptions): ResolvedConfig => {
  const opts = options as Partial<StreakrOptions>;
  const sources = normalizeSources(opts.sources ?? DEFAULT_SOURCES);
  const inputDays = [...assertArray(opts.days, "days")] as StreakrDay[];
  const years = normalizeYears(assertArray(opts.years, "years") as number[]);
  const year = validateSelectedYear(opts.year, years);
  const todayKey = opts.today ?? currentDateKey();
  const labels = resolveLabels(opts.labels);
  const selectedDate =
    opts.selectedDate === undefined ? undefined : validateSelectedDate(opts.selectedDate);

  return {
    target: assertTarget(opts.target),
    theme: validateTheme(opts.theme ?? "dark"),
    accent: validateAccent(opts.accent ?? "#39d353"),
    tintHeatmap: validateBoolean(opts.tintHeatmap ?? true, "tintHeatmap"),
    showSources: validateBoolean(opts.showSources ?? true, "showSources"),
    showStats: validateBoolean(opts.showStats ?? true, "showStats"),
    showDayDetail: validateBoolean(opts.showDayDetail ?? false, "showDayDetail"),
    title: validateTitle(opts.title === undefined ? "streakr" : opts.title),
    showBrand: validateBoolean(opts.showBrand ?? true, "showBrand"),
    showHeader: validateBoolean(opts.showHeader ?? true, "showHeader"),
    locale: validateLocale(opts.locale ?? "en-US"),
    labels,
    range: validateRange(opts.range ?? "year"),
    weekStart: validateWeekStart(opts.weekStart ?? 0),
    levels: validateLevels(opts.levels ?? "quantile"),
    streakGraceToday: validateBoolean(opts.streakGraceToday ?? true, "streakGraceToday"),
    selectedDate,
    tooltipContainer: validateTooltipContainer(opts.tooltipContainer),
    status: validateStatus(opts.status ?? "ready"),
    errorMessage: opts.errorMessage ?? labels.errorFallback,
    years,
    year,
    today: parseDateKey(todayKey, "today"),
    inputDays,
    days: normalizeDays(inputDays, sources),
    sources,
    onDaySelect: opts.onDaySelect ?? null,
    onYearChange: opts.onYearChange ?? null,
    onSourceToggle: opts.onSourceToggle ?? null,
  };
};

export const createInitialState = (cfg: ResolvedConfig): InternalState => ({
  year: cfg.year,
  sources: enabledSourceState(cfg.sources),
  yearModalOpen: false,
  selectedDay: cfg.selectedDate ? parseDateKey(cfg.selectedDate, "selectedDate") : cfg.today,
  selectedDate: cfg.selectedDate ?? null,
  mode: "heatmap",
});
