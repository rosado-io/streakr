import type { StreakrWeekStart } from "../types";
import type { RenderableDay } from "./types";

const DEFAULT_LOCALE = "en-US";
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const dtfCache = new Map<string, Intl.DateTimeFormat>();
const nfCache = new Map<string, Intl.NumberFormat>();

const getDtf = (
  tag: string,
  locale: string,
  opts: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat => {
  const key = `${tag}:${locale}`;
  let fmt = dtfCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, opts);
    dtfCache.set(key, fmt);
  }
  return fmt;
};

export const getMonthLabelsShort = (locale = DEFAULT_LOCALE): string[] => {
  const fmt = getDtf("m", locale, { month: "short" });
  return Array.from({ length: 12 }, (_, month) => fmt.format(new Date(2024, month, 1)));
};

export const getWeekdayLabels = (
  locale = DEFAULT_LOCALE,
  weekStart: StreakrWeekStart = 0,
): { row: number; label: string }[] => {
  const fmt = getDtf("w", locale, { weekday: "short" });
  // 2024-01-07 is a Sunday (day 0); Mon = 1, Wed = 3, Fri = 5.
  return ([1, 3, 5] as const).map((dow) => ({
    row: (dow - weekStart + 7) % 7,
    label: fmt.format(new Date(2024, 0, 7 + dow)),
  }));
};

const pad2 = (value: number): string => String(value).padStart(2, "0");

export const localDateKey = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const parseLocalDate = (key: string): Date => {
  const [year = 1970, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const padDaysToYear = (days: RenderableDay[], year: number): RenderableDay[] => {
  const byDate = new Map(days.map((day) => [day.dateKey, day]));
  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dayCount = isLeap(year) ? 366 : 365;

  return Array.from({ length: dayCount }, (_, i) => {
    const cur = new Date(year, 0, i + 1);
    const key = localDateKey(cur);
    return byDate.get(key) ?? { date: cur, dateKey: key, total: 0, sources: {} };
  });
};

const padGridColumns = <T>(cols: (T | null)[][]): (T | null)[][] =>
  cols.map((col) => [...col, ...new Array<T | null>(Math.max(0, 7 - col.length)).fill(null)]);

export const padDaysToRange = (days: RenderableDay[], start: Date, end: Date): RenderableDay[] => {
  const byDate = new Map(days.map((day) => [day.dateKey, day]));
  const out: RenderableDay[] = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  while (cur <= endDate) {
    const key = localDateKey(cur);
    out.push(byDate.get(key) ?? { date: new Date(cur), dateKey: key, total: 0, sources: {} });
    cur.setDate(cur.getDate() + 1);
  }

  return out;
};

export const yearToDateRange = (today: Date): { start: Date; end: Date } => ({
  start: new Date(today.getFullYear(), 0, 1),
  end: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
});

const weekdayOffset = (date: Date, weekStart: StreakrWeekStart): number =>
  (date.getDay() - weekStart + 7) % 7;

export const rollingRange = (
  today: Date,
  weekStart: StreakrWeekStart = 0,
): { start: Date; end: Date } => {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const offset = weekdayOffset(end, weekStart);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (52 * 7 + offset));
  return { start, end };
};

export const gridFromDays = <T extends RenderableDay>(
  days: T[],
  weekStart: StreakrWeekStart = 0,
): (T | null)[][] => {
  const first = days[0];
  if (!first) return [];
  return padGridColumns(
    days.reduce<(T | null)[][]>(
      (cols, day) => {
        const lastCol = cols.at(-1);
        return !lastCol || lastCol.length === 7
          ? [...cols, [day]]
          : [...cols.slice(0, -1), [...lastCol, day]];
      },
      [new Array<T | null>(weekdayOffset(first.date, weekStart)).fill(null)],
    ),
  );
};

export const monthHeaders = (
  cols: (RenderableDay | null)[][],
  locale = DEFAULT_LOCALE,
): { col: number; label: string }[] => {
  const monthLabels = getMonthLabelsShort(locale);
  return cols.reduce<{ headers: { col: number; label: string }[]; lastMonth: number }>(
    (state, col, index) => {
      const firstDay = col.find((day): day is RenderableDay => Boolean(day));
      const month = firstDay?.date.getMonth();
      const lastHeader = state.headers.at(-1);
      const hasRoom = !lastHeader || index - lastHeader.col >= 3;

      const nextHeaders =
        month !== undefined && month !== state.lastMonth && hasRoom
          ? [...state.headers, { col: index, label: monthLabels[month] ?? "" }]
          : state.headers;

      return {
        headers: nextHeaders,
        lastMonth: month ?? state.lastMonth,
      };
    },
    { headers: [], lastMonth: -1 },
  ).headers;
};

export const fmtDateLong = (date: Date, locale = DEFAULT_LOCALE): string =>
  getDtf("l", locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);

export const fmtDateShort = (date: Date, locale = DEFAULT_LOCALE): string =>
  getDtf("s", locale, { month: "short", day: "numeric" }).format(date);

export const fmtNumber = (value: number, locale = DEFAULT_LOCALE): string => {
  let fmt = nfCache.get(locale);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale);
    nfCache.set(locale, fmt);
  }
  return fmt.format(value);
};

export const dayAngle = (dayIndex: number, totalDays: number): number => {
  const anglePerDay = (2 * Math.PI) / totalDays;
  return -Math.PI / 2 + dayIndex * anglePerDay;
};

export const polarToCartesian = (
  cx: number,
  cy: number,
  r: number,
  angle: number,
): { x: number; y: number } => ({
  x: cx + r * Math.cos(angle),
  y: cy + r * Math.sin(angle),
});

const dayIndexToAngle = (day: Date, totalDays: number, startDate?: Date): number => {
  const origin = startDate
    ? new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
    : new Date(day.getFullYear(), 0, 1);
  const target = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const idx = Math.round((target.getTime() - origin.getTime()) / MS_PER_DAY);
  return dayAngle(Math.max(0, Math.min(totalDays - 1, idx)), totalDays);
};

export const dayToHandRotation = (day: Date, totalDays: number, startDate?: Date): number =>
  dayIndexToAngle(day, totalDays, startDate) + Math.PI / 2;
