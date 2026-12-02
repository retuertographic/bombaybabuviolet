"""Extract bombay-babu.com pages into typed JSON trees for the Next.js clone.

Usage: python3 -I scripts/bombay-babu/extract.py <raw_html_dir> <pages.txt>

Reads the raw HTML downloaded for each source URL, converts the Elementor
header / page / footer / popup documents into a JSON tree of structural
elements and widgets, rewrites internal links to local routes and asset
URLs to /sites/bombay-babu/..., and records every asset that must be
downloaded (written to docs/research/bombay-babu/assets.json).
"""

import hashlib
import html as htmllib
import json
import os
import re
import sys
from urllib.parse import unquote, urljoin, urlparse

from bs4 import BeautifulSoup, Comment, Doctype, NavigableString, Tag

ORIGIN = "https://bombay-babu.com"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, "src", "content", "bombay-babu")
ASSET_PREFIX = "/sites/bombay-babu"

raw_dir, pages_file = sys.argv[1], sys.argv[2]
page_urls = [u.strip() for u in open(pages_file) if u.strip()]


def route_of(url: str) -> str:
    p = unquote(urlparse(url).path)
    if not p.endswith("/"):
        p += "/"
    return p


ROUTES = {route_of(u) for u in page_urls}
assets: set[str] = set()
css_links: set[str] = set()
scripts_seen: dict[str, int] = {}

KEEP_ATTRS = {
    "class", "id", "style", "href", "target", "rel", "src", "alt", "title", "width", "height",
    "data-id", "data-settings", "data-element_type", "role", "aria-label", "aria-hidden",
    "loading", "type", "name", "placeholder", "value", "for", "colspan", "rowspan", "allow",
    "allowfullscreen", "frameborder", "scrolling", "poster", "autoplay", "muted", "loop",
    "playsinline", "controls", "viewbox", "viewBox", "xmlns", "d", "fill", "stroke", "points",
    "cx", "cy", "r", "x", "y", "transform", "stroke-width", "fill-rule", "clip-rule", "opacity",
    "data-elementor-open-lightbox", "data-elementor-lightbox-slideshow", "data-text",
    "data-elementor-id", "data-elementor-type", "data-elementor-settings",
}


def rewrite_url(u: str, base: str = ORIGIN + "/") -> str:
    if not u or u.startswith(("data:", "mailto:", "tel:", "javascript:", "#", "whatsapp:")):
        return u
    absu = urljoin(base, u)
    pu = urlparse(absu)
    if pu.netloc not in ("bombay-babu.com", "www.bombay-babu.com"):
        return u
    if pu.path.startswith(("/wp-content/", "/wp-includes/")):
        assets.add(f"{ORIGIN}{pu.path}")
        return ASSET_PREFIX + unquote(pu.path)
    r = route_of(absu)
    if r in ROUTES:
        return r + (("#" + pu.fragment) if pu.fragment else "")
    return absu  # out-of-scope page on the source site (shop, account...)


def rewrite_style(style: str) -> str:
    return re.sub(
        r"url\((['\"]?)([^)'\"]+)\1\)",
        lambda m: f"url({m.group(1)}{rewrite_url(m.group(2))}{m.group(1)})",
        style,
    )


def clean_tree(el: Tag) -> None:
    """Normalise a subtree in place: lazyload attrs, URLs, scripts, comments."""
    for c in el.find_all(string=lambda t: isinstance(t, (Comment, Doctype))):
        c.extract()
    # html widgets embed whole documents; the parser leaves their <title> and
    # the doctype's "html" token behind as stray text.
    for t in el.find_all("title"):
        t.decompose()
    for c in el.find_all(string=lambda t: isinstance(t, NavigableString) and t.strip() == "html"):
        c.extract()
    for s in el.find_all(["script", "noscript"]):
        if s.name == "script":
            key = (s.get("src") or s.get_text()[:80]).strip()
            scripts_seen[key] = scripts_seen.get(key, 0) + 1
            host = s.find_parent(class_="elementor-widget-html")
            body = s.get_text()
            # Hand-written vanilla widget code (allergen table, menu explorer,
            # lightboxes...) is kept and run by the HtmlWidget component.
            if host is not None and not s.get("src") and "jQuery" not in body:
                prev = json.loads(host.get("data-bb-scripts", "[]"))
                host["data-bb-scripts"] = json.dumps(prev + [body])
        s.decompose()
    for t in el.find_all(True):
        # lazyload plugin: real URL lives in data-src / data-bg / data-srcset
        if t.get("data-src"):
            t["src"] = t["data-src"]
        if t.get("data-bg"):
            t["style"] = (t.get("style", "") + f";background-image:url({t['data-bg']})").lstrip(";")
        for a in ("srcset", "sizes", "data-srcset", "data-sizes"):
            if a in t.attrs:
                del t[a]
        if "class" in t.attrs:
            t["class"] = [c for c in t["class"] if c not in ("lazyload", "lazyloaded", "lazyloading")]
        for a in ("href", "src", "poster"):
            if t.get(a):
                t[a] = rewrite_url(t[a].strip())
        if t.get("style"):
            t["style"] = rewrite_style(t["style"])
        if t.get("data-settings") and "background_slideshow_gallery" in t["data-settings"]:
            try:
                ds = json.loads(t["data-settings"])
                for g in ds.get("background_slideshow_gallery", []):
                    g["url"] = rewrite_url(g.get("url", ""))
                t["data-settings"] = json.dumps(ds)
            except ValueError:
                pass
        if t.name == "style" and t.string:
            t.string = rewrite_style(t.string)
        if t.get("data-flipbook-options"):
            try:
                fo = json.loads(t["data-flipbook-options"])
                pages = [{"src": rewrite_url(pg.get("src", "")), "title": pg.get("title", "")}
                         for pg in fo.get("pages", [])]
                t["data-pages"] = json.dumps(pages)
                del t["data-flipbook-options"]
            except ValueError:
                pass
        for a in ("data-src", "data-bg", "data-load-mode", "data-lazy-src"):
            if a in t.attrs:
                del t[a]


def inner_html(el: Tag) -> str:
    s = "".join(str(c) for c in el.contents)
    # html widgets embed whole documents; keep only <style> and body content.
    s = re.sub(r"<!DOCTYPE[^>]*>", "", s, flags=re.I)
    s = re.sub(r"</?(html|head|body)\b[^>]*>", "", s, flags=re.I)
    s = re.sub(r"<meta\b[^>]*>", "", s, flags=re.I)
    s = re.sub(r"<title>.*?</title>", "", s, flags=re.I | re.S)
    return re.sub(r"\n\s*\n+", "\n", s).strip()


def attrs_of(t: Tag, keep_all: bool = False) -> dict:
    out = {}
    for k, v in t.attrs.items():
        if not keep_all and k not in KEEP_ATTRS and not k.startswith("aria-"):
            continue
        out[k] = " ".join(v) if isinstance(v, list) else v
    return out


def conv(node):
    if isinstance(node, NavigableString):
        txt = str(node)
        return txt if txt.strip() else None
    if not isinstance(node, Tag):
        return None
    a = attrs_of(node)
    cls = a.get("class", "")
    if "elementor-widget" in cls.split():
        wtype = next((c[len("elementor-widget-"):] for c in cls.split()
                      if c.startswith("elementor-widget-") and c != "elementor-widget-container"), "unknown")
        container = node.find(class_="elementor-widget-container", recursive=False)
        body = container if container is not None else node
        if wtype == "nav-menu":
            return nav_menu(node, a)
        w = {"w": wtype, "a": a, "html": inner_html(body)}
        if node.get("data-bb-scripts"):
            w["scripts"] = json.loads(node["data-bb-scripts"])
        if container is None:
            w["bare"] = True
        return w
    children = [c for c in (conv(ch) for ch in node.children) if c is not None]
    return {"t": node.name, "a": a, "c": children}


def menu_items(ul: Tag) -> list:
    items = []
    for li in ul.find_all("li", recursive=False):
        lcls = li.get("class", [])
        if any(c.startswith("wpml-ls") for c in lcls):
            continue  # language switcher is rebuilt from page alternates
        a = li.find("a", recursive=False)
        item = {"label": a.get_text(" ", strip=True), "href": a.get("href", "#")}
        if a.get("target"):
            item["target"] = a["target"]
        sub = li.find("ul", recursive=False)
        if sub is not None:
            item["children"] = menu_items(sub)
        items.append(item)
    return items


def nav_menu(node: Tag, a: dict) -> dict:
    main = node.find("nav", class_="elementor-nav-menu--main")
    ul = (main or node).find("ul", class_="elementor-nav-menu")
    has_lang = node.find(class_=re.compile("wpml-ls")) is not None
    return {
        "w": "nav-menu",
        "a": a,
        "menu": {
            "navClass": " ".join(main.get("class", [])) if main else "",
            "items": menu_items(ul) if ul else [],
            "languageSwitcher": has_lang,
            "hasToggle": node.find(class_="elementor-menu-toggle") is not None,
        },
    }


def doc_tree(doc: Tag):
    clean_tree(doc)
    a = attrs_of(doc)
    a["class"] = " ".join(c for c in a.get("class", "").split()
                          if not re.match(r"^(post-\d+|page|type-\S+|status-\S+|hentry|product.*)$", c))
    return {"t": doc.name, "a": a, "c": [c for c in (conv(ch) for ch in doc.children) if c is not None]}


def h(obj) -> str:
    return hashlib.sha1(json.dumps(obj, sort_keys=True).encode()).hexdigest()[:10]


def slug_of(route: str) -> str:
    s = route.strip("/").replace("/", "__")
    return s or "home"


os.makedirs(os.path.join(CONTENT, "pages"), exist_ok=True)
os.makedirs(os.path.join(CONTENT, "chrome"), exist_ok=True)
os.makedirs(os.path.join(CONTENT, "popups"), exist_ok=True)

index = []
chrome_seen: dict[str, str] = {}
popups_seen: set[str] = set()

for url in page_urls:
    route = route_of(url)
    raw_name = urlparse(url).path.strip("/").replace("/", "__") or "home"
    fname = os.path.join(raw_dir, raw_name + ".html")
    soup = BeautifulSoup(open(fname, encoding="utf-8").read(), "html.parser")

    title = soup.title.get_text(strip=True) if soup.title else ""
    md = soup.find("meta", attrs={"name": "description"})
    desc = md["content"] if md and md.get("content") else ""
    lang = soup.html.get("lang", "en")
    body_cls = " ".join(soup.body.get("class", []))
    alternates = {l["hreflang"]: rewrite_url(l["href"]) for l in soup.find_all("link", hreflang=True)}

    for l in soup.find_all("link", rel="stylesheet"):
        href = l.get("href", "")
        if "bombay-babu.com/wp-content/" in href or "fonts.googleapis.com" in href:
            css_links.add(href.replace("&#038;", "&"))
    page_css = []
    for l in soup.find_all("link", rel="stylesheet"):
        m = re.search(r"/uploads/elementor/css/(post-\d+\.css)", l.get("href", ""))
        if m:
            page_css.append(m.group(1))
    # page-level inline <style> blocks that belong to elementor (custom css)
    inline_css = []
    for st in soup.head.find_all("style"):
        sid = st.get("id", "")
        if sid.startswith("elementor") or not sid:
            txt = st.get_text()
            if "elementor" in txt or not sid:
                inline_css.append(rewrite_style(txt))

    header = soup.find(attrs={"data-elementor-type": "templately-header"})
    footer = soup.find(attrs={"data-elementor-type": "templately-footer"})
    main = soup.find(attrs={"data-elementor-type": re.compile(r"^(wp-page|templately-product_archive)$")})
    main_wrap = soup.find("main", id="content")
    popups = soup.find_all(attrs={"data-elementor-type": "popup"})

    rec = {"route": route, "source": url, "title": title, "description": desc, "lang": lang,
           "bodyClass": body_cls, "alternates": alternates, "css": page_css, "inlineCss": inline_css}

    for key, el in (("header", header), ("footer", footer)):
        if el is None:
            rec[key] = None
            continue
        tree = doc_tree(el)
        hid = f"{key}-{el.get('data-elementor-id')}-{h(tree)}"
        if hid not in chrome_seen:
            json.dump(tree, open(os.path.join(CONTENT, "chrome", hid + ".json"), "w"), ensure_ascii=False)
            chrome_seen[hid] = route
        rec[key] = hid

    if main is not None:
        rec["main"] = doc_tree(main)
        rec["mainClass"] = " ".join(main_wrap.get("class", [])) if main_wrap else ""
    else:
        rec["main"] = None

    rec["popups"] = []
    for p in popups:
        pid = p.get("data-elementor-id")
        tree = doc_tree(p)
        key = f"{pid}-{h(tree)}"
        if key not in popups_seen:
            json.dump(tree, open(os.path.join(CONTENT, "popups", key + ".json"), "w"), ensure_ascii=False)
            popups_seen.add(key)
        rec["popups"].append(key)

    out = os.path.join(CONTENT, "pages", slug_of(route) + ".json")
    json.dump(rec, open(out, "w"), ensure_ascii=False)
    index.append({"route": route, "slug": slug_of(route), "title": title, "lang": lang})
    print("ok", route, len(rec["popups"]), "popups")

json.dump(sorted(index, key=lambda r: r["route"]), open(os.path.join(CONTENT, "index.json"), "w"),
          ensure_ascii=False, indent=1)
os.makedirs(os.path.join(ROOT, "docs", "research", "bombay-babu"), exist_ok=True)
json.dump({"assets": sorted(assets), "css": sorted(css_links), "scripts": scripts_seen},
          open(os.path.join(ROOT, "docs", "research", "bombay-babu", "assets.json"), "w"), indent=1)
print("assets", len(assets), "css", len(css_links), "chrome", len(chrome_seen), "popups", len(popups_seen))
