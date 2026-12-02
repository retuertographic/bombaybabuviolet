/** Attributes copied from the source markup (class, style, data-settings…). */
export type Attrs = Record<string, string>;

export interface MenuItem {
  label: string;
  href: string;
  target?: string;
  children?: MenuItem[];
}

export interface NavMenuData {
  navClass: string;
  items: MenuItem[];
  languageSwitcher: boolean;
  hasToggle: boolean;
}

/** A structural Elementor element (section, container, column, wrapper…). */
export interface ElementNode {
  t: string;
  a: Attrs;
  c: TreeNode[];
}

/** An Elementor widget. `html` is the widget-container content. */
export interface WidgetNode {
  w: string;
  a: Attrs;
  html?: string;
  bare?: boolean;
  scripts?: string[];
  menu?: NavMenuData;
}

export type TreeNode = ElementNode | WidgetNode | string;

export interface PageRecord {
  route: string;
  source: string;
  title: string;
  description: string;
  lang: string;
  bodyClass: string;
  alternates: Record<string, string>;
  css: string[];
  inlineCss: string[];
  header: string | null;
  footer: string | null;
  main: ElementNode | null;
  mainClass?: string;
  popups: string[];
}

export interface PageIndexEntry {
  route: string;
  slug: string;
  title: string;
  lang: string;
}

export const isWidget = (n: TreeNode): n is WidgetNode => typeof n !== "string" && "w" in n;
