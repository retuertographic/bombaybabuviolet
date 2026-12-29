"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { withBase } from "@/lib/bombay-babu/base-path";
import type { Attrs, MenuItem, NavMenuData } from "@/lib/bombay-babu/types";
import { toProps } from "./attrs";

const FLAG_DIR = withBase("/sites/bombay-babu/wp-content/plugins/sitepress-multilingual-cms/res/flags");
const LANG_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  de: "German",
  fr: "French",
  nl: "Dutch",
  no: "Norwegian Bokmål",
  ru: "Russian",
  sv: "Swedish",
};

interface Props {
  attrs: Attrs;
  menu: NavMenuData;
  route: string;
  lang: string;
  alternates: Record<string, string>;
}

function normalise(href: string) {
  return href.split("#")[0];
}

function isInternal(href: string) {
  return href.startsWith("/");
}

/** Builds the WPML language switcher entry the source appends to the main menu. */
function languageItem(lang: string, route: string, alternates: Record<string, string>): MenuItem {
  const current = lang.slice(0, 2);
  const others = Object.entries(alternates)
    .filter(([code]) => code !== "x-default" && code !== current)
    .map(([code, href]) => ({ label: code, href }));
  return { label: current, href: alternates[current] ?? route, children: others.length ? others : undefined };
}

function Flag({ code }: { code: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="wpml-ls-flag" src={`${FLAG_DIR}/${code}.png`} alt={LANG_NAMES[code] ?? code} width={18} height={12} />
  );
}

function ItemLink({
  item,
  sub,
  active,
  flag,
  hasChildren,
  onArrow,
}: {
  item: MenuItem;
  sub: boolean;
  active: boolean;
  flag: boolean;
  hasChildren: boolean;
  onArrow?: (e: React.MouseEvent) => void;
}) {
  const className = [sub ? "elementor-sub-item" : "elementor-item", hasChildren && "has-submenu", active && (sub ? "elementor-sub-item-active" : "elementor-item-active")]
    .filter(Boolean)
    .join(" ");
  const content = (
    <>
      {flag ? <Flag code={item.label} /> : item.label}
      {hasChildren && (
        <span className="sub-arrow" onClick={onArrow}>
          <i className="fas fa-caret-down" />
        </span>
      )}
    </>
  );
  if (isInternal(item.href)) {
    return (
      <Link href={item.href} prefetch={false} className={className} aria-current={active ? "page" : undefined} target={item.target}>
        {content}
      </Link>
    );
  }
  return (
    <a href={item.href} className={className} target={item.target}>
      {content}
    </a>
  );
}

function MenuList({
  items,
  route,
  sub,
  langIndex,
  dropdown,
  open,
  toggle,
  path,
}: {
  items: MenuItem[];
  route: string;
  sub: boolean;
  langIndex: number;
  dropdown: boolean;
  open: Set<string>;
  toggle: (key: string, value?: boolean) => void;
  path: string;
}) {
  return (
    <>
      {items.map((item, i) => {
        const key = `${path}${i}`;
        const hasChildren = Boolean(item.children?.length);
        const isLang = !sub && i === langIndex;
        const active = !isLang && !path.startsWith(`${langIndex}-`) && normalise(item.href) === route;
        const childActive = item.children?.some((c) => normalise(c.href) === route);
        const liClass = [
          "menu-item",
          hasChildren && "menu-item-has-children",
          active && "current-menu-item",
          childActive && "current-menu-ancestor",
          (isLang || path.startsWith(`${langIndex}-`)) && "wpml-ls-item wpml-ls-menu-item",
        ]
          .filter(Boolean)
          .join(" ");
        const expanded = open.has(key);
        // SmartMenus sizes desktop submenus to their content (min 12em, max 20em).
        const subStyle: CSSProperties = dropdown
          ? { display: expanded ? "block" : "none" }
          : { display: expanded ? "block" : "none", width: "auto", minWidth: "12em", maxWidth: "20em" };
        return (
          <li
            key={key}
            className={liClass}
            onMouseEnter={dropdown ? undefined : () => hasChildren && toggle(key, true)}
            onMouseLeave={dropdown ? undefined : () => hasChildren && toggle(key, false)}
          >
            <ItemLink
              item={item}
              sub={sub}
              active={active}
              flag={isLang || path.startsWith(`${langIndex}-`)}
              hasChildren={hasChildren}
              onArrow={
                dropdown
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggle(key);
                    }
                  : undefined
              }
            />
            {hasChildren && (
              <ul className="sub-menu elementor-nav-menu--dropdown" style={subStyle}>
                <MenuList
                  items={item.children!}
                  route={route}
                  sub
                  langIndex={-1}
                  dropdown={dropdown}
                  open={open}
                  toggle={toggle}
                  path={`${key}-`}
                />
              </ul>
            )}
          </li>
        );
      })}
    </>
  );
}

/** Elementor Pro "nav-menu" widget: horizontal menu with hover dropdowns plus mobile toggle. */
export function NavMenu({ attrs, menu, route, lang, alternates }: Props) {
  const items = menu.languageSwitcher ? [...menu.items, languageItem(lang, route, alternates)] : menu.items;
  const langIndex = menu.languageSwitcher ? items.length - 1 : -1;
  const [desktopOpen, setDesktopOpen] = useState<Set<string>>(new Set());
  const [mobileOpen, setMobileOpen] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState(false);
  const [dropStyle, setDropStyle] = useState<CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);

  const mkToggle = (set: React.Dispatch<React.SetStateAction<Set<string>>>) => (key: string, value?: boolean) =>
    set((prev) => {
      const next = new Set(prev);
      const on = value ?? !next.has(key);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  // Full-width mobile dropdown, positioned like Elementor's "stretch" option.
  const layout = useCallback(() => {
    const root = rootRef.current;
    const toggle = toggleRef.current;
    if (!root || !toggle) return;
    const rect = root.getBoundingClientRect();
    setDropStyle({
      top: toggle.offsetTop + toggle.offsetHeight,
      width: document.documentElement.clientWidth,
      left: -rect.left,
      ["--menu-height" as string]: "1000vmax",
    });
  }, []);

  useLayoutEffect(() => {
    if (!expanded) return;
    layout();
    window.addEventListener("resize", layout);
    return () => window.removeEventListener("resize", layout);
  }, [expanded, layout]);

  const widgetClass = `${attrs.class ?? ""}${expanded ? " elementor-active" : ""}`;

  return (
    <div {...toProps(attrs, { className: widgetClass })} ref={rootRef}>
      <div className="elementor-widget-container">
        <nav aria-label={menu.languageSwitcher ? "Main menu" : "Footer menu"} className={menu.navClass}>
          <ul className="elementor-nav-menu">
            <MenuList items={items} route={route} sub={false} langIndex={langIndex} dropdown={false} open={desktopOpen} toggle={mkToggle(setDesktopOpen)} path="" />
          </ul>
        </nav>
        {menu.hasToggle && (
          <>
            <div
              ref={toggleRef}
              className={`elementor-menu-toggle${expanded ? " elementor-active" : ""}`}
              role="button"
              tabIndex={0}
              aria-label="Menu Toggle"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setExpanded((v) => !v)}
            >
              <i aria-hidden="true" role="presentation" className="elementor-menu-toggle__icon--open eicon-menu-bar" />
              <i aria-hidden="true" role="presentation" className="elementor-menu-toggle__icon--close eicon-close" />
            </div>
            <nav aria-label="Mobile menu" className="elementor-nav-menu--dropdown elementor-nav-menu__container" aria-hidden={!expanded} style={dropStyle}>
              <ul className="elementor-nav-menu">
                <MenuList items={items} route={route} sub={false} langIndex={langIndex} dropdown open={mobileOpen} toggle={mkToggle(setMobileOpen)} path="" />
              </ul>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
