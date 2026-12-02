import type { CSSProperties } from "react";
import type { Attrs } from "@/lib/bombay-babu/types";

const RENAME: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  colspan: "colSpan",
  rowspan: "rowSpan",
  frameborder: "frameBorder",
  allowfullscreen: "allowFullScreen",
  autoplay: "autoPlay",
  playsinline: "playsInline",
  viewbox: "viewBox",
  "stroke-width": "strokeWidth",
  "fill-rule": "fillRule",
  "clip-rule": "clipRule",
};

const BOOLEAN = new Set(["allowFullScreen", "autoPlay", "muted", "loop", "playsInline", "controls"]);

/** Parse an inline CSS declaration string into a React style object. */
export function parseStyle(style: string): CSSProperties {
  const out: Record<string, string> = {};
  for (const decl of style.split(/;(?![^(]*\))/)) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    const value = decl.slice(i + 1).trim();
    if (!prop || !value) continue;
    const key = prop.startsWith("--")
      ? prop
      : prop.replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    out[key] = value;
  }
  return out as CSSProperties;
}

/** Convert source attributes to React props. */
export function toProps(a: Attrs, extra?: Record<string, unknown>): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(a)) {
    if (k === "style") {
      props.style = parseStyle(v);
      continue;
    }
    const name = RENAME[k] ?? k;
    props[name] = BOOLEAN.has(name) ? true : v;
  }
  return { ...props, ...extra };
}
