import { fmtDateLong, fmtNumber } from "../calendar";
import type { ComponentCtx } from "../config";
import { h } from "../dom";
import { computeRenderFlags } from "../selectors";
import type { LeveledDay } from "../types";

export interface DayDetail {
  readonly el: HTMLElement;
  update(days?: readonly LeveledDay[]): void;
}

export interface DayDetailDeps {
  onClear: () => void;
}

interface SourceBreakdownRow {
  readonly name: string;
  readonly color: string;
  readonly count: number;
  readonly share: number;
}

const buildBreakdown = (ctx: ComponentCtx, day: LeveledDay): SourceBreakdownRow[] => {
  const daySources = day.sources ?? {};
  const indexed = ctx.cfg.sources
    .map((source, index) => ({
      source,
      index,
      count: ctx.state.sources[source.key] ? (daySources[source.key] ?? 0) : 0,
    }))
    .filter(({ count }) => count > 0);

  indexed.sort((left, right) => right.count - left.count || left.index - right.index);

  return indexed.map(({ source, count }) => ({
    name: source.name,
    color: source.color,
    count,
    share: day.total > 0 ? Math.round((count / day.total) * 100) : 0,
  }));
};

const renderBreakdownRow = (row: SourceBreakdownRow, locale: string): HTMLElement =>
  h("li", { class: "sk-day-detail-row" }, [
    h("div", { class: "sk-day-detail-row-top" }, [
      h("span", { class: "sk-day-detail-source" }, [
        h("span", {
          class: "sk-day-detail-dot",
          "aria-hidden": "true",
          style: { background: row.color },
        }),
        row.name,
      ]),
      h("span", { class: "sk-day-detail-values" }, [
        h("span", { class: "sk-day-detail-count", text: fmtNumber(row.count, locale) }),
        h("span", { class: "sk-day-detail-share", text: `${row.share}%` }),
      ]),
    ]),
    h("div", { class: "sk-day-detail-track", "aria-hidden": "true" }, [
      h("span", {
        class: "sk-day-detail-fill",
        style: { width: `${row.share}%`, background: row.color },
      }),
    ]),
  ]);

export const createDayDetail = (ctx: ComponentCtx, deps: DayDetailDeps): DayDetail => {
  const eyebrow = h("span", { class: "sk-day-detail-eyebrow" });
  const clearBtn = h("button", {
    type: "button",
    class: "sk-day-detail-clear",
    onClick: () => deps.onClear(),
  });
  const header = h("div", { class: "sk-day-detail-header" }, [eyebrow, clearBtn]);
  const body = h("div", { class: "sk-day-detail-body" });

  const el = h(
    "section",
    {
      class: "sk-day-detail",
      role: "region",
      "aria-live": "polite",
      onKeydown: (event) => {
        if ((event as KeyboardEvent).key === "Escape" && ctx.state.selectedDate !== null) {
          deps.onClear();
        }
      },
    },
    [header, body],
  );

  const update = (days?: readonly LeveledDay[]): void => {
    const { labels, locale } = ctx.cfg;
    el.setAttribute("aria-label", labels.dayDetailTitle);
    eyebrow.textContent = labels.dayDetailTitle;
    clearBtn.textContent = labels.dayDetailClear;
    clearBtn.setAttribute("aria-label", labels.dayDetailClearAria);

    const selectedDate = ctx.state.selectedDate;
    const pool = days ?? computeRenderFlags(ctx).leveled;
    const matched =
      selectedDate === null ? undefined : pool.find((day) => day.dateKey === selectedDate);

    if (!matched) {
      clearBtn.hidden = true;
      body.replaceChildren(
        h("p", { class: "sk-day-detail-heading", text: labels.dayDetailIdleHeading }),
        h("p", { class: "sk-day-detail-hint", text: labels.dayDetailIdleHint }),
      );
      return;
    }

    clearBtn.hidden = false;
    const nodes: Node[] = [
      h("div", { class: "sk-day-detail-summary" }, [
        h("p", {
          class: "sk-day-detail-heading",
          text: fmtDateLong(matched.date, locale),
        }),
        h("p", {
          class: "sk-day-detail-total",
          text: labels.contributions(matched.total),
        }),
      ]),
    ];

    const breakdown = buildBreakdown(ctx, matched);
    if (breakdown.length > 0) {
      nodes.push(
        h(
          "ul",
          { class: "sk-day-detail-list" },
          breakdown.map((row) => renderBreakdownRow(row, locale)),
        ),
      );
    }

    if (matched.total === 0) {
      nodes.push(h("p", { class: "sk-day-detail-hint", text: labels.dayDetailEmpty }));
    }

    body.replaceChildren(...nodes);
  };

  return { el, update };
};
