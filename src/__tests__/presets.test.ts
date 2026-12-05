import { describe, expect, it } from "vitest";
import { sourceIconElement } from "../component/sources";
import {
  AGENT_SOURCES,
  DEFAULT_SOURCES,
  antigravity,
  bitbucket,
  claude,
  codex,
  copilot,
  github,
  gitlab,
  kimi,
  opencode,
} from "../presets";

const ALL_PRESETS = [
  github,
  gitlab,
  bitbucket,
  claude,
  codex,
  opencode,
  copilot,
  kimi,
  antigravity,
];

describe("@rosado-io/streakr/presets", () => {
  it("exports DEFAULT_SOURCES and AGENT_SOURCES matching individual presets", () => {
    expect(DEFAULT_SOURCES).toEqual([github, gitlab, bitbucket]);
    expect(AGENT_SOURCES).toEqual([claude, codex, opencode, copilot, kimi, antigravity]);
  });

  it("provides valid inline SVG icon strings for every preset", () => {
    for (const preset of ALL_PRESETS) {
      expect(typeof preset.icon).toBe("string");
      const el = sourceIconElement(preset);
      expect(el).not.toBeNull();
      expect(el?.tagName.toLowerCase()).toBe("svg");
      expect(el?.namespaceURI).toBe("http://www.w3.org/2000/svg");
      expect(el?.getAttribute("aria-hidden")).toBe("true");
      expect(el?.getAttribute("focusable")).toBe("false");
    }
  });

  it("uses currentColor instead of hardcoded #ffffff for codex and copilot", () => {
    expect(codex.icon).toContain('fill="currentColor"');
    expect(codex.icon).not.toMatch(/#fff(fff)?/i);

    expect(copilot.icon).toContain('fill="currentColor"');
    expect(copilot.icon).not.toMatch(/#fff(fff)?/i);
  });

  it("provides a compact crisp antigravity SVG without feGaussianBlur filters", () => {
    expect(typeof antigravity.icon).toBe("string");
    const svg = antigravity.icon as string;
    expect(svg).not.toContain("feGaussianBlur");
    expect(svg).not.toContain("<filter");
    expect(svg.length).toBeLessThanOrEqual(600);
  });
});

describe("sourceIconElement sanitization and validation", () => {
  it("returns null when source has no icon", () => {
    expect(sourceIconElement({ key: "plain", name: "Plain", color: "#39d353" })).toBeNull();
  });

  it("uniquifies internal ids and url/href references across parses", () => {
    const icon =
      '<svg viewBox="0 0 16 16"><defs><linearGradient id="g1"><stop offset="0%"/></linearGradient><path id="p1" d="M0 0h10"/></defs><rect fill="url(#g1)"/><use href="#p1"/></svg>';
    const first = sourceIconElement({ key: "a", name: "A", color: "#fff", icon });
    const second = sourceIconElement({ key: "b", name: "B", color: "#fff", icon });

    const firstId = first?.querySelector("linearGradient")?.id;
    const secondId = second?.querySelector("linearGradient")?.id;
    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(firstId).not.toBe(secondId);
    expect(first?.querySelector("rect")?.getAttribute("fill")).toBe(`url(#${firstId})`);

    const firstPathId = first?.querySelector("path")?.id;
    expect(first?.querySelector("use")?.getAttribute("href")).toBe(`#${firstPathId}`);
  });

  it("strips forbidden elements, event handlers, and non-fragment URLs", () => {
    const unsafe =
      '<svg viewBox="0 0 16 16" onload="alert(1)"><path d="M0 0h10" onclick="alert(2)"></path><use href="https://evil.example/x.svg#a"></use><use href="#local"></use><script>alert(1)</script><foreignObject><div>x</div></foreignObject></svg>';
    const el = sourceIconElement({ key: "unsafe", name: "Unsafe", color: "#fff", icon: unsafe });

    expect(el?.hasAttribute("onload")).toBe(false);
    expect(el?.querySelector("script")).toBeNull();
    expect(el?.querySelector("foreignObject")).toBeNull();
    expect(el?.querySelector("path")?.hasAttribute("onclick")).toBe(false);
    const uses = Array.from(el?.querySelectorAll("use") ?? []);
    expect(uses[0]?.hasAttribute("href")).toBe(false);
    expect(uses[1]?.getAttribute("href")).toBe("#local");
  });

  it("rejects non-SVG strings and multiple root elements", () => {
    expect(() =>
      sourceIconElement({ key: "bad", name: "Bad", color: "#fff", icon: "<div>not svg</div>" }),
    ).toThrow(/valid SVG string/);
    expect(() =>
      sourceIconElement({ key: "empty", name: "Empty", color: "#fff", icon: "   " }),
    ).toThrow(/valid SVG string/);
    expect(() =>
      sourceIconElement({
        key: "multi",
        name: "Multi",
        color: "#fff",
        icon: "<svg></svg><svg></svg>",
      }),
    ).toThrow(/valid SVG string/);
  });

  it("supports custom SVGElement factory functions and rejects non-SVG returns", () => {
    const el = sourceIconElement({
      key: "fn",
      name: "Fn",
      color: "#fff",
      icon: () => document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    });
    expect(el?.tagName.toLowerCase()).toBe("svg");
    expect(el?.getAttribute("aria-hidden")).toBe("true");

    expect(() =>
      sourceIconElement({
        key: "badfn",
        name: "BadFn",
        color: "#fff",
        icon: () => document.createElement("div") as unknown as SVGElement,
      }),
    ).toThrow(/must return an SVG element/);
  });
});
