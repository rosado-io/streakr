import { createStreakr } from "../index";
import type { StreakrDay, StreakrInstance, StreakrOptions, StreakrThemeMode } from "../types";

export interface StreakrElementState {
  readonly year: number | null;
  readonly range: "year" | "rolling";
  readonly activeSources: readonly string[];
  readonly selectedDate: string | null;
  readonly mode: "heatmap" | "ring";
}

export type StreakrElementOptions = Omit<StreakrOptions, "target" | "days" | "years"> & {
  readonly days?: readonly StreakrDay[];
  readonly years?: readonly number[];
  readonly range?: "year" | "rolling";
  readonly locale?: string;
  readonly weekStart?: 0 | 1;
};

export interface StreakrElement extends HTMLElement {
  options: StreakrElementOptions | null;
  days: readonly StreakrDay[] | null;
  readonly instance: StreakrInstance | null;
  selectDay(date: string | null): void;
  clearSelection(): void;
  getState(): StreakrElementState | null;
}

type V2Controls = {
  selectDay?: (date: string | null) => void;
  clearSelection?: () => void;
  getState?: () => StreakrElementState;
};

const OBSERVED_ATTRIBUTES = [
  "theme",
  "accent",
  "year",
  "range",
  "locale",
  "week-start",
  "show-day-detail",
] as const;

const asV2Controls = (instance: StreakrInstance | null): V2Controls | null => instance;

const parseYearAttr = (value: string | null): number | undefined => {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
};

const parseWeekStartAttr = (value: string | null): 0 | 1 | undefined => {
  if (value === "0") return 0;
  if (value === "1") return 1;
  return undefined;
};

const parseThemeAttr = (value: string | null): StreakrThemeMode | undefined => {
  if (value === "dark" || value === "light" || value === "system") return value;
  return undefined;
};

const parseRangeAttr = (value: string | null): "year" | "rolling" | undefined => {
  if (value === "year" || value === "rolling") return value;
  return undefined;
};

const parseBoolAttr = (el: HTMLElement, name: string): boolean | undefined => {
  if (!el.hasAttribute(name)) return undefined;
  const value = el.getAttribute(name);
  if (value === "false") return false;
  return true;
};

const deriveYears = (
  days: readonly StreakrDay[],
  explicitYear: number | undefined,
): readonly number[] => {
  const yearSet = new Set<number>();
  for (const day of days) {
    const parsed = Number.parseInt(day.date.slice(0, 4), 10);
    if (Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 9999) {
      yearSet.add(parsed);
    }
  }
  if (explicitYear !== undefined) {
    yearSet.add(explicitYear);
  }
  if (yearSet.size === 0) {
    yearSet.add(new Date().getFullYear());
  }
  return Array.from(yearSet).sort((left, right) => left - right);
};

const createElementClass = (): CustomElementConstructor => {
  return class StreakrCalendarElement extends HTMLElement implements StreakrElement {
    static readonly observedAttributes = OBSERVED_ATTRIBUTES;

    #instance: StreakrInstance | null = null;
    #options: StreakrElementOptions | null = null;
    #days: readonly StreakrDay[] | null = null;

    get options(): StreakrElementOptions | null {
      return this.#options;
    }

    set options(value: StreakrElementOptions | null) {
      this.#options = value;
      if (this.isConnected) {
        this.#mountOrUpdate();
      }
    }

    get days(): readonly StreakrDay[] | null {
      return this.#days;
    }

    set days(value: readonly StreakrDay[] | null) {
      this.#days = value;
      if (this.isConnected) {
        this.#mountOrUpdate();
      }
    }

    get instance(): StreakrInstance | null {
      return this.#instance;
    }

    connectedCallback(): void {
      this.#upgradeProperty("options");
      this.#upgradeProperty("days");
      this.#mountOrUpdate();
    }

    disconnectedCallback(): void {
      this.#instance?.destroy();
      this.#instance = null;
    }

    attributeChangedCallback(
      _name: string,
      oldValue: string | null,
      newValue: string | null,
    ): void {
      if (oldValue === newValue || !this.#instance) return;
      this.#mountOrUpdate();
    }

    selectDay(date: string | null): void {
      asV2Controls(this.#instance)?.selectDay?.(date);
    }

    clearSelection(): void {
      asV2Controls(this.#instance)?.clearSelection?.();
    }

    getState(): StreakrElementState | null {
      return asV2Controls(this.#instance)?.getState?.() ?? null;
    }

    #upgradeProperty(prop: "options" | "days"): void {
      if (Object.prototype.hasOwnProperty.call(this, prop)) {
        const value = this[prop];
        Reflect.deleteProperty(this, prop);
        if (prop === "options") {
          this.options = value as StreakrElementOptions | null;
        } else {
          this.days = value as readonly StreakrDay[] | null;
        }
      }
    }

    #buildOptions(): StreakrOptions {
      const base = this.#options ?? {};
      const days = this.#days ?? base.days ?? [];
      const attrTheme = parseThemeAttr(this.getAttribute("theme"));
      const attrAccent = this.getAttribute("accent") ?? undefined;
      const attrYear = parseYearAttr(this.getAttribute("year"));
      const attrRange = parseRangeAttr(this.getAttribute("range"));
      const attrLocale = this.getAttribute("locale") ?? undefined;
      const attrWeekStart = parseWeekStartAttr(this.getAttribute("week-start"));
      const attrShowDayDetail = parseBoolAttr(this, "show-day-detail");

      const year = attrYear ?? base.year;
      const years = base.years ?? deriveYears(days, year);

      const merged: Record<string, unknown> = {
        ...base,
        target: this,
        days,
        years,
      };
      if (year !== undefined) merged.year = year;
      if (attrTheme !== undefined) merged.theme = attrTheme;
      if (attrAccent !== undefined && attrAccent.trim() !== "") merged.accent = attrAccent;
      if (attrRange !== undefined) merged.range = attrRange;
      if (attrLocale !== undefined && attrLocale.trim() !== "") merged.locale = attrLocale;
      if (attrWeekStart !== undefined) merged.weekStart = attrWeekStart;
      if (attrShowDayDetail !== undefined) merged.showDayDetail = attrShowDayDetail;

      return merged as unknown as StreakrOptions;
    }

    #mountOrUpdate(): void {
      const resolved = this.#buildOptions();
      if (!this.#instance) {
        this.#instance = createStreakr(resolved);
        return;
      }
      const { target: _target, ...patch } = resolved;
      this.#instance.update(patch);
    }
  };
};

export function defineStreakrElement(tagName = "streakr-calendar"): CustomElementConstructor {
  const existing = customElements.get(tagName);
  if (existing) {
    return existing;
  }
  const ElementClass = createElementClass();
  customElements.define(tagName, ElementClass);
  return ElementClass;
}
