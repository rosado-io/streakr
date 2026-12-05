import type { StreakrSource, StreakrSourceState } from "../types";

const SVG_NS = "http://www.w3.org/2000/svg";

const FORBIDDEN_SVG_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "style",
  "link",
  "meta",
  "base",
  "animate",
  "set",
  "handler",
]);

const URL_ATTRS = new Set(["href", "xlink:href", "src", "action", "formaction"]);

export const DEFAULT_SOURCES: readonly StreakrSource[] = [
  { key: "github", name: "GitHub", color: "#39d353" },
  { key: "gitlab", name: "GitLab", color: "#fc6d26" },
  { key: "bitbucket", name: "Bitbucket", color: "#2684ff" },
];

// Icons with internal defs (gradients/masks/clipPaths) reference them by id;
// every chip render inlines the same markup, so ids must be made unique per
// insertion to avoid duplicate-id collisions across chips and streakr instances.
let iconIdSeq = 0;

const uniquifySvgIds = (markup: string): string => {
  const suffix = `_sk${++iconIdSeq}`;
  return markup
    .replace(/id="([^"]+)"/g, (_match, id: string) => `id="${id}${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, (_match, id: string) => `url(#${id}${suffix})`)
    .replace(/(href|xlink:href)="#([^"]+)"/g, (_match, attr: string, id: string) => {
      return `${attr}="#${id}${suffix}"`;
    });
};

const sanitizeSvgNode = (node: Element): void => {
  for (const attr of Array.from(node.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith("on")) {
      node.removeAttribute(attr.name);
      continue;
    }
    if (URL_ATTRS.has(name) && !attr.value.trim().startsWith("#")) {
      node.removeAttribute(attr.name);
    }
  }

  for (const child of Array.from(node.children)) {
    if (FORBIDDEN_SVG_TAGS.has(child.localName.toLowerCase())) {
      child.remove();
    } else {
      sanitizeSvgNode(child);
    }
  }
};

const parseSvgIcon = (markup: string, key: string): SVGElement => {
  const trimmed = markup.trim();
  const prepared = trimmed.includes('id="') ? uniquifySvgIds(trimmed) : trimmed;
  const template = document.createElement("template");
  template.innerHTML = prepared;

  const first = template.content.firstElementChild;
  if (
    template.content.childElementCount !== 1 ||
    !first ||
    first.localName.toLowerCase() !== "svg" ||
    first.namespaceURI !== SVG_NS
  ) {
    throw new Error(`streakr: source "${key}" icon must be a valid SVG string`);
  }

  sanitizeSvgNode(first);
  first.setAttribute("aria-hidden", "true");
  first.setAttribute("focusable", "false");
  return first as SVGElement;
};

export const sourceIconElement = (source: StreakrSource): SVGElement | null => {
  if (source.icon === undefined) return null;

  if (typeof source.icon === "string") {
    return parseSvgIcon(source.icon, source.key);
  }

  const customIcon = source.icon();
  if (customIcon.namespaceURI !== SVG_NS) {
    throw new Error(`streakr: source "${source.key}" icon must return an SVG element`);
  }
  customIcon.setAttribute("aria-hidden", "true");
  customIcon.setAttribute("focusable", "false");
  return customIcon;
};

export const enabledSourceState = (sources: readonly StreakrSource[]): Record<string, boolean> =>
  Object.fromEntries(sources.map(({ key }) => [key, true]));

export const syncSourceState = (
  sources: readonly StreakrSource[],
  current: StreakrSourceState,
): Record<string, boolean> =>
  Object.fromEntries(sources.map(({ key }) => [key, current[key] ?? true]));
