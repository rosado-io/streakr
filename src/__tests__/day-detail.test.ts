import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStreakr, DEFAULT_LABELS } from "../index";
import { defineStreakrElement, type StreakrElement } from "../element";
import type { StreakrDay, StreakrSource } from "../types";

const SOURCES: StreakrSource[] = [
  { key: "github", name: "GitHub", color: "#39d353" },
  { key: "gitlab", name: "GitLab", color: "#fc6d26" },
  { key: "claude", name: "Claude", color: "#d97757" },
];

const DAYS: StreakrDay[] = [
  {
    date: "2026-04-10",
    count: 10,
    sources: { github: 3, gitlab: 5, claude: 2 },
  },
  {
    date: "2026-04-11",
    count: 0,
    sources: { github: 0, gitlab: 0, claude: 0 },
  },
  {
    date: "2025-12-31",
    count: 4,
    sources: { github: 4, gitlab: 0, claude: 0 },
  },
];

describe("built-in day detail panel (showDayDetail)", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({
      width: 800,
      height: 360,
      top: 0,
      left: 0,
      bottom: 360,
      right: 800,
      x: 0,
      y: 0,
      toJSON: () => "",
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is absent by default when showDayDetail is not enabled", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2025, 2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
    });

    expect(target.querySelector(".sk-day-detail")).toBeNull();
    instance.destroy();
  });

  it("renders idle state when showDayDetail is true and no day is selected", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2025, 2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
    });

    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("role")).toBe("region");
    expect(panel?.getAttribute("aria-label")).toBe(DEFAULT_LABELS.dayDetailTitle);
    expect(panel?.textContent).toContain(DEFAULT_LABELS.dayDetailIdleHeading);
    expect(panel?.textContent).toContain(DEFAULT_LABELS.dayDetailIdleHint);
    expect(panel?.querySelector<HTMLButtonElement>(".sk-day-detail-clear")?.hidden).toBe(true);
    instance.destroy();
  });

  it("shows sorted breakdown with shares on cell click, recomputes on source toggle and enableAll", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2025, 2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
    });

    const cell = target.querySelector<SVGElement>('[data-date="2026-04-10"]');
    cell?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    expect(panel?.querySelector(".sk-day-detail-total")?.textContent).toBe("10 contributions");
    expect(panel?.querySelector<HTMLButtonElement>(".sk-day-detail-clear")?.hidden).toBe(false);

    const rows = Array.from(panel?.querySelectorAll(".sk-day-detail-row") ?? []);
    expect(rows).toHaveLength(3);
    // Sorted by count desc: GitLab (5, 50%), GitHub (3, 30%), Claude (2, 20%)
    expect(rows[0]?.textContent).toContain("GitLab");
    expect(rows[0]?.textContent).toContain("50%");
    expect(rows[1]?.textContent).toContain("GitHub");
    expect(rows[1]?.textContent).toContain("30%");
    expect(rows[2]?.textContent).toContain("Claude");
    expect(rows[2]?.textContent).toContain("20%");

    // Disable GitLab via source chip
    target.querySelector<HTMLButtonElement>('button[data-sk-focus="source-gitlab"]')?.click();

    expect(panel?.querySelector(".sk-day-detail-total")?.textContent).toBe("5 contributions");
    const filteredRows = Array.from(panel?.querySelectorAll(".sk-day-detail-row") ?? []);
    expect(filteredRows).toHaveLength(2);
    expect(filteredRows[0]?.textContent).toContain("GitHub");
    expect(filteredRows[0]?.textContent).toContain("60%");
    expect(filteredRows[1]?.textContent).toContain("Claude");
    expect(filteredRows[1]?.textContent).toContain("40%");

    // Disable remaining two sources -> triggers allOff -> Enable all button restores all 3
    target.querySelector<HTMLButtonElement>('button[data-sk-focus="source-github"]')?.click();
    target.querySelector<HTMLButtonElement>('button[data-sk-focus="source-claude"]')?.click();
    target.querySelector<HTMLButtonElement>(".sk-noprov button")?.click();
    expect(panel?.querySelector(".sk-day-detail-total")?.textContent).toBe("10 contributions");
    expect(panel?.querySelectorAll(".sk-day-detail-row")).toHaveLength(3);

    instance.destroy();
  });

  it("shows empty message when selected day has 0 contributions", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
    });

    instance.selectDay("2026-04-11");
    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    expect(panel?.querySelector(".sk-day-detail-total")?.textContent).toBe("No contributions");
    expect(panel?.querySelector(".sk-day-detail-list")).toBeNull();
    expect(panel?.textContent).toContain(DEFAULT_LABELS.dayDetailEmpty);
    instance.destroy();
  });

  it("clears selection via clear button and Escape without firing onDaySelect", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const onDaySelect = vi.fn();
    const instance = createStreakr({
      target,
      years: [2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
      onDaySelect,
    });

    const cell = target.querySelector<SVGElement>('[data-date="2026-04-10"]');
    cell?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onDaySelect).toHaveBeenCalledTimes(1);
    expect(cell?.getAttribute("aria-pressed")).toBe("true");

    // Clear via button
    target.querySelector<HTMLButtonElement>(".sk-day-detail-clear")?.click();
    expect(instance.getState().selectedDate).toBeNull();
    expect(cell?.getAttribute("aria-pressed")).toBe("false");
    expect(onDaySelect).toHaveBeenCalledTimes(1);
    expect(target.querySelector(".sk-day-detail")?.textContent).toContain(
      DEFAULT_LABELS.dayDetailIdleHeading,
    );

    // Select programmatically, then clear via Escape inside panel
    instance.selectDay("2026-04-10");
    expect(instance.getState().selectedDate).toBe("2026-04-10");
    expect(onDaySelect).toHaveBeenCalledTimes(1);

    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    panel?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(instance.getState().selectedDate).toBeNull();
    expect(onDaySelect).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  it("keeps the same panel element across year change, hides in loading/error, and removes on update({ showDayDetail: false })", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2025, 2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
      selectedDate: "2026-04-10",
    });

    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    expect(panel).not.toBeNull();

    // Switching year keeps the same DOM node and falls back to idle since 2026-04-10 is not in 2025
    instance.setYear(2025);
    expect(target.querySelector(".sk-day-detail")).toBe(panel);
    expect(panel?.textContent).toContain(DEFAULT_LABELS.dayDetailIdleHeading);

    // Loading and error states hide the panel
    instance.update({ status: "loading" });
    expect(panel?.hidden).toBe(true);
    instance.update({ status: "error" });
    expect(panel?.hidden).toBe(true);
    instance.update({ status: "ready" });
    expect(panel?.hidden).toBe(false);

    // Lightweight update({ selectedDate }) refreshes panel
    instance.update({ selectedDate: "2025-12-31" });
    expect(panel?.querySelector(".sk-day-detail-total")?.textContent).toBe("4 contributions");

    // Disabling showDayDetail removes it
    instance.update({ showDayDetail: false });
    expect(target.querySelector(".sk-day-detail")).toBeNull();
    instance.destroy();
  });

  it("supports custom labels, locale, and the Web Component show-day-detail attribute", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const instance = createStreakr({
      target,
      years: [2026],
      year: 2026,
      today: "2026-04-15",
      sources: SOURCES,
      days: DAYS,
      showDayDetail: true,
      locale: "es-MX",
      labels: {
        dayDetailTitle: "Explorador diario",
        dayDetailIdleHeading: "Elige un día",
        dayDetailClear: "Limpiar",
        dayDetailClearAria: "Limpiar día",
      },
    });

    const panel = target.querySelector<HTMLElement>(".sk-day-detail");
    expect(panel?.getAttribute("aria-label")).toBe("Explorador diario");
    expect(panel?.textContent).toContain("Elige un día");
    expect(panel?.querySelector(".sk-day-detail-clear")?.textContent).toBe("Limpiar");
    instance.destroy();

    const tag = "streakr-day-detail-test";
    defineStreakrElement(tag);
    const el = document.createElement(tag) as StreakrElement;
    el.setAttribute("show-day-detail", "");
    el.options = { years: [2026], year: 2026, today: "2026-04-15", sources: SOURCES };
    el.days = DAYS;
    document.body.appendChild(el);
    expect(el.querySelector(".sk-day-detail")).not.toBeNull();

    el.setAttribute("show-day-detail", "false");
    expect(el.querySelector(".sk-day-detail")).toBeNull();
    el.remove();
  });
});
