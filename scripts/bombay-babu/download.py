"""Download every asset referenced by the extracted bombay-babu.com content.

Usage: python3 -I scripts/bombay-babu/download.py

Inputs (written by extract.py / the CSS inventory step):
  docs/research/bombay-babu/assets.json      images & media found in page trees
  docs/research/bombay-babu/global-css.json  stylesheets every page loads, in order
  docs/research/bombay-babu/page-css.json    page-specific Elementor stylesheets

Mirrors /wp-content/... into public/sites/bombay-babu/wp-content/..., follows
url() references inside stylesheets, self-hosts Google Fonts and writes
public/sites/bombay-babu/fonts/fonts.css plus the ordered global CSS list
src/content/bombay-babu/global-css.json used by the layout.
"""

import concurrent.futures as cf
import hashlib
import json
import os
import re
import subprocess
from urllib.parse import unquote, urljoin, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PUB = os.path.join(ROOT, "public", "sites", "bombay-babu")
RES = os.path.join(ROOT, "docs", "research", "bombay-babu")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def local_path(url: str) -> str:
    return os.path.join(PUB, unquote(urlparse(url).path).lstrip("/"))


def fetch(url: str, dest: str) -> bool:
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return True
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    # the source site's firewall rejects browser user agents from this network,
    # so only Google Fonts (which needs one to serve woff2) gets the UA.
    ua = ["-A", UA] if "gstatic.com" in url or "googleapis.com" in url else []
    r = subprocess.run(["curl", "-sSfL", "--retry", "3", "--retry-all-errors", *ua, "-o", dest, url],
                       capture_output=True)
    if r.returncode != 0:
        if os.path.exists(dest):
            os.remove(dest)
        print("FAIL", url, r.stderr.decode()[:120])
        return False
    return True


assets = json.load(open(os.path.join(RES, "assets.json")))["assets"]
global_css = json.load(open(os.path.join(RES, "global-css.json")))
page_css = json.load(open(os.path.join(RES, "page-css.json")))

font_css = [u for u in global_css if "fonts.googleapis.com" in u]
site_css = [u for u in global_css if "fonts.googleapis.com" not in u] + page_css

# 1. stylesheets + their url() dependencies
deps: set[str] = set()
with cf.ThreadPoolExecutor(6) as ex:
    list(ex.map(lambda u: fetch(u, local_path(u)), site_css))
for u in site_css:
    p = local_path(u)
    if not os.path.exists(p):
        continue
    css = open(p, encoding="utf-8", errors="replace").read()
    for m in re.finditer(r"url\(\s*['\"]?([^)'\"]+)['\"]?\s*\)", css):
        ref = m.group(1).strip()
        if ref.startswith("data:"):
            continue
        absu = urljoin(u, ref).split("#")[0].split("?")[0].replace("/sites/bombay-babu/wp-content/", "/wp-content/")
        if urlparse(absu).netloc == "bombay-babu.com":
            deps.add(absu)
    # absolute bombay-babu urls inside css must become site-relative
    css2 = re.sub(r"https?://(www\.)?bombay-babu\.com/wp-content/", "/sites/bombay-babu/wp-content/", css)
    if css2 != css:
        open(p, "w", encoding="utf-8").write(css2)

# 2. images / media / css deps
todo = sorted(set(assets) | deps)
with cf.ThreadPoolExecutor(6) as ex:
    ok = list(ex.map(lambda u: fetch(u, local_path(u)), todo))
print("assets", len(todo), "ok", sum(ok))

# 3. Google Fonts, self-hosted
families: dict[str, str] = {}
for u in font_css:
    fam = re.search(r"family=([^:&]+)", u).group(1)
    families[fam] = fam
font_dir = os.path.join(PUB, "fonts")
os.makedirs(font_dir, exist_ok=True)
out_css = []
for fam in families:
    api = f"https://fonts.googleapis.com/css2?family={fam}:ital,wght@" + ";".join(
        f"{i},{w}" for i in (0, 1) for w in range(100, 1000, 100)) + "&display=swap"
    r = subprocess.run(["curl", "-sSfL", "-A", UA, api], capture_output=True)
    css = r.stdout.decode()
    if r.returncode != 0 or "@font-face" not in css:
        # some families (e.g. Spectral SC, Aclonica) lack italic/all weights
        api = f"https://fonts.googleapis.com/css?family={fam}:100,100italic,200,200italic,300,300italic,400,400italic,500,500italic,600,600italic,700,700italic,800,800italic,900,900italic&display=swap"
        css = subprocess.run(["curl", "-sSfL", "-A", UA, api], capture_output=True).stdout.decode()

    def repl(m):
        src = m.group(1)
        name = hashlib.sha1(src.encode()).hexdigest()[:16] + os.path.splitext(urlparse(src).path)[1]
        fetch(src, os.path.join(font_dir, name))
        return f"url(/sites/bombay-babu/fonts/{name})"

    out_css.append(re.sub(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", repl, css))
# keep only the scripts the site's languages need, and show fallback text while fonts load
blocks = re.findall(r"(/\* ([a-z-]+) \*/\s*@font-face \{.*?\})", "\n".join(out_css), re.S)
kept = [b.replace("font-style", "font-display: swap;\n  font-style", 1) for b, sub in blocks
        if sub in ("latin", "latin-ext", "cyrillic", "cyrillic-ext")]
open(os.path.join(font_dir, "fonts.css"), "w").write("\n".join(kept) + "\n")
print("font families", list(families))

# 4. ordered global stylesheet list for the layout
local = ["/sites/bombay-babu/fonts/fonts.css"] + [
    "/sites/bombay-babu" + unquote(urlparse(u).path) for u in global_css if "fonts.googleapis.com" not in u
    if os.path.exists(local_path(u))
]
json.dump(local, open(os.path.join(ROOT, "src", "content", "bombay-babu", "global-css.json"), "w"), indent=1)
