/**
 * One calendar day in Streakr's presentation contract.
 *
 * `date` must use the local-calendar form `YYYY-MM-DD`. When `sources` is
 * present, its values must add up to `count`.
 */
export interface StreakrDay {
  readonly date: string;
  readonly count: number;
  readonly sources?: Readonly<Record<string, number>>;
}

export type StreakrTheme = "dark" | "light";

export type StreakrThemeMode = StreakrTheme | "system";

export type StreakrStatus = "loading" | "empty" | "ready" | "error";

export type StreakrRange = "year" | "rolling";

export type StreakrWeekStart = 0 | 1;

export type StreakrLevel = 0 | 1 | 2 | 3 | 4;

export interface StreakrLevelContext {
  readonly max: number;
  readonly nonZero: readonly number[];
}

export type StreakrLevelFn = (count: number, ctx: StreakrLevelContext) => StreakrLevel;

export type StreakrLevels =
  "quantile" | "linear" | readonly [number, number, number] | StreakrLevelFn;

export type StreakrMode = "heatmap" | "ring";

export interface StreakrState {
  year: number | null;
  range: StreakrRange;
  activeSources: string[];
  selectedDate: string | null;
  mode: StreakrMode;
}

export interface StreakrLabels {
  readonly yearToDate: string;
  readonly last12Months: string;
  readonly moreYears: string;
  readonly selectYear: string;
  readonly close: string;
  readonly less: string;
  readonly more: string;
  readonly totalContributions: string;
  readonly bestStreak: string;
  readonly currentStreak: string;
  readonly activeRate: string;
  readonly activeDays: string;
  /** Unit label appended to streak values (without leading space), e.g. `"days"`. */
  readonly daysUnit: string;
  readonly enableAll: string;
  readonly emptyTitle: (period: string) => string;
  readonly emptySubtitle: string;
  readonly noSources: string;
  readonly errorTitle: string;
  readonly errorFallback: string;
  readonly loadingActivity: string;
  readonly loadingHeatmap: string;
  readonly loadingRing: string;
  readonly reset: string;
  readonly contributions: (count: number) => string;
  readonly ringResetAria: (dateLabel: string) => string;
  readonly heatmapAria: (period: string) => string;
  readonly ringAria: (period: string) => string;
  readonly dayDetailTitle: string;
  readonly dayDetailIdleHeading: string;
  readonly dayDetailIdleHint: string;
  readonly dayDetailEmpty: string;
  readonly dayDetailClear: string;
  readonly dayDetailClearAria: string;
}

export type StreakrSourceState = Readonly<Record<string, boolean>>;

export interface StreakrSource {
  readonly key: string;
  readonly name: string;
  readonly color: string;
  readonly icon?: string | (() => SVGElement);
}

export interface StreakrOptions {
  readonly target: HTMLElement;
  readonly days: readonly StreakrDay[];
  readonly years: readonly number[];
  readonly year?: number;
  readonly today?: string;
  readonly status?: StreakrStatus;
  readonly errorMessage?: string;
  readonly theme?: StreakrThemeMode;
  readonly accent?: string;
  readonly tintHeatmap?: boolean;
  readonly showSources?: boolean;
  readonly showStats?: boolean;
  /** Whether to render the built-in day detail panel below the calendar. Defaults to `false`. */
  readonly showDayDetail?: boolean;
  /** Header title text. Defaults to `"streakr"`; pass `null` to omit title text. */
  readonly title?: string | null;
  /** Whether to render the brand logo mark in the header. Defaults to `true`. */
  readonly showBrand?: boolean;
  /** Whether to render the header section. Defaults to `true`. */
  readonly showHeader?: boolean;
  /** BCP 47 locale tag used with `Intl` for months, weekdays, numbers, and dates. Defaults to `"en-US"`. */
  readonly locale?: string;
  /** Overrides for user-visible strings and aria labels. */
  readonly labels?: Partial<StreakrLabels>;
  /** Calendar range mode: `"year"` (default) or `"rolling"` (last 53 weeks ending today). */
  readonly range?: StreakrRange;
  /** First day of the week: `0` for Sunday (default) or `1` for Monday. */
  readonly weekStart?: StreakrWeekStart;
  /** Strategy used to map contribution counts to intensity levels `0..4`. Defaults to `"quantile"`. */
  readonly levels?: StreakrLevels;
  /** Whether today having 0 contributions preserves the streak from yesterday. Defaults to `true`. */
  readonly streakGraceToday?: boolean;
  /** Controlled or initial selected date (`YYYY-MM-DD`), or `null` for no selection. */
  readonly selectedDate?: string | null;
  /** Fallback portal element for the tooltip when Popover API is unavailable or bypassed. */
  readonly tooltipContainer?: HTMLElement;
  readonly sources?: readonly StreakrSource[];
  /** User-selected day with counts from enabled sources. No event on update or mount. */
  readonly onDaySelect?: ((day: StreakrDay) => void) | null;
  readonly onYearChange?: (year: number) => void;
  readonly onSourceToggle?: (key: string, enabled: boolean, sources: StreakrSourceState) => void;
}

export type StreakrUpdate = Partial<Omit<StreakrOptions, "target">>;

export interface StreakrInstance {
  update(patch: StreakrUpdate): void;
  setYear(year: number): void;
  setSources(next: StreakrSourceState): void;
  selectDay(date: string | null): void;
  clearSelection(): void;
  getState(): StreakrState;
  destroy(): void;
}
