import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineStreakrElement, type StreakrElement } from "../element";
import { github } from "../presets";

describe("@rosado-io/streakr/element", () => {
  let originalGetBoundingClientRect: typeof HTMLElement.prototype.getBoundingClientRect;

  beforeEach(() => {
    originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return {
        width: 1024,
        height: 600,
        top: 0,
        left: 0,
        right: 1024,
        bottom: 600,
        x: 0,
        y: 0,
        toJSON: () => "",
      };
    };
  });

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("does not auto-register the custom element on import", () => {
    expect(customElements.get("streakr-calendar")).toBeUndefined();
  });

  it("registers streakr-calendar via defineStreakrElement and is idempotent", () => {
    const ctor1 = defineStreakrElement();
    const ctor2 = defineStreakrElement("streakr-calendar");
    expect(customElements.get("streakr-calendar")).toBe(ctor1);
    expect(ctor2).toBe(ctor1);
  });

  it("supports custom tag names and mounts/destroys cleanly", () => {
    defineStreakrElement("my-streakr");
    const el = document.createElement("my-streakr") as StreakrElement;
    el.setAttribute("theme", "light");
    el.setAttribute("accent", "#4f8cff");
    el.setAttribute("year", "2026");
    el.setAttribute("range", "year");
    el.setAttribute("locale", "en-US");
    el.setAttribute("week-start", "1");
    el.days = [{ date: "2026-03-15", count: 5, sources: { github: 5 } }];
    el.options = { sources: [github], today: "2026-07-01" };

    document.body.appendChild(el);

    expect(el.instance).not.toBeNull();
    expect(el.querySelector<HTMLElement>(".sk-root")?.dataset.theme).toBe("light");
    expect(el.textContent).toContain("5");
    expect(el.options?.today).toBe("2026-07-01");
    expect(el.days).toHaveLength(1);

    // Attribute updates
    el.setAttribute("theme", "dark");
    expect(el.querySelector<HTMLElement>(".sk-root")?.dataset.theme).toBe("dark");

    el.setAttribute("accent", "#39d353");
    expect(el.querySelector<HTMLElement>(".sk-root")).not.toBeNull();

    // Updating days & options while connected
    el.days = [{ date: "2026-03-15", count: 9, sources: { github: 9 } }];
    expect(el.textContent).toContain("9");

    el.options = { sources: [github], today: "2026-07-01", showStats: false };
    expect(el.querySelector(".sk-stats")).toBeNull();

    // Disconnecting destroys the instance and cleans up DOM
    el.remove();
    expect(el.instance).toBeNull();
    expect(el.querySelector(".sk-root")).toBeNull();
  });

  it("upgrades pre-existing properties set before custom element upgrade", () => {
    const tag = "streakr-pre-upgrade";
    const el = document.createElement(tag) as unknown as StreakrElement;
    el.days = [{ date: "2025-05-01", count: 4, sources: { github: 4 } }];
    el.options = { sources: [github], today: "2025-06-01" };
    document.body.appendChild(el);

    defineStreakrElement(tag);
    customElements.upgrade(el);

    expect(el.instance).not.toBeNull();
    expect(el.textContent).toContain("4");
  });

  it("handles invalid/empty attributes gracefully and mounts with default empty days", () => {
    defineStreakrElement("streakr-attrs");
    const el = document.createElement("streakr-attrs") as StreakrElement;
    el.setAttribute("theme", "invalid");
    el.setAttribute("year", "not-a-year");
    el.setAttribute("range", "invalid");
    el.setAttribute("week-start", "3");
    el.setAttribute("accent", "   ");
    el.setAttribute("locale", "   ");
    document.body.appendChild(el);

    expect(el.instance).not.toBeNull();
    el.setAttribute("week-start", "0");
    el.setAttribute("year", "");
    expect(el.instance).not.toBeNull();
  });

  it("proxies selectDay, clearSelection, and getState safely", () => {
    defineStreakrElement("streakr-proxy");
    const el = document.createElement("streakr-proxy") as StreakrElement;
    expect(el.getState()).toBeNull();
    expect(() => el.selectDay("2026-01-01")).not.toThrow();
    expect(() => el.clearSelection()).not.toThrow();

    document.body.appendChild(el);
    const selectDay = vi.fn();
    const clearSelection = vi.fn();
    const state = {
      year: 2026,
      range: "year" as const,
      activeSources: ["github"],
      selectedDate: "2026-01-01",
      mode: "heatmap" as const,
    };
    const getState = vi.fn(() => state);
    Object.assign(el.instance as object, { selectDay, clearSelection, getState });

    el.selectDay("2026-01-01");
    expect(selectDay).toHaveBeenCalledWith("2026-01-01");

    el.clearSelection();
    expect(clearSelection).toHaveBeenCalledTimes(1);

    expect(el.getState()).toEqual(state);
    expect(getState).toHaveBeenCalledTimes(1);
  });
});
