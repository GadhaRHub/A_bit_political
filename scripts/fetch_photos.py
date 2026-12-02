"""Fetch a free-licensed portrait for every current MP and minister from Wikipedia's API.

Usage: python3 scripts/fetch_photos.py > data/photos.js
Reads article titles from data/current.js. Uses the PageImages API with pilicense=free, so only freely
licensed images (on Wikimedia Commons) are returned; members without one get no photo. Each entry keeps
the file name so the site can link to the image's page, where the author and licence are listed.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.error
import urllib.request

UA = "LokSabhaSeatsViz/0.1 (educational static site)"


def titles_from_current(path="data/current.js"):
    text = open(path, encoding="utf-8").read()
    data = json.loads(text[text.index("{"):text.rindex("}") + 1])
    return sorted({m["page"] for k in ("lokSabha", "rajyaSabha", "ministers") for m in data[k] if m.get("page")})


def query(titles):
    params = {"action": "query", "format": "json", "formatversion": "2", "redirects": "1", "prop": "pageimages",
              "piprop": "thumbnail|name", "pithumbsize": "120", "pilicense": "free", "titles": "|".join(titles)}
    req = urllib.request.Request("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    for attempt in range(6):  # Wikipedia rate-limits busy clients (HTTP 429): wait and retry
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)["query"]
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 10 * 2 ** attempt
            print(f"rate-limited, waiting {wait}s", file=sys.stderr)
            time.sleep(wait)


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                if binary and not r.headers.get("Content-Type", "").startswith("image/"):
                    raise ValueError("not an image")
                return data
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 0) or 10 * 2 ** attempt)


def credits(files):
    """Author and licence for each Commons file (imageinfo extmetadata)."""
    out = {}
    for i in range(0, len(files), 50):
        batch = files[i:i + 50]
        params = {"action": "query", "format": "json", "formatversion": "2", "prop": "imageinfo", "iiprop": "extmetadata",
                  "iiextmetadatafilter": "Artist|LicenseShortName", "titles": "|".join("File:" + f for f in batch)}
        q = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))["query"]
        for pg in q.get("pages", []):
            meta = (pg.get("imageinfo") or [{}])[0].get("extmetadata", {})
            artist = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")).strip()
            out[pg["title"][5:].replace(" ", "_")] = [re.sub(r"\s+", " ", artist)[:80], meta.get("LicenseShortName", {}).get("value", "")]
        time.sleep(2)
    return out


def main():
    titles = titles_from_current()
    photos = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        q = query(batch)
        alias = {t: t for t in batch}
        for n in q.get("normalized", []) + q.get("redirects", []):
            for t, a in list(alias.items()):
                if a == n["from"]:
                    alias[t] = n["to"]
        by_title = {p["title"]: p for p in q.get("pages", [])}
        for t in batch:
            p = by_title.get(alias[t])
            if p and p.get("thumbnail") and p.get("pageimage"):
                photos[t] = [p["thumbnail"]["source"].split("?")[0], p["pageimage"]]
        time.sleep(3)
    print(f"{len(photos)} of {len(titles)} articles have a free photo", file=sys.stderr)
    # Store the thumbnails on the site (no hotlinking) and record author/licence for the credit.
    import hashlib
    import os
    os.makedirs("photos", exist_ok=True)
    cred = credits(sorted({v[1].replace(" ", "_") for v in photos.values()}))
    for t, (url, f) in sorted(photos.items()):
        name = hashlib.sha1(f.encode()).hexdigest()[:12] + ".jpg"
        path = os.path.join("photos", name)
        if not os.path.exists(path):
            try:
                open(path, "wb").write(get(url, binary=True))
            except Exception as e:  # keep going; that member just shows initials
                print("skip", t, e, file=sys.stderr)
                continue
            time.sleep(0.4)
        artist, lic = cred.get(f.replace(" ", "_"), ["", ""])
        photos[t] = [path, f, artist, lic]
    photos = {t: v for t, v in photos.items() if len(v) == 4}
    print(f"{len(photos)} stored", file=sys.stderr)
    print("// Generated by scripts/fetch_photos.py: free-licensed lead images (Wikimedia Commons) of each member's")
    print("// Wikipedia article, stored in photos/. PHOTOS[article title] = [local path, Commons file name, author, licence].")
    print("window.PHOTOS = " + json.dumps(photos, ensure_ascii=False, indent=0) + ";")


if __name__ == "__main__":
    main()
