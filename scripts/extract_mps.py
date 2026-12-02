"""Extract CPI and CPI(M) MPs from Wikipedia "List of members of the Nth Lok Sabha" pages.

Usage: python3 scripts/extract_mps.py <dir with 1st.html ... 18th.html> > data/mps.js
Download each page's rendered HTML with:
  curl -A "<ua>" "https://en.wikipedia.org/w/index.php?title=List_of_members_of_the_<N>_Lok_Sabha&action=render"
"""
import json
import os
import re
import sys
from urllib.parse import unquote

from bs4 import BeautifulSoup

ORDINALS = ["1st", "2nd", "3rd"] + [f"{n}th" for n in range(4, 19)]
PARTY_PAGES = {
    "Communist_Party_of_India": "CPI",
    "Communist_Party_of_India_(Marxist)": "CPI(M)",
}
PARTY_TEXT = {
    "communist party of india": "CPI", "cpi": "CPI",
    "communist party of india (marxist)": "CPI(M)", "cpi(m)": "CPI(M)", "cpm": "CPI(M)",
}


def clean(text):
    text = re.sub(r"\[[^\]]*\]", "", text)  # footnote markers like [1] or [a]
    return re.sub(r"\s+", " ", text).strip()


def grid(table):
    """Expand a table into rows of cells, copying rowspan/colspan cells into each slot."""
    rows, pending = [], {}
    for tr in table.find_all("tr"):
        if tr.find_parent("table") is not table:
            continue
        row, col = [], 0
        cells = tr.find_all(["td", "th"], recursive=False)
        it = iter(cells)
        while True:
            if col in pending:
                cell, left = pending[col]
                row.append(cell)
                if left > 1:
                    pending[col] = (cell, left - 1)
                else:
                    del pending[col]
                col += 1
                continue
            cell = next(it, None)
            if cell is None:
                break
            rs = int(re.sub(r"\D", "", cell.get("rowspan", "1")) or 1)
            cs = int(re.sub(r"\D", "", cell.get("colspan", "1")) or 1)
            for _ in range(cs):
                row.append(cell)
                if rs > 1:
                    pending[col] = (cell, rs - 1)
                col += 1
        while col in pending:  # trailing spanned cells
            cell, left = pending[col]
            row.append(cell)
            if left > 1:
                pending[col] = (cell, left - 1)
            else:
                del pending[col]
            col += 1
        rows.append(row)
    return rows


def party_of(cell):
    for a in cell.find_all("a", href=True):
        page = unquote(a["href"].split("/wiki/")[-1].split("#")[0])
        if page in PARTY_PAGES:
            return PARTY_PAGES[page]
    return PARTY_TEXT.get(clean(cell.get_text(" ")).lower())


def find_cols(headers, *patterns):
    """All column indices of the first header matching a pattern (a header may span columns)."""
    for p in patterns:
        for i, h in enumerate(headers):
            if re.search(p, h, re.I):
                return [j for j, h2 in enumerate(headers) if h2 == h]
    return []


def heading_before(table):
    h = table.find_previous(["h2", "h3"])
    return clean(h.get_text(" ")) if h else ""


def article_of(cell):
    """The Wikipedia article a cell links to (e.g. an MP's page), or "" if none."""
    if cell is None:
        return ""
    for a in cell.find_all("a", href=True):
        if "/wiki/" not in a["href"] or "redlink" in a["href"] or "action=edit" in a["href"]:
            continue
        page = unquote(a["href"].split("/wiki/")[-1].split("#")[0]).replace("_", " ")
        if not page.startswith(("File:", "Help:", "Wikipedia:", "Special:")):
            return page
    return ""


def party_any(cell):
    """Any party: the linked party page's name, else the cell text (for the all-party extraction)."""
    for a in cell.find_all("a", href=True):
        if "/wiki/" not in a["href"]:
            continue
        page = unquote(a["href"].split("/wiki/")[-1].split("#")[0]).replace("_", " ")
        if page.startswith(("File:", "Help:", "Wikipedia:")):
            continue
        return "Independent" if page.startswith("Independent politician") else page
    t = clean(cell.get_text(" "))
    return t if t and not t.isdigit() else None


def extract(path, party_of=party_of):
    soup = BeautifulSoup(open(path, encoding="utf-8").read(), "lxml")
    out = []
    for table in soup.select("table.wikitable"):
        rows = grid(table)
        if not rows:
            continue
        # Header: leading rows made only of <th> cells, combined per column (some tables stack two rows,
        # e.g. "Constituency" over "No. | Name"); a one-cell summary row above them is skipped.
        hrows = []
        for r in rows:
            if r and all(c.name == "th" for c in r):
                if len({id(c) for c in r}) > 1:
                    hrows.append(r)
                continue
            break
        if not hrows:
            hrows = [rows[0]]  # mixed <th>/<td> header row (e.g. the 2nd Lok Sabha page)
        hdr_idx = rows.index(hrows[-1])
        width = max(len(r) for r in hrows)
        headers = []
        for i in range(width):
            parts = []
            for r in hrows:
                if i < len(r):
                    t = clean(r[i].get_text(" "))
                    if t and t not in parts:
                        parts.append(t)
            headers.append(" ".join(parts))
        c_party = find_cols(headers, r"\bparty\b")
        # The MP's name column: never one that belongs to "Constituency" (stacked headers give "Constituency Name").
        member_headers = [h if not re.search(r"constituenc", h, re.I) else "" for h in headers]
        c_name = find_cols(member_headers, r"member", r"^m\.?p", r"elected", r"winner", r"name")
        # All constituency columns; text() prefers the one holding a name over a number.
        c_const = [i for i, h in enumerate(headers) if re.search(r"constituency|^seat", h, re.I)]
        c_state = find_cols(headers, r"^state")
        if not c_party or not c_name:
            continue
        state_default = re.sub(r"\s*\(\d+\)\s*$", "", heading_before(table))

        def text(r, cols):
            vals = [clean(r[c].get_text(" ")) for c in cols if c < len(r)]
            # Prefer a real name over a serial number when a header spans both.
            return next((v for v in vals if v and not v.isdigit()), next((v for v in vals if v), ""))

        for r in rows[hdr_idx + 1:]:
            party = next((party_of(r[c]) for c in c_party if c < len(r) and party_of(r[c])), None)
            if not party:
                continue
            name = text(r, c_name)
            if not name or name.isdigit() or PARTY_TEXT.get(name.lower()):
                continue
            # Pull "(Died on ...)", "(Elected on ...)", "(By Poll)" style notes out of the name.
            notes = re.findall(r"\(([^)]*(?:died|elected|by[- ]?poll|by[- ]?election|resigned|disqualified)[^)]*)\)", name, re.I)
            name = clean(re.sub(r"\([^)]*(?:died|elected|by[- ]?poll|by[- ]?election|resigned|disqualified)[^)]*\)", "", name, flags=re.I))
            by = any(re.search(r"elected|by[- ]?poll|by[- ]?election", n, re.I) for n in notes)
            out.append({
                "party": party,
                "name": name,
                "note": "; ".join(notes),
                "byElection": by,
                "constituency": text(r, c_const),
                "state": text(r, c_state) or state_default,
                "page": next((article_of(r[c]) for c in c_name if c < len(r) and article_of(r[c])), ""),
            })
    # de-duplicate (some pages repeat members in summary tables)
    seen, uniq = set(), []
    for m in out:
        k = (m["party"], m["name"], m["constituency"])
        if k not in seen:
            seen.add(k)
            uniq.append(m)
    return uniq


if __name__ == "__main__":
    src = sys.argv[1]
    result = {"CPI": {}, "CPI(M)": {}}
    for i, o in enumerate(ORDINALS, start=1):
        p = os.path.join(src, f"{o}.html")
        if not os.path.exists(p):
            continue
        for m in extract(p):
            party = m.pop("party")
            m.pop("page", None)
            result[party].setdefault(str(i), []).append(m)
    print("// Generated by scripts/extract_mps.py from Wikipedia's")
    print("// \"List of members of the Nth Lok Sabha\" pages. Keyed by party, then Lok Sabha number.")
    print("// byElection: true marks members who won a by-election during the term. Edit freely.")
    print("window.LOK_SABHA_MPS = " + json.dumps(result, indent=1, ensure_ascii=False) + ";")
