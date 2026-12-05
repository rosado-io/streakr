import type {
  StreakrInstance,
  StreakrOptions,
  StreakrSourceState,
  StreakrState,
  StreakrUpdate,
} from "../types";
import { dayToHandRotation, localDateKey } from "./calendar";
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
import { createDayDetail, type DayDetail } from "./render/day-detail";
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
  let dayDetail: DayDetail | null = null;

  let currentCard: HTMLElement | null = null;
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
      state.mode = root.querySelector(".sk-ring") !== null ? "ring" : "heatmap";
      markSelectedDay(root, state.selectedDate, localDateKey(state.selectedDay));
      restoreFocus();
    });
  });

  const theme = createThemeController(cfg, root, (nextTheme) => tooltip.syncTheme(nextTheme));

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
    dayDetail?.update();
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
    updateRingCenter(centerEl, found, cfg.locale, cfg.labels);
    handGroup.setAttribute(
      "transform",
      `rotate(${(dayToHandRotation(found.date, days.length, days[0]?.date) * 180) / Math.PI}, ${RING_CX}, ${RING_CY})`,
    );
  };

  const selectDayProgrammatic = (date: string | null): void => {
    const validated = validateSelectedDate(date);
    state.selectedDate = validated;
    if (validated !== null) {
      state.selectedDay = parseDateKey(validated, "selectedDate");
    }
    markSelectedDay(root, validated, localDateKey(state.selectedDay));
    syncRingSelection(validated);
    dayDetail?.update();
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
    state.selectedDate = day.dateKey;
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
    markSelectedDay(root, state.selectedDate, localDateKey(state.selectedDay));
    if (bodyEl.__skObserveTarget) {
      observedWrap = bodyEl.__skObserveTarget;
      lastDrawWidth = observedWrap.getBoundingClientRect().width;
      resizeObs.observe(observedWrap);
    }
  };

  const mountYearModal = (card: HTMLElement): void => {
    card.querySelector(".sk-modal-overlay")?.remove();
    renderYearModal(card, {
      years: cfg.years,
      currentYear: state.year,
      labels: cfg.labels,
      onSelect: (y) => setYear(y),
      onClose: () => closeYearModal(),
    });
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
    if (cfg.range === "year") {
      if (state.year !== null && state.selectedDay.getFullYear() !== state.year) {
        state.selectedDay =
          state.year === cfg.today.getFullYear() ? cfg.today : new Date(state.year, 0, 1);
      }
      if (state.year === cfg.today.getFullYear() && state.selectedDay > cfg.today) {
        state.selectedDay = cfg.today;
      }
    } else if (state.selectedDay > cfg.today) {
      state.selectedDay = cfg.today;
    }
    const flags = computeRenderFlags(ctx);
    const isRevealing = wasLoading && cfg.status === "ready";
    wasLoading = flags.isLoading;

    const activeTheme = theme.getActiveTheme();
    root.replaceChildren();
    root.dataset.theme = activeTheme;
    applyAccentVars(root, cfg.accent, cfg.tintHeatmap);
    tooltip.mount(root, activeTheme);

    const card = h("div", {
      class: "sk-card",
      "aria-busy": flags.isLoading ? "true" : "false",
    }) as HTMLElement;
    currentCard = card;
    root.appendChild(card);
    if (cfg.showHeader) {
      card.appendChild(renderHeader(ctx, flags, headerActions, tooltip));
    }
    appendBody(card, flags, isRevealing);

    if (cfg.showDayDetail) {
      dayDetail ??= createDayDetail(ctx, { onClear: () => clearSelection() });
      const hideDetail = flags.isLoading || flags.isError;
      dayDetail.el.hidden = hideDetail;
      if (!hideDetail) {
        dayDetail.update(flags.leveled);
      }
      card.appendChild(dayDetail.el);
    } else if (dayDetail) {
      dayDetail.el.remove();
      dayDetail = null;
    }

    if (wasOpen) {
      mountYearModal(card);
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
    const prev = { ...state.sources };
    state.sources = enabledSourceState(cfg.sources);
    const snapshot = { ...state.sources };
    cfg.sources.forEach((source) => {
      if (!prev[source.key]) {
        cfg.onSourceToggle?.(source.key, true, { ...snapshot });
      }
    });
    render();
  };

  const openYearModal = (): void => {
    if (state.yearModalOpen) return;
    state.yearModalOpen = true;
    if (!currentCard) return;
    mountYearModal(currentCard);
    currentCard.querySelector<HTMLButtonElement>(".sk-modal-year")?.focus();
  };

  const closeYearModal = (): void => {
    if (!state.yearModalOpen) return;
    state.yearModalOpen = false;
    currentCard?.querySelector(".sk-modal-overlay")?.remove();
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
      applyUpdate(cfg, state, patch, {
        onThemeChange: () => theme.setup(),
        onTooltipContainerChange: () => tooltip.mount(root, theme.getActiveTheme()),
      });
      const lightweightOnly = Object.keys(patch).every((key) =>
        [
          "theme",
          "accent",
          "tintHeatmap",
          "onYearChange",
          "onSourceToggle",
          "onDaySelect",
          "selectedDate",
          "tooltipContainer",
        ].includes(key),
      );
      if (lightweightOnly) {
        const activeTheme = theme.getActiveTheme();
        root.dataset.theme = activeTheme;
        applyAccentVars(root, cfg.accent, cfg.tintHeatmap);
        tooltip.syncTheme(activeTheme);
        if (patch.selectedDate !== undefined) {
          markSelectedDay(root, state.selectedDate, localDateKey(state.selectedDay));
          syncRingSelection(state.selectedDate);
          dayDetail?.update();
        }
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
      tooltip.destroy();
      dayDetail?.el.remove();
      dayDetail = null;
      root.remove();
    },
  };
}
