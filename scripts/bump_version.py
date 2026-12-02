"""Add or update a ?v=<version> tag on every local .js/.css link in the site's HTML pages.

Run after changing any script, stylesheet or data file, so browsers load the new files together
instead of mixing a cached page with new code (GitHub Pages lets browsers cache files for a while).
Usage: python3 scripts/bump_version.py
"""
import glob
import re
import time

version = time.strftime("%Y%m%d%H%M")
for page in glob.glob("*.html"):
    html = open(page, encoding="utf-8").read()
    new = re.sub(r'((?:src|href)="(?!https?:|//)[^"?#]+\.(?:js|css))(?:\?v=[^"]*)?"', rf'\1?v={version}"', html)
    if new != html:
        open(page, "w", encoding="utf-8").write(new)
        print("updated", page)
print("version", version)
