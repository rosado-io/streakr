import { fmtNumber } from "../calendar";
import type { ComponentCtx } from "../config";
import { h, trustedHtml } from "../dom";
import type { StreakrStats } from "../metrics";
import { isCurrentYear } from "../selectors";
import type { Tooltip } from "../tooltip";
import type { LeveledDay, RenderableDay } from "../types";
import { isMobileHeatmap, renderHeatmap, renderSkeletonHeatmap } from "./heatmap";
import type { RingRenderer } from "./ring";
import { formatActiveRate, loadingStatCard, statCard } from "./stats";

export type ReadyBody = HTMLElement & {
  __skDraw?: () => void;
  __skObserveTarget?: HTMLElement;
};

export interface BodyRenderer {
  renderLoadingBody: () => HTMLElement;
  renderReadyBody: (
    leveled: LeveledDay[],
    stats: StreakrStats,
    isRevealing: boolean,
  ) => HTMLElement;
  renderEmpty: (canEnableAll?: boolean) => HTMLElement;
  renderNoSources: () => HTMLElement;
  renderError: () => HTMLElement;
}

export interface BodyRendererDeps {
  tooltip: Tooltip;
  ring: RingRenderer;
  onSelectDay: (day: RenderableDay) => void;
  onEnableAll: () => void;
  setCurrentDraw: (draw: () => void) => void;
}

export const createBodyRenderer = (ctx: ComponentCtx, deps: BodyRendererDeps): BodyRenderer => {
  const { tooltip, ring, onEnableAll, setCurrentDraw } = deps;

  const isRolling = (): boolean => ctx.cfg.range === "rolling";
  const showCurrentStreak = (): boolean => isRolling() || isCurrentYear(ctx);

  const createReadyBodyShell = (): {
    body: ReadyBody;
    heatmapWrap: HTMLElement;
    heatmapInner: HTMLElement;
  } => {
    const body = h("div", { class: "sk-body" }) as ReadyBody;
    body.dataset.noStats = String(!ctx.cfg.showStats);

    const heatmapWrap = h("div", { class: "sk-heatmap-wrap" });
    const heatmapInner = h("div", { class: "sk-heatmap-stage" });
    heatmapWrap.appendChild(heatmapInner);
    heatmapWrap.appendChild(
      h("div", { class: "sk-legend" }, [
        h("span", { text: ctx.cfg.labels.less }),
        ...[0, 1, 2, 3, 4].map((i) =>
          h("span", { class: "sk-legend-sq", style: { background: `var(--sk-heat-${i})` } }),
        ),
        h("span", { text: ctx.cfg.labels.more }),
      ]),
    );
    body.appendChild(heatmapWrap);

    return { body, heatmapWrap, heatmapInner };
  };

  const renderLoadingBody = (): HTMLElement => {
    const { body, heatmapWrap, heatmapInner } = createReadyBodyShell();
    body.setAttribute("role", "status");
    body.setAttribute("aria-label", ctx.cfg.labels.loadingActivity);

    const draw = () => {
      const isMobile = isMobileHeatmap(heatmapWrap);
      if (isMobile) {
        const svgEl = ring.renderSkeletonRing();
        heatmapInner.replaceChildren(
          h("div", { class: "sk-ring" }, [
            h("div", { class: "sk-ring-svg-wrap" }, [svgEl, ring.renderSkeletonRingCenter()]),
          ]),
        );
      } else {
        const w = heatmapWrap.clientWidth - 32;
        const svgEl = renderSkeletonHeatmap(ctx, Math.max(200, w));
        heatmapInner.replaceChildren(h("div", { class: "sk-heatmap-svg-wrap" }, [svgEl]));
      }
    };
    body.__skDraw = draw;
    setCurrentDraw(draw);
    body.__skObserveTarget = heatmapWrap;

    if (ctx.cfg.showStats) {
      const daysSuffix = ` ${ctx.cfg.labels.daysUnit}`;
      const contextualStat = showCurrentStreak()
        ? loadingStatCard(ctx.cfg.labels.currentStreak, daysSuffix, 2)
        : loadingStatCard(ctx.cfg.labels.activeRate, "%", 2);
      body.appendChild(
        h("div", { class: "sk-stats" }, [
          loadingStatCard(ctx.cfg.labels.totalContributions, undefined, 3),
          loadingStatCard(ctx.cfg.labels.bestStreak, daysSuffix, 2),
          contextualStat,
          loadingStatCard(ctx.cfg.labels.activeDays, undefined, 2),
        ]),
      );
    }

    return body;
  };

  const renderEnableAllButton = (): HTMLElement =>
    h("button", {
      class: "sk-year-tab",
      onclick: () => onEnableAll(),
      text: ctx.cfg.labels.enableAll,
    });

  const renderEmpty = (canEnableAll = false): HTMLElement => {
    let period: string;
    if (isRolling()) {
      period = ctx.cfg.labels.last12Months;
    } else if (isCurrentYear(ctx)) {
      period = `the ${ctx.cfg.labels.yearToDate.toLowerCase()}`;
    } else {
      period = String(ctx.state.year ?? "");
    }
    return h("div", { class: "sk-empty", role: "status" }, [
      h("div", {
        class: "sk-empty-icon",
        html: trustedHtml(
          '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.5">' +
            '<rect x="3" y="5" width="16" height="14" rx="2"/><path d="M3 9 H19"/>' +
            '<path d="M8 3 V7 M14 3 V7" stroke-linecap="round"/></svg>',
        ),
      }),
      h("div", {
        class: "sk-empty-title",
        text: ctx.cfg.labels.emptyTitle(period),
      }),
      h("div", {
        class: "sk-empty-sub",
        text: ctx.cfg.labels.emptySubtitle,
      }),
      canEnableAll ? renderEnableAllButton() : null,
    ]);
  };

  const renderNoSources = (): HTMLElement =>
    h("div", { class: "sk-noprov" }, [
      h("span", { class: "sk-noprov-dot" }),
      h("div", {
        style: { flex: "1" },
        text: ctx.cfg.labels.noSources,
      }),
      renderEnableAllButton(),
    ]);

  const renderError = (): HTMLElement =>
    h("div", { class: "sk-empty sk-error", role: "alert" }, [
      h("div", {
        class: "sk-empty-title",
        text: ctx.cfg.labels.errorTitle,
      }),
      h("div", {
        class: "sk-empty-sub",
        text: ctx.cfg.errorMessage,
      }),
    ]);

  const renderReadyBody = (
    leveled: LeveledDay[],
    stats: StreakrStats,
    isRevealing: boolean,
  ): HTMLElement => {
    const { body, heatmapWrap, heatmapInner } = createReadyBodyShell();

    let pendingReveal = isRevealing;
    const draw = () => {
      try {
        const isMobile = isMobileHeatmap(heatmapWrap);
        if (isMobile) {
          ring.renderRing(heatmapInner, leveled);
        } else {
          const w = heatmapWrap.clientWidth - 32;
          let period: string;
          if (isRolling()) {
            period = ctx.cfg.labels.last12Months;
          } else if (isCurrentYear(ctx)) {
            period = `${ctx.state.year ?? "selected year"} ${ctx.cfg.labels.yearToDate.toLowerCase()}`;
          } else {
            period = String(ctx.state.year ?? "selected year");
          }
          const ariaLabel = ctx.cfg.labels.heatmapAria(period);
          renderHeatmap(
            heatmapInner,
            leveled,
            Math.max(200, w),
            ariaLabel,
            (cell, day) => {
              tooltip.bindCellEvents(cell, day);
              const future = !isRolling() && isCurrentYear(ctx) && day.date > ctx.cfg.today;
              cell.setAttribute("role", "button");
              cell.setAttribute(
                "aria-pressed",
                String(!future && day.date.getTime() === ctx.state.selectedDay.getTime()),
              );
              if (future) cell.setAttribute("aria-disabled", "true");
              cell.addEventListener("click", () => {
                if (!future) deps.onSelectDay(day);
              });
            },
            ctx.state.selectedDay,
            pendingReveal ? ctx.cfg.today : undefined,
            {
              weekStart: ctx.cfg.weekStart,
              locale: ctx.cfg.locale,
              labels: ctx.cfg.labels,
            },
          );
        }
        pendingReveal = false;
      } catch (err) {
        console.error("[streakr] draw failed:", err);
      }
    };
    body.__skDraw = draw;
    setCurrentDraw(draw);
    body.__skObserveTarget = heatmapWrap;

    if (ctx.cfg.showStats) {
      const daysSuffix = ` ${ctx.cfg.labels.daysUnit}`;
      const contextualStat = showCurrentStreak()
        ? statCard(
            ctx.cfg.labels.currentStreak,
            fmtNumber(stats.current, ctx.cfg.locale),
            daysSuffix,
          )
        : statCard(
            ctx.cfg.labels.activeRate,
            formatActiveRate(stats.active, ctx.state.year, ctx.cfg.locale),
            "%",
          );
      body.appendChild(
        h("div", { class: "sk-stats" }, [
          statCard(ctx.cfg.labels.totalContributions, fmtNumber(stats.total, ctx.cfg.locale)),
          statCard(ctx.cfg.labels.bestStreak, fmtNumber(stats.best, ctx.cfg.locale), daysSuffix),
          contextualStat,
          statCard(ctx.cfg.labels.activeDays, fmtNumber(stats.active, ctx.cfg.locale)),
        ]),
      );
    }
    return body;
  };

  return { renderLoadingBody, renderReadyBody, renderEmpty, renderNoSources, renderError };
};
