"""Split the source stylesheets into a global ordered list and per-page lists.

Usage: python3 -I scripts/bombay-babu/css_inventory.py <raw_html_dir>
Run after extract.py; then run download.py.
"""
import glob
import json
import os
import re
import sys
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RES = os.path.join(ROOT, "docs", "research", "bombay-babu")
SKIP = ("yith-woocommerce-booking", "redsyspur", "yith-icon", "dashicons")
files = sorted(glob.glob(os.path.join(sys.argv[1], "*.html")))
n = len(files)


def links(f):
    s = open(f, encoding="utf-8").read()
    head = s[: s.find("</head>")]
    out = []
    for m in re.finditer(r"<link rel='stylesheet'[^>]*href='([^']+)'", head):
        u = m.group(1).replace("&#038;", "&")
        key = u if "fonts.googleapis" in u else u.split("?")[0]
        if not any(x in key for x in SKIP):
            out.append(key)
    return out


per = {os.path.basename(f)[:-5]: links(f) for f in files}
cnt: dict[str, int] = {}
for l in per.values():
    for k in set(l):
        cnt[k] = cnt.get(k, 0) + 1
order, seen = [], set()
for name in ["home"] + list(per):
    for k in per[name]:
        if k not in seen:
            seen.add(k)
            order.append(k)


def page_specific(k):
    return re.search(r"/uploads/(elementor/css/post-|essential-addons-elementor/eael-)\d+\.css", k) and cnt[k] < n


json.dump([k for k in order if not page_specific(k)], open(os.path.join(RES, "global-css.json"), "w"), indent=1)
allpage = set()
for name, l in per.items():
    pj = os.path.join(ROOT, "src", "content", "bombay-babu", "pages", unquote(name) + ".json")
    rec = json.load(open(pj))
    rec["css"] = ["/sites/bombay-babu" + k.replace("https://bombay-babu.com", "") for k in l if page_specific(k)]
    allpage.update(k for k in l if page_specific(k))
    json.dump(rec, open(pj, "w"), ensure_ascii=False)
json.dump(sorted(allpage), open(os.path.join(RES, "page-css.json"), "w"), indent=1)
print("global", len(order) - len(allpage), "page-specific", len(allpage))
