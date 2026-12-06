import type { StreakrUpdate } from "../types";
import { resolveLabels } from "../types/labels";
import {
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
import type { InternalState, ResolvedConfig } from "./config";

const resolvePatchValue = <TInput, TOutput>(
  value: TInput | undefined,
  current: TOutput,
  validate: (value: TInput) => TOutput,
): TOutput => (value === undefined ? current : validate(value));

const retainedYear = (year: number | null, years: readonly number[]): number | undefined =>
  year !== null && years.includes(year) ? year : undefined;

export const applyUpdate = (
  cfg: ResolvedConfig,
  state: InternalState,
  patch: StreakrUpdate,
  hooks: { onThemeChange: () => void; onTooltipContainerChange?: () => void },
): void => {
  const nextSources = resolvePatchValue(patch.sources, cfg.sources, normalizeSources);
  const nextInputDays = resolvePatchValue(patch.days, cfg.inputDays, (days) => [...days]);
  const nextYears = resolvePatchValue(patch.years, cfg.years, normalizeYears);
  const requestedYear = patch.year ?? retainedYear(state.year, nextYears);
  const nextYear = validateSelectedYear(requestedYear, nextYears);
  const nextAccent = resolvePatchValue(patch.accent, cfg.accent, validateAccent);
  const nextStatus = resolvePatchValue(patch.status, cfg.status, validateStatus);
  const nextToday = resolvePatchValue(patch.today, cfg.today, (today) =>
    parseDateKey(today, "today"),
  );
  const nextTheme = resolvePatchValue(patch.theme, cfg.theme, validateTheme);
  const nextTintHeatmap = resolvePatchValue(patch.tintHeatmap, cfg.tintHeatmap, (tintHeatmap) =>
    validateBoolean(tintHeatmap, "tintHeatmap"),
  );
  const nextShowSources = resolvePatchValue(patch.showSources, cfg.showSources, (showSources) =>
    validateBoolean(showSources, "showSources"),
  );
  const nextShowStats = resolvePatchValue(patch.showStats, cfg.showStats, (showStats) =>
    validateBoolean(showStats, "showStats"),
  );
  const nextShowDayDetail = resolvePatchValue(
    patch.showDayDetail,
    cfg.showDayDetail,
    (showDayDetail) => validateBoolean(showDayDetail, "showDayDetail"),
  );
  const nextTitle = resolvePatchValue(patch.title, cfg.title, validateTitle);
  const nextShowBrand = resolvePatchValue(patch.showBrand, cfg.showBrand, (showBrand) =>
    validateBoolean(showBrand, "showBrand"),
  );
  const nextShowHeader = resolvePatchValue(patch.showHeader, cfg.showHeader, (showHeader) =>
    validateBoolean(showHeader, "showHeader"),
  );
  const nextLocale = resolvePatchValue(patch.locale, cfg.locale, validateLocale);
  const nextLabels = patch.labels === undefined ? cfg.labels : resolveLabels(patch.labels);
  const nextRange = resolvePatchValue(patch.range, cfg.range, validateRange);
  const nextWeekStart = resolvePatchValue(patch.weekStart, cfg.weekStart, validateWeekStart);
  const nextLevels = resolvePatchValue(patch.levels, cfg.levels, validateLevels);
  const nextStreakGraceToday = resolvePatchValue(
    patch.streakGraceToday,
    cfg.streakGraceToday,
    (streakGraceToday) => validateBoolean(streakGraceToday, "streakGraceToday"),
  );
  const nextSelectedDate =
    patch.selectedDate === undefined ? cfg.selectedDate : validateSelectedDate(patch.selectedDate);
  const nextTooltipContainer =
    patch.tooltipContainer === undefined
      ? cfg.tooltipContainer
      : validateTooltipContainer(patch.tooltipContainer);
  const nextDays =
    patch.days !== undefined || patch.sources !== undefined
      ? normalizeDays(nextInputDays, nextSources)
      : cfg.days;

  cfg.sources = nextSources;
  cfg.inputDays = nextInputDays;
  cfg.days = nextDays;
  cfg.years = nextYears;
  cfg.year = nextYear;
  cfg.accent = nextAccent;
  cfg.status = nextStatus;
  cfg.today = nextToday;
  cfg.theme = nextTheme;
  cfg.tintHeatmap = nextTintHeatmap;
  cfg.showSources = nextShowSources;
  cfg.showStats = nextShowStats;
  cfg.showDayDetail = nextShowDayDetail;
  cfg.title = nextTitle;
  cfg.showBrand = nextShowBrand;
  cfg.showHeader = nextShowHeader;
  cfg.locale = nextLocale;
  cfg.labels = nextLabels;
  cfg.range = nextRange;
  cfg.weekStart = nextWeekStart;
  cfg.levels = nextLevels;
  cfg.streakGraceToday = nextStreakGraceToday;
  cfg.selectedDate = nextSelectedDate;
  cfg.tooltipContainer = nextTooltipContainer;
  state.year = nextYear;

  if (patch.selectedDate !== undefined) {
    state.selectedDate = nextSelectedDate ?? null;
    if (nextSelectedDate) {
      state.selectedDay = parseDateKey(nextSelectedDate, "selectedDate");
    }
  }
  if (patch.theme !== undefined) {
    hooks.onThemeChange();
  }
  if (patch.tooltipContainer !== undefined) {
    hooks.onTooltipContainerChange?.();
  }
  if (patch.errorMessage !== undefined) cfg.errorMessage = patch.errorMessage;
  if (patch.onDaySelect !== undefined) cfg.onDaySelect = patch.onDaySelect;
  if (patch.onYearChange !== undefined) cfg.onYearChange = patch.onYearChange;
  if (patch.onSourceToggle !== undefined) cfg.onSourceToggle = patch.onSourceToggle;
};
