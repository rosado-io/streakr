import type { StreakrLabels } from "./index";

export const DEFAULT_LABELS: Readonly<StreakrLabels> = {
  yearToDate: "Year to date",
  last12Months: "Last 12 months",
  moreYears: "More years",
  selectYear: "Select year",
  close: "Close",
  less: "Less",
  more: "More",
  totalContributions: "Total Contributions",
  bestStreak: "Best Streak",
  currentStreak: "Current Streak",
  activeRate: "Active Rate",
  activeDays: "Active Days",
  daysUnit: "days",
  enableAll: "Enable all",
  emptyTitle: (period: string) => `No contributions in ${period}`,
  emptySubtitle: "Activity will appear here when data is available for the selected year.",
  noSources: "All sources are disabled — toggle one above to see activity.",
  errorTitle: "Unable to display activity",
  errorFallback: "Contribution data is unavailable.",
  loadingActivity: "Loading activity",
  loadingHeatmap: "Loading contribution heatmap",
  loadingRing: "Loading contribution ring",
  reset: "RESET",
  contributions: (count: number) => {
    if (count === 0) return "No contributions";
    if (count === 1) return "1 contribution";
    return `${count} contributions`;
  },
  ringResetAria: (dateLabel: string) => `Selected ${dateLabel}. Tap to reset to today.`,
  heatmapAria: (period: string) => `Contribution heatmap for ${period}`,
  ringAria: (period: string) => `Contribution ring for ${period}`,
  dayDetailTitle: "Day explorer",
  dayDetailIdleHeading: "Select a day to inspect activity",
  dayDetailIdleHint: "Click any cell, use arrow keys, or drag the ring and release.",
  dayDetailEmpty: "No activity for this day with the current filters.",
  dayDetailClear: "Clear",
  dayDetailClearAria: "Clear selected day",
};

export const resolveLabels = (overrides?: Partial<StreakrLabels>): StreakrLabels => {
  if (!overrides) return { ...DEFAULT_LABELS };
  const merged = { ...DEFAULT_LABELS } as Record<keyof StreakrLabels, unknown>;
  for (const key of Object.keys(overrides) as (keyof StreakrLabels)[]) {
    const value = overrides[key];
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged as unknown as StreakrLabels;
};
