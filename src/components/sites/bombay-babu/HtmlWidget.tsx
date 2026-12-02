"use client";

import { useEffect, useRef } from "react";
import type { Attrs } from "@/lib/bombay-babu/types";
import { toProps } from "./attrs";

/**
 * Elementor "HTML" widget whose hand-written markup ships its own vanilla JS
 * (allergen table filters, menu explorer, lightboxes…). The markup is server
 * rendered; the original inline scripts run once after mount in global scope,
 * exactly as they did on the source page (inline onclick handlers call the
 * functions they define).
 */
export function HtmlWidget({ attrs, html, scripts }: { attrs: Attrs; html: string; scripts: string[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const added: HTMLScriptElement[] = [];
    for (const code of scripts) {
      const el = document.createElement("script");
      // Top-level const/let would collide on client-side re-navigation; wrap
      // so redeclaration is scoped, but expose function declarations globally.
      const fnNames = Array.from(code.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)).map((m) => m[1]);
      el.text = `(function(){${code}\n${fnNames.map((n) => `window.${n}=${n};`).join("")}})();`;
      host.appendChild(el);
      added.push(el);
    }
    return () => added.forEach((el) => el.remove());
  }, [scripts]);

  return (
    <div {...toProps(attrs)}>
      <div className="elementor-widget-container" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
