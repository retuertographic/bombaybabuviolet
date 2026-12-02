import { createElement, Fragment, type ReactNode } from "react";
import { isWidget, type ElementNode, type TreeNode, type WidgetNode } from "@/lib/bombay-babu/types";
import { toProps } from "./attrs";
import { FlipBook } from "./FlipBook";
import { HtmlWidget } from "./HtmlWidget";
import { NavMenu } from "./NavMenu";

const VOID = new Set(["img", "br", "hr", "input", "source", "meta", "link", "area", "col", "embed", "track", "wbr"]);

export interface TreeContext {
  route: string;
  lang: string;
  alternates: Record<string, string>;
}

function flipbookPages(html: string) {
  const m = html.match(/data-pages='([^']*)'/) ?? html.match(/data-pages="([^"]*)"/);
  if (!m) return null;
  try {
    return JSON.parse(m[1].replace(/&quot;/g, '"')) as { src: string; title: string }[];
  } catch {
    return null;
  }
}

function Widget({ node, ctx }: { node: WidgetNode; ctx: TreeContext }) {
  if (node.w === "nav-menu" && node.menu) {
    // keyed by route so open menus reset on navigation
    return <NavMenu key={ctx.route} attrs={node.a} menu={node.menu} route={ctx.route} lang={ctx.lang} alternates={ctx.alternates} />;
  }
  const html = node.html ?? "";
  if (node.w === "html" && node.scripts?.length) {
    return <HtmlWidget attrs={node.a} html={html} scripts={node.scripts} />;
  }
  if (node.w === "shortcode") {
    const pages = flipbookPages(html);
    if (pages?.length) {
      return (
        <div {...toProps(node.a)}>
          <div className="elementor-widget-container">
            <div className="elementor-shortcode">
              <FlipBook pages={pages} />
            </div>
          </div>
        </div>
      );
    }
  }
  if (node.bare) {
    return <div {...toProps(node.a)} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return (
    <div {...toProps(node.a)}>
      <div className="elementor-widget-container" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function renderNode(node: TreeNode, ctx: TreeContext, key: number): ReactNode {
  if (typeof node === "string") return <Fragment key={key}>{node}</Fragment>;
  if (isWidget(node)) return <Widget key={key} node={node} ctx={ctx} />;
  const el = node as ElementNode;
  if (VOID.has(el.t)) return createElement(el.t, { ...toProps(el.a), key });
  return createElement(el.t, { ...toProps(el.a), key }, ...el.c.map((c, i) => renderNode(c, ctx, i)));
}

/** Renders an extracted Elementor document (header, page, footer or popup). */
export function ElementorTree({ node, ctx }: { node: ElementNode; ctx: TreeContext }) {
  return renderNode(node, ctx, 0);
}
