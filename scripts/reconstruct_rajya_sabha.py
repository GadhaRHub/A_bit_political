"""Reconstruct Rajya Sabha party strength over time from Wikipedia's member lists.

Usage: python3 scripts/reconstruct_rajya_sabha.py <dir of rendered HTML pages> [--check]
Pages: every "List of Rajya Sabha members from <State>" page and "List of nominated members of the
Rajya Sabha", downloaded with action=render. Needs beautifulsoup4 and lxml.

Each member term (name, party, start, end) is read from the pages' tables; a member counts on a date
if start <= date <= end (an earlier end is used when the notes say they resigned, died or were
disqualified). This is an estimate: the lists are incomplete for some states and years.
"""
import datetime as dt
import json
import os
import re
import sys
from collections import Counter, defaultdict

from bs4 import BeautifulSoup

MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def clean(t):
    t = re.sub(r"\[[^\]]*\]", "", t)
    return re.sub(r"\s+", " ", t).strip()


def parse_date(s, end=False):
    s = clean(s).lower().replace(",", " ")
    if not s:
        return None
    m = re.search(r"(\d{1,2})[\s\-./]+([a-z]{3,})[a-z]*[\s\-./]+(\d{4})", s)  # 2 July 2012 / 26-Nov-2026
    if m and m.group(2)[:3] in MONTHS:
        return safe(int(m.group(3)), MONTHS[m.group(2)[:3]], int(m.group(1)))
    m = re.search(r"([a-z]{3,})[a-z]*\s+(\d{1,2})\s+(\d{4})", s)  # July 2 2012
    if m and m.group(1)[:3] in MONTHS:
        return safe(int(m.group(3)), MONTHS[m.group(1)[:3]], int(m.group(2)))
    m = re.search(r"(\d{1,2})[\-./](\d{1,2})[\-./](\d{4})", s)  # 03-04-1952 (day-month-year)
    if m:
        return safe(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    m = re.search(r"(\d{4})[\-./](\d{1,2})[\-./](\d{1,2})", s)  # 1952-04-03
    if m:
        return safe(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = re.search(r"([a-z]{3,})[a-z]*\s+(\d{4})", s)  # April 1952
    if m and m.group(1)[:3] in MONTHS:
        return safe(int(m.group(2)), MONTHS[m.group(1)[:3]], 28 if end else 1)
    m = re.search(r"\b(1[89]\d\d|20\d\d)\b", s)  # year only: terms usually run from early April
    if m:
        return safe(int(m.group(1)), 4, 2 if end else 3)
    return None


def safe(y, mo, d):
    try:
        return dt.date(y, mo, d)
    except ValueError:
        return None


def grid(table):
    rows, pending = [], {}
    for tr in table.find_all("tr"):
        if tr.find_parent("table") is not table:
            continue
        row, col, cells = [], 0, iter(tr.find_all(["td", "th"], recursive=False))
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
            cell = next(cells, None)
            if cell is None:
                break
            rs = int(re.sub(r"\D", "", cell.get("rowspan", "1")) or 1)
            cs = int(re.sub(r"\D", "", cell.get("colspan", "1")) or 1)
            for _ in range(cs):
                row.append(cell)
                if rs > 1:
                    pending[col] = (cell, rs - 1)
                col += 1
        while col in pending:
            cell, left = pending[col]
            row.append(cell)
            if left > 1:
                pending[col] = (cell, left - 1)
            else:
                del pending[col]
            col += 1
        rows.append(row)
    return rows


def find_cols(headers, *patterns):
    for p in patterns:
        hits = [i for i, h in enumerate(headers) if re.search(p, h, re.I)]
        if hits:
            first = headers[hits[0]]
            return [i for i, h in enumerate(headers) if h == first]
    return []


def party_text(cells):
    for c in cells:
        a = c.find("a", href=True)
        t = clean(c.get_text(" "))
        if t:
            return t
        if a:
            return clean(a.get("title", ""))
    return ""


NORMAL = [
    (r"^(bharatiya janata party|bjp)$", "Bharatiya Janata Party"),
    (r"^(communist party of india \(marxist\)|cpi\s*\(m\)|cpi-m|cpm|cpi\(marxist\))$", "Communist Party of India (Marxist)"),
    (r"^(communist party of india|cpi)$", "Communist Party of India"),
    (r"^(indian national congress( \((i|r|indira)\))?|inc( ?\((i|r)\))?|congress( \((i|r)\))?|indian national congress \(indira\))$", "Indian National Congress"),
    (r"^(janata party|jnp)$", "Janata Party"),
    (r"^(janata dal|jd)$", "Janata Dal"),
    (r"^(independent( politician)?|ind\.?|independent \(politician\))$", "Independent"),
    (r"^(nonpartisan|nominated|non-partisan|none)$", "Nominated"),
]


ABBR = {
    "jp": "Janata Party", "jnp": "Janata Party", "jd": "Janata Dal", "jdu": "Janata Dal (United)", "jd(u)": "Janata Dal (United)",
    "jds": "Janata Dal (Secular)", "jd(s)": "Janata Dal (Secular)", "bjs": "Bharatiya Jana Sangh", "abjs": "Bharatiya Jana Sangh",
    "inc(o)": "Indian National Congress (Organisation)", "inc(u)": "Indian National Congress (Urs)", "ic(s)": "Indian Congress (Socialist)",
    "mai tc": "All India Trinamool Congress", "maitc": "All India Trinamool Congress", "aitc": "All India Trinamool Congress",
    "dmk": "Dravida Munnetra Kazhagam", "aiadmk": "All India Anna Dravida Munnetra Kazhagam", "admk": "All India Anna Dravida Munnetra Kazhagam",
    "swa": "Swatantra Party", "psp": "Praja Socialist Party", "ssp": "Samyukta Socialist Party", "soc": "Socialist Party",
    "bkd": "Bharatiya Kranti Dal", "lkd": "Lok Dal", "bsp": "Bahujan Samaj Party", "tdp": "Telugu Desam Party", "bjd": "Biju Janata Dal",
    "rjd": "Rashtriya Janata Dal", "ysrcp": "YSR Congress Party", "brs": "Bharat Rashtra Samithi", "trs": "Bharat Rashtra Samithi",
    "ncp": "Nationalist Congress Party", "ncp-sp": "Nationalist Congress Party – Sharadchandra Pawar", "jknc": "Jammu & Kashmir National Conference",
    "agp": "Asom Gana Parishad", "shs": "Shiv Sena", "ss": "Shiv Sena", "ss(ubt)": "Shiv Sena (UBT)", "aap": "Aam Aadmi Party",
    "sad": "Shiromani Akali Dal", "iuml": "Indian Union Muslim League", "ml": "Indian Union Muslim League", "inld": "Indian National Lok Dal",
    "rsp": "Revolutionary Socialist Party", "jmm": "Jharkhand Mukti Morcha", "aifb": "All India Forward Bloc", "rpi": "Republican Party of India",
    "rpi(a)": "Republican Party of India (Athawale)", "tmc(m)": "Tamil Maanila Congress", "kc(m)": "Kerala Congress (M)", "jkpdp": "J&K Peoples Democratic Party",
    "ljp": "Lok Janshakti Party", "uppl": "United People's Party Liberal", "npf": "Naga People's Front", "pmk": "Pattali Makkal Katchi",
    "rld": "Rashtriya Lok Dal", "bpf": "Bodoland People's Front", "mdmk": "Marumalarchi Dravida Munnetra Kazhagam", "rlm": "Rashtriya Lok Morcha",
    "others": "Others (party not given)", "oth": "Others (party not given)", "nom": "Nominated", "gp": "Ganatantra Parishad",
    "pwpi": "Peasants and Workers Party of India", "jhp": "Jharkhand Party", "sap": "Samata Party",
}


def normal_party(p, start=None):
    q = clean(p).lower().replace("–", "-")
    for pat, name in NORMAL:
        if re.match(pat, q):
            # Lists sometimes give a member's later party. The CPI(M) was founded in 1964 and the BJP in 1980:
            # earlier terms are counted as CPI and Janata Party respectively.
            if name == "Communist Party of India (Marxist)" and start and start.year < 1964:
                return "Communist Party of India"
            if name == "Bharatiya Janata Party" and start and start.year < 1980:
                return "Janata Party"
            return name
    key = q.replace(" ", "") if q.replace(" ", "") in ABBR else q
    if key == "sp":  # Socialist Party in the 1950s-70s, Samajwadi Party from 1992
        return "Socialist Party" if start and start.year < 1985 else "Samajwadi Party"
    if key == "tmc":  # Trinamool Congress from 1998; earlier "TMC" was the Tamil Maanila Congress
        return "All India Trinamool Congress" if start and start.year >= 1998 else "Tamil Maanila Congress"
    if key in ABBR:
        return ABBR[key]
    return clean(p)


NOTE_END = re.compile(r"(resign|died|death|expired|disqualif|elected to lok sabha|appointed governor|unseated)[^.;]*?(\d{1,2}[\s\-./]+[A-Za-z]{3,}[a-z]*[\s\-./]+\d{4}|\d{1,2}[\-./]\d{1,2}[\-./]\d{4}|[A-Za-z]{3,}\s+\d{4}|\b\d{4}\b)", re.I)


def extract(path, state, nominated=False):
    soup = BeautifulSoup(open(path, encoding="utf-8").read(), "lxml")
    terms = []
    for table in soup.select("table.wikitable"):
        heading = table.find_previous(["h2", "h3"])
        if not nominated and heading and re.search(r"nominat", heading.get_text(), re.I):
            continue  # nominated members are counted once, from the nominated list
        rows = grid(table)
        if len(rows) < 2:
            continue
        # Header rows: leading rows made only of <th> cells; stacked rows are combined per column
        # (e.g. "Date of" over "Appointment" / "Retirement"). A one-cell summary row is skipped.
        hrows = []
        for r in rows:
            if r and all(c.name == "th" for c in r):
                if len({id(c) for c in r}) > 1:
                    hrows.append(r)
                continue
            break
        if not hrows:
            continue
        hdr = rows.index(hrows[-1])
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
        c_name = find_cols(headers, r"^name", r"member", r"^rajya sabha member")
        c_party = find_cols(headers, r"party")
        c_start = find_cols(headers, r"appoint", r"term start", r"^from", r"start", r"date of (election|joining)", r"elected", r"took office", r"^beginning")
        c_end = find_cols(headers, r"retire", r"term end", r"^to$", r"^till", r"end", r"left office", r"^ending")
        c_note = find_cols(headers, r"note", r"remark", r"reason")
        if not c_name or not c_start or not c_end or (not c_party and not nominated):
            continue
        for r in rows[hdr + 1:]:
            if len(r) <= max(c_name + c_start + c_end):
                continue
            name = clean(r[c_name[0]].get_text(" "))
            if not name or name.isdigit():
                continue
            start = parse_date(" ".join(r[i].get_text(" ") for i in c_start[:1]))
            party = "Nominated" if nominated else normal_party(party_text([r[i] for i in c_party if i < len(r)]), start)
            end = parse_date(" ".join(r[i].get_text(" ") for i in c_end[:1]), end=True)
            if not start:
                continue
            if not end or end < start:
                end = dt.date(start.year + 6, start.month, max(1, min(start.day, 28)))
            note = " ".join(r[i].get_text(" ") for i in c_note if i < len(r))
            m = NOTE_END.search(note)
            if m:
                early = parse_date(m.group(2), end=True)
                if early and start <= early < end:
                    end = early
            terms.append({"state": state, "name": name, "party": party, "start": start, "end": end, "note": clean(note)})
    return dedupe(terms)


def tokens(name):
    return [w for w in re.sub(r"[^a-z ]", " ", name.lower()).split() if len(w) > 1]


def all_tokens(name):
    return re.sub(r"[^a-z ]", " ", name.lower()).split()


def same_person(a, b):
    ta, tb = tokens(a), tokens(b)
    if not ta or not tb:
        return False
    if all_tokens(a) == all_tokens(b) or ta == tb:
        return True
    small, big = (ta, tb) if len(ta) <= len(tb) else (tb, ta)
    if len(small) >= 2 and set(small) <= set(big):  # "Sanjay Jha" vs "Sanjay Kumar Jha"
        return True
    return len(ta) >= 2 and len(tb) >= 2 and ta[0] == tb[0] and ta[-1] == tb[-1]


def dedupe(terms):
    """Drop repeats of the same term (same person, start and end within a month)."""
    out = []
    for t in sorted(terms, key=lambda t: (t["start"], t["name"])):
        dup = next((o for o in out if abs((o["start"] - t["start"]).days) <= 31 and abs((o["end"] - t["end"]).days) <= 31
                    and same_person(o["name"], t["name"])), None)
        if dup:
            if not dup["note"] and t["note"]:
                dup["note"] = t["note"]
            continue
        out.append(t)
    return out


EXIT = re.compile(r"resign|died|death|expired|disqualif|elected to lok sabha|appointed|unseated|vacat", re.I)


def resolve_byelections(terms):
    """A term that starts mid-way and ends with an existing cohort is a by-election: close its predecessor."""
    by_state = defaultdict(list)
    for t in terms:
        by_state[t["state"]].append(t)
    for st, ts in by_state.items():
        for b in sorted(ts, key=lambda t: t["start"]):
            if (b["end"] - b["start"]).days > 2100:  # a full six-year term, not a by-election
                continue
            cohort = [a for a in ts if a is not b and abs((a["end"] - b["end"]).days) <= 45
                      and a["start"] < b["start"] - dt.timedelta(days=60) and a["end"] >= b["start"] and not a.get("closed")]
            if not cohort:
                continue
            note = b["note"].lower()
            pick = next((a for a in cohort if same_person(a["name"], b["name"])), None)  # same person: a party switch
            pick = pick or next((a for a in cohort if tokens(a["name"]) and tokens(a["name"])[-1] in note and any(w in note for w in tokens(a["name"])[:-1] or tokens(a["name"]))), None)
            if not pick:
                exits = [a for a in cohort if EXIT.search(a["note"])]
                pick = exits[0] if len(exits) == 1 else None
            if not pick:
                continue  # predecessor not identifiable: leave as is rather than guess
            pick["end"] = b["start"] - dt.timedelta(days=1)
            pick["closed"] = True
    return terms


def main(src, check=False):
    terms = []
    for f in sorted(os.listdir(src)):
        state = f[:-5].replace("_", " ")
        terms += resolve_byelections(extract(os.path.join(src, f), state, nominated=(state == "Nominated")))
    dates = [dt.date(y, 8, 1) for y in range(1952, 2027)] + [dt.date(2026, 12, 2)]
    series = []
    for d in dates:
        live = [t for t in terms if t["start"] <= d <= t["end"]]
        c = Counter(t["party"] for t in live)
        series.append({"date": d.isoformat(), "total": len(live), "parties": dict(c.most_common())})
    if check:
        print("terms:", len(terms), "| states:", len({t["state"] for t in terms}))
        per_state = Counter(t["state"] for t in terms)
        print("terms per page:", dict(per_state))
        for s in series[::4] + [series[-1]]:
            top = list(s["parties"].items())[:6]
            print(s["date"], "total", s["total"], top)
        return series, terms
    return series, terms


if __name__ == "__main__":
    series, terms = main(sys.argv[1], check="--check" in sys.argv)
    if "--check" not in sys.argv:
        by_state = defaultdict(Counter)
        last = dt.date(2026, 12, 2)
        print("// Generated by scripts/reconstruct_rajya_sabha.py from Wikipedia's \"List of Rajya Sabha members from <State>\"")
        print("// pages and the list of nominated members. An ESTIMATE: member lists are incomplete for some states and years.")
        print("// One snapshot per year (1 August), plus 2 December 2026. Party names are normalised (e.g. INC (I) counts as INC).")
        print("window.RS_HISTORY = [")
        for s in series:
            print("  " + json.dumps(s, ensure_ascii=False) + ",")
        print("];")
