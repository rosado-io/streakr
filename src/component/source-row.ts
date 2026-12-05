import type { ComponentCtx } from "./config";
import { h } from "./dom";
import { sourceIconElement } from "./sources";
import type { Tooltip } from "./tooltip";

const renderSourceIcon = (source: ComponentCtx["cfg"]["sources"][number]): HTMLElement => {
  const iconEl = sourceIconElement(source);

  return h(
    "span",
    {
      class: "sk-source-icon",
      style: iconEl ? undefined : { background: source.color, borderRadius: "50%" },
    },
    iconEl,
  );
};

export const renderSourceRow = (
  ctx: ComponentCtx,
  tooltip: Tooltip,
  onToggle: (key: string) => void,
  totals: Readonly<Record<string, number>>,
  isLoading = false,
): HTMLElement => {
  const row = h("div", { class: "sk-sources", "aria-label": "Activity sources" });
  const visibleSources = isLoading
    ? ctx.cfg.sources
    : ctx.cfg.sources.filter((source) => (totals[source.key] ?? 0) > 0);
  visibleSources.forEach((source) => {
    const active = !!ctx.state.sources[source.key];
    const total = (totals[source.key] ?? 0).toLocaleString();
    const activeState = active ? "enabled" : "disabled";
    const ariaLabel = isLoading
      ? `${source.name}: loading activity, ${activeState}`
      : `${source.name}: ${total} activities, ${activeState}`;
    const btn = h(
      "button",
      {
        class: "sk-source" + (active ? " active" : ""),
        "data-sk-focus": `source-${source.key}`,
        "aria-label": ariaLabel,
        "aria-pressed": String(active),
        onclick: () => onToggle(source.key),
      },
      [
        renderSourceIcon(source),
        h(
          "span",
          { class: "sk-source-count" },
          isLoading
            ? h("span", {
                class: "sk-skeleton sk-source-count-skeleton",
                "aria-hidden": true,
              })
            : total,
        ),
      ],
    );
    btn.addEventListener("mouseenter", (event) => tooltip.showSourceLabel(event, source));
    btn.addEventListener("mousemove", tooltip.move);
    btn.addEventListener("mouseleave", tooltip.hide);
    row.appendChild(btn);
  });
  return row;
};
