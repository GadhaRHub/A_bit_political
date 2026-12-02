"""Extract the current Lok Sabha, Rajya Sabha and Union Council of Ministers from Wikipedia.

Usage: python3 scripts/extract_current.py <dir> "<as-of date>" > data/current.js
<dir> holds the rendered (action=render) HTML of:
  List_of_members_of_the_18th_Lok_Sabha.html, List_of_current_members_of_the_Rajya_Sabha.html, Third_Modi_ministry.html
Needs beautifulsoup4 and lxml.
"""
import json
import os
import re
import sys
from urllib.parse import unquote

from bs4 import BeautifulSoup

sys.path.insert(0, os.path.dirname(__file__))
from extract_mps import extract, party_any, grid, clean, article_of  # noqa: E402

EXIT = re.compile(r"died|resign|disqualif|expelled|unseated", re.I)
PARTY_RENAME = {
    "Independent (politician)": "Independent", "Trinamool Congress": "All India Trinamool Congress",
    "Bharatiya Janta Party": "Bharatiya Janata Party", "BJP": "Bharatiya Janata Party",  # misspelt link / bare abbreviation
    "Shiv Sena (2022–present)": "Shiv Sena", "Republican Party of India (A)": "Republican Party of India (Athawale)",
    "Apna Dal (Soneylal)": "Apna Dal (Sonelal)", "National People's Party (India)": "National People's Party",
    "Revolutionary Socialist Party (India)": "Revolutionary Socialist Party",
}


def norm_name(n):
    n = re.sub(r"\(.*?\)|\[.*?\]", "", n).lower()
    n = re.sub(r"\b(dr|shri|smt|prof|adv)\b\.?", "", n)
    return " ".join(w for w in re.sub(r"[^a-z ]", " ", n).split() if len(w) > 1)


ALIASES = {"lalan singh": "rajiv ranjan singh"}  # popular name -> name on the member list


def find_member(name, pool):
    """Best match for a minister's name among (house, member) pairs, tolerant of spelling and order."""
    import difflib
    k = ALIASES.get(norm_name(name), norm_name(name))
    kt = set(k.split())
    best, score = None, 0.0
    for house, m in pool:
        c = norm_name(m["name"])
        ct = set(c.split())
        if c == k:
            return house, m
        sub = len(kt & ct) >= 2 and (kt <= ct or ct <= kt)
        r = max(difflib.SequenceMatcher(None, k, c).ratio(), difflib.SequenceMatcher(None, " ".join(sorted(kt)), " ".join(sorted(ct))).ratio())
        r = 0.95 if sub else r
        if r > score:
            best, score = (house, m), r
    if score >= 0.86:
        return best
    # Initials vs full names, e.g. "Jagat Prakash Nadda" and "J. P. Nadda": same surname and same initials.
    full = re.sub(r"[^a-z ]", " ", re.sub(r"\(.*?\)", "", name.lower())).split()
    for house, m in pool:
        c = re.sub(r"[^a-z ]", " ", re.sub(r"\(.*?\)", "", m["name"].lower())).split()
        if c and full and c[-1] == full[-1] and [w[0] for w in c] == [w[0] for w in full] and len(full) > 1:
            return house, m
    return None


def lok_sabha(path):
    rows = extract(path, party_of=party_any)
    members, vacant = [], []
    for r in rows:
        if r["name"].lower().startswith("vacant"):
            vacant.append({"constituency": r["constituency"], "state": r["state"]})
            continue
        if EXIT.search(r["note"]):
            continue
        members.append({"name": r["name"], "page": r.get("page", ""), "constituency": r["constituency"], "state": r["state"],
                        "party": PARTY_RENAME.get(r["party"], r["party"]),
                        "note": r["note"] if r["byElection"] else ""})
    seated = {m["constituency"] for m in members}
    for v in vacant:
        v["conflict"] = v["constituency"] in seated  # the page lists a sitting member too
    return members, vacant


def rajya_sabha(path):
    soup = BeautifulSoup(open(path, encoding="utf-8").read(), "lxml")
    out = []
    for table in soup.select("table.wikitable"):
        h = table.find_previous(["h2", "h3"])
        state = clean(h.get_text(" ")) if h else ""
        rows = grid(table)
        if not rows:
            continue
        headers = [clean(c.get_text(" ")) for c in rows[0]]
        ix = lambda pat: [i for i, t in enumerate(headers) if re.search(pat, t, re.I)]
        c_name, c_party, c_start, c_end = ix(r"^name"), ix(r"party"), ix(r"start|appoint"), ix(r"end|retire")
        if not c_name or not c_start:
            continue
        nominated = bool(re.search(r"nominat", state, re.I))
        for r in rows[1:]:
            if len(r) <= max(c_name + c_start):
                continue
            name = re.sub(r"\s*\(politician.*?\)", "", clean(r[c_name[0]].get_text(" ")))
            if not name or name.isdigit() or name.lower().startswith("vacant"):
                continue
            party = "Nominated" if nominated and not c_party else next((party_any(r[i]) for i in c_party if i < len(r) and party_any(r[i])), "")
            out.append({"name": name, "page": article_of(r[c_name[0]]), "state": "Nominated" if nominated else state, "party": PARTY_RENAME.get(party, party),
                        "start": clean(r[c_start[0]].get_text(" ")), "end": clean(r[c_end[0]].get_text(" ")) if c_end else ""})
    return out


def ministers(path):
    soup = BeautifulSoup(open(path, encoding="utf-8").read(), "lxml")
    ranks = {"Cabinet Ministers": "Cabinet Minister", "Ministers of State (Independent Charge)": "Minister of State (Independent Charge)",
             "Ministers of State": "Minister of State"}
    people = {}
    for table in soup.select("table.wikitable"):
        h = table.find_previous(["h2", "h3"])
        rank = ranks.get(clean(h.get_text(" ")) if h else "")
        if not rank:
            continue
        rows = grid(table)
        headers = [clean(c.get_text(" ")) for c in rows[0]]
        ix = lambda pat: [i for i, t in enumerate(headers) if re.search(pat, t, re.I)]
        c_port, c_min, c_took, c_left, c_party = ix(r"portfolio"), ix(r"minister"), ix(r"took"), ix(r"left"), ix(r"party")
        for r in rows[1:]:
            if len(r) <= max(c_min + c_left):
                continue
            left = clean(r[c_left[0]].get_text(" "))
            if left.lower() != "incumbent":
                continue
            name = clean(r[c_min[0]].get_text(" "))
            # A cell can hold several portfolios, one per line (<br>).
            ports = [clean(x) for x in r[c_port[0]].get_text("\n").split("\n")] if c_port else []
            ports = [x for x in ports if x]
            joined = []
            for x in ports:  # rejoin a sentence broken across lines ("All important policy issues; and" + "All other …")
                if joined and re.search(r"(;|\band)$", joined[-1]):
                    joined[-1] += " " + x
                else:
                    joined.append(x)
            ports = joined
            party = next((party_any(r[i]) for i in c_party if i < len(r) and party_any(r[i])), "")
            key = (rank, name)
            party = PARTY_RENAME.get(party, party)
            p = people.setdefault(key, {"name": name, "page": article_of(r[c_min[0]]), "rank": rank, "party": party, "since": clean(r[c_took[0]].get_text(" ")), "portfolios": []})
            for port in ports:
                if port not in p["portfolios"]:
                    p["portfolios"].append(port)
    return list(people.values())


if __name__ == "__main__":
    src, as_of = sys.argv[1], sys.argv[2]
    ls, vacant = lok_sabha(os.path.join(src, "List_of_members_of_the_18th_Lok_Sabha.html"))
    rs = rajya_sabha(os.path.join(src, "List_of_current_members_of_the_Rajya_Sabha.html"))
    mins = ministers(os.path.join(src, "Third_Modi_ministry.html"))
    # One entry per person: highest rank, all portfolios kept.
    order = ["Cabinet Minister", "Minister of State (Independent Charge)", "Minister of State"]
    merged = {}
    for m in sorted(mins, key=lambda m: order.index(m["rank"])):
        k = norm_name(m["name"])
        if k in merged:
            merged[k]["portfolios"] += [f"{x} ({m['rank']})" for x in m["portfolios"] if x not in merged[k]["portfolios"]]
        else:
            merged[k] = m
    mins = list(merged.values())
    # Which house each minister sits in: match names against the two member lists.
    pool = [("Lok Sabha", m) for m in ls] + [("Rajya Sabha", m) for m in rs]
    for m in mins:
        hit = find_member(m["name"], pool)
        m["house"], seat = (hit[0], hit[1]) if hit else ("", None)
        m["seat"] = (seat.get("constituency") or seat.get("state")) if seat else ""
    if "--summary" in sys.argv:
        from collections import Counter
        print("LS", len(ls), "vacant", vacant)
        print("RS", len(rs), Counter(m["state"] for m in rs).most_common(40))
        print("ministers", len(mins), Counter(m["rank"] for m in mins), Counter(m["house"] for m in mins), "| no house:", [m["name"] for m in mins if not m["house"]])
        for m in mins:
            if m["name"] in ("Jagat Prakash Nadda", "Shivraj Singh Chouhan", "Lalan Singh", "Prahlad Joshi", "Prataprao Ganpatrao Jadhav", "Shripad Yesso Naik", "Bhagirath Choudhary", "Pemmasani Chandra Sekhar", "Narendra Modi", "George Kurian"):
                print("   ", m["name"], "->", m["house"], m["seat"], "|", m["party"], "|", len(m["portfolios"]), "portfolios")
        sys.exit()
    print("// Generated by scripts/extract_current.py from Wikipedia: \"List of members of the 18th Lok Sabha\",")
    print("// \"List of current members of the Rajya Sabha\" and \"Third Modi ministry\".")
    print("window.CURRENT = " + json.dumps({"asOf": as_of, "lokSabha": ls, "vacant": vacant, "rajyaSabha": rs, "ministers": mins},
                                           ensure_ascii=False, indent=0) + ";")
