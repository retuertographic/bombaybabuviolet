import type { ElementNode, TreeNode } from "@/lib/bombay-babu/types";
import { ElementorTree, type TreeContext } from "./ElementorTree";

/** Defer iframes (TheFork, Google Maps) until the popup is opened. */
function deferIframes(node: TreeNode): TreeNode {
  if (typeof node === "string") return node;
  if ("w" in node) {
    if (!node.html?.includes("<iframe")) return node;
    return { ...node, html: node.html.replace(/<iframe([^>]*?)\ssrc="([^"]*)"/g, '<iframe$1 data-bb-src="$2" src="about:blank"') };
  }
  return { ...node, c: node.c.map(deferIframes) };
}

/** Elementor Pro popup, wrapped in the dialog markup its frontend script builds. */
export function Popup({ id, doc, ctx }: { id: string; doc: ElementNode; ctx: TreeContext }) {
  const elementorId = doc.a["data-elementor-id"] ?? id.split("-")[0];
  let settings: Record<string, unknown> = {};
  try {
    settings = JSON.parse(doc.a["data-elementor-settings"] ?? "{}");
  } catch {
    /* ignore malformed settings */
  }
  return (
    <div
      id={`elementor-popup-modal-${elementorId}`}
      className="dialog-widget dialog-lightbox-widget dialog-type-buttons dialog-type-lightbox elementor-popup-modal"
      style={{ display: "none" }}
      data-popup-id={elementorId}
      data-animation={typeof settings.entrance_animation === "string" ? settings.entrance_animation : undefined}
      data-prevent-overlay-close={settings.prevent_close_on_background_click === "yes" ? "yes" : undefined}
      data-prevent-esc={settings.prevent_close_on_esc_key === "yes" ? "yes" : undefined}
      aria-modal="true"
      role="dialog"
    >
      <div className="dialog-widget-content dialog-lightbox-widget-content">
        <a role="button" tabIndex={0} aria-label="Close" className="dialog-close-button dialog-lightbox-close-button">
          <i className="eicon-close" />
        </a>
        <div className="dialog-message dialog-lightbox-message">
          <ElementorTree node={deferIframes(doc) as ElementNode} ctx={ctx} />
        </div>
      </div>
    </div>
  );
}
