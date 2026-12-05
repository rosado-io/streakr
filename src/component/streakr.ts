import type {
  StreakrInstance,
  StreakrOptions,
  StreakrSourceState,
  StreakrState,
  StreakrUpdate,
} from "../types";
import { dayToHandRotation } from "./calendar";
import {
  parseDateKey,
  validateSelectedDate,
  validateSelectedYear,
  validateSourceState,
} from "./contract";
import type { ComponentCtx } from "./config";
import { createInitialState, resolveConfig } from "./config";
import { h } from "./dom";
import { renderHeader, type HeaderActions } from "./header";
import { enabledSourceState, syncSourceState } from "./sources";
import { createBodyRenderer, type ReadyBody } from "./render/body";
import { createRingRenderer, RING_CX, RING_CY, updateRingCenter } from "./render/ring";
import { computeRenderFlags, type RenderFlags } from "./selectors";
import { applyAccentVars, createThemeController } from "./theme";
import { createTooltip } from "./tooltip";
import { applyUpdate } from "./update";
import { renderYearModal } from "./year-modal";
import { markSelectedDay, notifyDaySelection } from "./selection";
import type { RenderableDay } from "./types";
import { captureFocus } from "./focus";

export function createStreakr(options: StreakrOptions): StreakrInstance {
  const cfg = resolveConfig(options);
  const state = createInitialState(cfg);
  const ctx: ComponentCtx = { cfg, state };

  const syncSources = (): void => {
    state.sources = syncSourceState(cfg.sources, state.sources);
  };

  const root = h("div", { class: "sk-root" }) as HTMLElement;
  cfg.target.appendChild(root);

  const tooltip = createTooltip(ctx);
  root.appendChild(tooltip.el);

  let currentDraw: (() => void) | null = null;
  let observedWrap: HTMLElement | null = null;
  let lastDrawWidth = 0;
  let wasLoading = false;
  let resizeFrame: number | null = null;
  const resizeObs = new ResizeObserver(() => {
    if (!observedWrap || resizeFrame !== null) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;
      if (!observedWrap) return;
      const width = observedWrap.getBoundingClientRect().width;
      if (Math.abs(width - lastDrawWidth) < 1) return;
      lastDrawWidth = width;
      const restoreFocus = captureFocus(root);
      currentDraw?.();
      restoreFocus();
    });
  });

  const theme = createThemeController(cfg, root);

  const ring = createRingRenderer(ctx, () => resetSelectedDay());
  const body = createBodyRenderer(ctx, {
    tooltip,
    ring,
    onSelectDay: (day) => selectDay(day),
    onEnableAll: () => enableAllSources(),
    setCurrentDraw: (draw) => {
      currentDraw = draw;
    },
  });

  const headerActions: HeaderActions = {
    setYear: (y) => setYear(y),
    openYearModal: () => openYearModal(),
    toggleSource: (key) => toggleSource(key),
  };

  const selectDay = (day: RenderableDay): void => {
    state.selectedDay = day.date;
    state.selectedDate = day.dateKey;
    markSelectedDay(root, day.dateKey);
    notifyDaySelection(ctx, day);
  };

  const syncRingSelection = (date: string | null): void => {
    if (!date) return;
    const svgEl = root.querySelector<SVGElement>(".sk-ring-svg");
    const handGroup = svgEl?.querySelector<SVGGElement>(".sk-ring-hand");
    const centerEl = root.querySelector<HTMLElement>(".sk-ring-center");
    if (!svgEl || !handGroup || !centerEl) return;
    const days = computeRenderFlags(ctx).leveled;
    const found = days.find((d) => d.dateKey === date);
    if (!found) return;
    updateRingCenter(centerEl, found);
    handGroup.setAttribute(
      "transform",
      `rotate(${(dayToHandRotation(found.date, days.length) * 180) / Math.PI}, ${RING_CX}, ${RING_CY})`,
    );
  };

  const selectDayProgrammatic = (date: string | null): void => {
    const validated = validateSelectedDate(date);
    state.selectedDate = validated;
    if (validated !== null) {
      state.selectedDay = parseDateKey(validated, "selectedDate");
    }
    markSelectedDay(root, validated);
    syncRingSelection(validated);
  };

  const clearSelection = (): void => {
    selectDayProgrammatic(null);
  };

  const getState = (): StreakrState => ({
    year: state.year,
    range: cfg.range,
    activeSources: cfg.sources.filter((s) => state.sources[s.key]).map((s) => s.key),
    selectedDate: state.selectedDate,
    mode: state.mode,
  });

  const resetSelectedDay = (): void => {
    const days = computeRenderFlags(ctx).leveled;
    const day = days.find((day) => day.date.getTime() === cfg.today.getTime()) ?? days[0];
    if (!day) return;
    state.selectedDay = day.date;
    render();
    notifyDaySelection(ctx, day);
  };

  const appendBody = (card: Element, flags: RenderFlags, isRevealing: boolean): void => {
    const stateBody = [
      [flags.isError, body.renderError],
      [flags.isLoading, body.renderLoadingBody],
      [flags.allOff, body.renderNoSources],
      [flags.isEmpty, () => body.renderEmpty(flags.canEnableAll)],
    ].find(([matches]) => matches) as [boolean, () => HTMLElement] | undefined;

    const bodyEl = (
      stateBody ? stateBody[1]() : body.renderReadyBody(flags.leveled, flags.stats, isRevealing)
    ) as ReadyBody;
    card.appendChild(bodyEl);
    bodyEl.__skDraw?.();
    state.mode = root.querySelector(".sk-ring") !== null ? "ring" : "heatmap";
    markSelectedDay(root, state.selectedDate);
    if (bodyEl.__skObserveTarget) {
      observedWrap = bodyEl.__skObserveTarget;
      lastDrawWidth = observedWrap.getBoundingClientRect().width;
      resizeObs.observe(observedWrap);
    }
  };

  const render = (): void => {
    const restoreFocus = captureFocus(root);
    syncSources();
    tooltip.hide();
    resizeObs.disconnect();
    if (resizeFrame !== null) {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = null;
    }
    currentDraw = null;
    observedWrap = null;

    const wasOpen = state.yearModalOpen;
    if (state.year !== null && state.selectedDay.getFullYear() !== state.year) {
      state.selectedDay =
        state.year === cfg.today.getFullYear() ? cfg.today : new Date(state.year, 0, 1);
    }
    if (state.year === cfg.today.getFullYear() && state.selectedDay > cfg.today) {
      state.selectedDay = cfg.today;
    }
    const flags = computeRenderFlags(ctx);
    const isRevealing = wasLoading && cfg.status === "ready";
    wasLoading = flags.isLoading;

    root.replaceChildren(tooltip.el);
    root.dataset.theme = theme.getActiveTheme();
    applyAccentVars(root, cfg.accent, cfg.tintHeatmap);

    const card = h("div", {
      class: "sk-card",
      "aria-busy": flags.isLoading ? "true" : "false",
    });
    root.appendChild(card);
    card.appendChild(renderHeader(ctx, flags, headerActions, tooltip));
    appendBody(card, flags, isRevealing);

    if (wasOpen) {
      renderYearModal(card, {
        years: cfg.years,
        currentYear: state.year,
        onSelect: (y) => setYear(y),
        onClose: () => closeYearModal(),
      });
    }
    restoreFocus();
  };

  const setYear = (y: number): void => {
    const nextYear = validateSelectedYear(y, cfg.years);
    if (nextYear === state.year) return;
    state.year = nextYear;
    cfg.year = state.year;
    cfg.onYearChange?.(y);
    render();
  };

  const toggleSource = (key: string): void => {
    state.sources[key] = !state.sources[key];
    cfg.onSourceToggle?.(key, state.sources[key], { ...state.sources });
    render();
  };

  const enableAllSources = (): void => {
    state.sources = enabledSourceState(cfg.sources);
    render();
  };

  const openYearModal = (): void => {
    state.yearModalOpen = true;
    render();
    root.querySelector<HTMLButtonElement>(".sk-modal-year")?.focus();
  };

  const closeYearModal = (): void => {
    state.yearModalOpen = false;
    render();
    root.querySelector<HTMLButtonElement>(".sk-year-more")?.focus();
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === "Escape" && state.yearModalOpen) {
      closeYearModal();
    }
  };

  document.addEventListener("keydown", onKey);
  theme.setup();
  render();

  return {
    update(patch: StreakrUpdate): void {
      applyUpdate(cfg, state, patch, { onThemeChange: () => theme.setup() });
      const visualOnly = Object.keys(patch).every((key) =>
        [
          "theme",
          "accent",
          "tintHeatmap",
          "onYearChange",
          "onSourceToggle",
          "onDaySelect",
        ].includes(key),
      );
      if (visualOnly) {
        root.dataset.theme = theme.getActiveTheme();
        applyAccentVars(root, cfg.accent, cfg.tintHeatmap);
      } else {
        render();
      }
    },
    setYear,
    setSources(next: StreakrSourceState): void {
      state.sources = { ...state.sources, ...validateSourceState(next, cfg.sources) };
      render();
    },
    selectDay: selectDayProgrammatic,
    clearSelection,
    getState,
    destroy(): void {
      resizeObs.disconnect();
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      theme.cleanup();
      document.removeEventListener("keydown", onKey);
      tooltip.el.remove();
      root.remove();
    },
  };
}
