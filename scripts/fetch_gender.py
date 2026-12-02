"""Gender of current and past MPs from Wikidata, for the Members page and the women-MPs chart.

Usage: python3 scripts/fetch_gender.py <dir with 1st.html … 18th.html Lok Sabha member lists> > data/gender.js
Steps: each member's Wikipedia article -> Wikidata item (Wikipedia API, follows redirects) -> "sex or gender"
(P21) from the Wikidata query service. Members without an article or a P21 value count as "unknown".
The Rajya Sabha history (1952-2019) is the official table from the Rajya Sabha Secretariat's
"Rajya Sabha: The Journey Since 1952" (2019), entered below.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from extract_mps import ORDINALS, extract, party_any  # noqa: E402

UA = "LokSabhaSeatsViz/0.1 (educational static site)"
MALE, FEMALE = "Q6581097", "Q6581072"
TRANS = {"Q1052281", "Q2449503", "Q189125", "Q48270", "Q1097630", "Q12964198", "Q505371"}  # trans woman/man, transgender, non-binary, intersex, genderqueer, agender

# Women members of the Rajya Sabha (number, % of filled seats). Source: Rajya Sabha Secretariat,
# "Rajya Sabha: The Journey Since 1952" (2019), table "Number of Women Members Elected/Nominated to Rajya Sabha".
RS_OFFICIAL = [
    (1952, 15, 6.94), (1955, 17, 7.83), (1957, 20, 8.62), (1958, 22, 9.52), (1960, 24, 10.25), (1962, 18, 7.62),
    (1964, 21, 8.97), (1966, 23, 9.82), (1968, 22, 9.64), (1970, 14, 5.85), (1972, 18, 7.40), (1974, 18, 7.53),
    (1976, 24, 10.16), (1978, 25, 10.24), (1980, 29, 11.98), (1982, 24, 10.16), (1984, 24, 10.30), (1986, 28, 11.52),
    (1988, 25, 10.59), (1990, 24, 10.34), (1992, 17, 7.29), (1994, 20, 8.36), (1996, 19, 7.98), (1998, 19, 7.75),
    (2000, 22, 8.97), (2002, 25, 10.20), (2004, 28, 11.47), (2006, 25, 10.37), (2008, 24, 9.79), (2010, 27, 11.15),
    (2012, 26, 10.65), (2014, 31, 12.76), (2016, 27, 11.07), (2018, 28, 11.48), (2019, 26, 10.83),
]

# Women elected to the Lok Sabha at each general election (number, % of seats). Source: Election Commission of India,
# Atlas 2024, Annexure II "Participation of Women in General Elections to Lok Sabha [1971 - 2024]"; 1957 from the
# ECI/PIB General Election 2024 book, ch. 35. Published figures for 1952, 1962 and 1967 disagree, so they are left out.
LS_OFFICIAL = [
    (1957, 22, 4.45), (1971, 29, 5.6), (1977, 19, 3.5), (1980, 28, 5.3), (1984, 43, 7.9), (1989, 29, 5.5), (1991, 39, 7.3),
    (1996, 40, 7.4), (1998, 43, 7.9), (1999, 49, 9.0), (2004, 45, 8.3), (2009, 59, 10.9), (2014, 62, 11.4), (2019, 78, 14.4),
    (2024, 74, 13.6),
]

# Wikidata items with a wrong "sex or gender" value (checked against each member's Lok Sabha profile, December 2026).
# Keyed by Wikipedia article title; these override Wikidata.
FIX = {
    "Byreddy Shabari": "female", "Bijuli Kalita Medhi": "female", "Shobhanaben Baraiya": "female",
    "Krishna Devi Shivshanker Patel": "female", "Bag Mitali": "female", "Sudama Prasad": "male",
}
CACHE = os.environ.get("GENDER_CACHE")  # optional JSON file caching article -> Wikidata item lookups


def get(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
    for attempt in range(7):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or attempt == 6:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 10 * 2 ** attempt
            print(f"rate-limited, waiting {wait}s", file=sys.stderr)
            time.sleep(wait)


def qids(titles):
    out = json.load(open(CACHE)) if CACHE and os.path.exists(CACHE) else {}
    titles = sorted(set(titles) - set(out))
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        p = {"action": "query", "format": "json", "formatversion": "2", "redirects": "1", "prop": "pageprops",
             "ppprop": "wikibase_item", "titles": "|".join(batch)}
        q = json.loads(get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p)))["query"]
        alias = {t: t for t in batch}
        for n in q.get("normalized", []) + q.get("redirects", []):
            for t, a in list(alias.items()):
                if a == n["from"]:
                    alias[t] = n["to"]
        item = {pg["title"]: pg.get("pageprops", {}).get("wikibase_item") for pg in q.get("pages", [])}
        for t in batch:
            if item.get(alias[t]):
                out[t] = item[alias[t]]
        time.sleep(2)
        print(f"qids {min(i + 50, len(titles))}/{len(titles)}", file=sys.stderr)
        if CACHE:
            json.dump(out, open(CACHE, "w"))
    return out


def genders(ids):
    out = {}
    ids = sorted(set(ids))
    for i in range(0, len(ids), 400):
        batch = ids[i:i + 400]
        query = "SELECT ?item ?sex WHERE { VALUES ?item { %s } ?item wdt:P21 ?sex }" % " ".join("wd:" + x for x in batch)
        res = json.loads(get("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": query}).encode(),
                             headers={"Accept": "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded"}))
        for b in res["results"]["bindings"]:
            q, s = b["item"]["value"].rsplit("/", 1)[1], b["sex"]["value"].rsplit("/", 1)[1]
            out[q] = "female" if s == FEMALE else "male" if s == MALE else "transgender" if s in TRANS else "other"
        time.sleep(3)
    return out


def main(src):
    cur = open("data/current.js", encoding="utf-8").read()
    current = json.loads(cur[cur.index("{"):cur.rindex("}") + 1])
    history = {}
    for i, o in enumerate(ORDINALS, start=1):
        p = os.path.join(src, f"{o}.html")
        if os.path.exists(p):
            history[i] = [m for m in extract(p, party_of=party_any)
                          if not m["byElection"] and not m["name"].lower().startswith("vacant")
                          and m["state"] not in ("Nominated", "Nominated Candidates", "Anglo-Indian reserved seats")]
    titles = [m["page"] for k in ("lokSabha", "rajyaSabha", "ministers") for m in current[k] if m.get("page")]
    titles += [m["page"] for rows in history.values() for m in rows if m.get("page")]
    t2q = qids(titles)
    q2g = genders(t2q.values())
    g = lambda page: FIX.get(page) or q2g.get(t2q.get(page), "unknown") if page else "unknown"

    def tally(rows):
        c = {"male": 0, "female": 0, "transgender": 0, "other": 0, "unknown": 0}
        for m in rows:
            c[g(m.get("page"))] += 1
        return c

    years = [1951, 1957, 1962, 1967, 1971, 1977, 1980, 1984, 1989, 1991, 1996, 1998, 1999, 2004, 2009, 2014, 2019, 2024]
    out = {
        "asOf": current["asOf"],
        "current": {k: tally(current[k]) for k in ("lokSabha", "rajyaSabha", "ministers")},
        "byPage": {m["page"]: g(m["page"]) for k in ("lokSabha", "rajyaSabha", "ministers") for m in current[k] if m.get("page")},
        "lokSabhaHistory": [{"year": years[i - 1], "ls": i, **tally(rows)} for i, rows in history.items()],
        "lokSabhaOfficial": [{"year": y, "women": n, "pct": p} for y, n, p in LS_OFFICIAL],
        "rajyaSabhaOfficial": [{"year": y, "women": n, "pct": p} for y, n, p in RS_OFFICIAL],
    }
    return out


if __name__ == "__main__":
    data = main(sys.argv[1])
    print(json.dumps(data["current"]), file=sys.stderr)
    for r in data["lokSabhaHistory"]:
        print(r, file=sys.stderr)
    print("// Generated by scripts/fetch_gender.py: gender of members from Wikidata (P21), via each member's Wikipedia")
    print("// article; plus the official Rajya Sabha women-members table (1952-2019) from the Rajya Sabha Secretariat.")
    print("window.GENDER = " + json.dumps(data, ensure_ascii=False) + ";")
