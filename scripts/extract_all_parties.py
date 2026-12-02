"""Extract every party's Lok Sabha seats and votes from Wikipedia's "YYYY Indian general election" pages.

Usage: python3 scripts/extract_all_parties.py <dir with YYYY_Indian_general_election.wiki files> > data/ls_parties.js
Download each page's wikitext with:
  curl -A "<ua>" "https://en.wikipedia.org/w/index.php?title=1971_Indian_general_election&action=raw"
For each page the national {{Election results}} template is the one with the most seats.
"""
import glob
import json
import os
import re
import sys


def templates(text):
    """Yield the body of every {{Election results ...}} template, matching nested braces."""
    for m in re.finditer(r"\{\{\s*Election results", text):
        depth, i = 0, m.start()
        while i < len(text):
            if text.startswith("{{", i):
                depth += 1; i += 2
            elif text.startswith("}}", i):
                depth -= 1; i += 2
                if depth == 0:
                    yield text[m.start():i]
                    break
            else:
                i += 1


def clean(v):
    v = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", v, flags=re.S)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\{\{[^{}]*\}\}", "", v)
    return re.sub(r"\s+", " ", v).strip()


def link_target(v):
    m = re.search(r"\[\[([^|\]]+)", v)
    return m.group(1).strip() if m else clean(v)


def num(v):
    v = clean(v).replace(",", "")
    m = re.search(r"-?\d+(?:\.\d+)?", v)
    return float(m.group(0)) if m else None


def parse(tpl):
    fields = {}
    # split on top-level pipes only
    depth, cur, parts = 0, "", []
    body = tpl[2:-2]
    i = 0
    while i < len(body):
        two = body[i:i + 2]
        if two in ("{{", "[["):
            depth += 1; cur += two; i += 2; continue
        if two in ("}}", "]]"):
            depth -= 1; cur += two; i += 2; continue
        if body[i] == "|" and depth == 0:
            parts.append(cur); cur = ""; i += 1; continue
        cur += body[i]; i += 1
    parts.append(cur)
    for p in parts[1:]:
        if "=" in p:
            k, v = p.split("=", 1)
            fields[k.strip()] = v.strip()
    rows, alliance = [], None
    idx = sorted({int(m.group(1)) for k in fields for m in [re.match(r"(?:party|seats|votes|alliance|row)(\d+)$", k)] if m})
    other_votes = 0  # e.g. "None of the above": counted in the vote total, not a party
    for n in idx:
        has_party = f"party{n}" in fields
        has_result = f"votes{n}" in fields or f"seats{n}" in fields
        if f"alliance{n}" in fields:
            if has_party or not has_result:
                alliance = clean(fields[f"alliance{n}"]) or None   # header for the parties below
            else:
                alliance = None                                    # an unaligned party stored in the alliance field
        name_field = f"party{n}" if has_party else (f"alliance{n}" if f"alliance{n}" in fields and has_result else None)
        if name_field is None:
            if f"row{n}" in fields and f"votes{n}" in fields:
                other_votes += num(fields[f"votes{n}"]) or 0
            continue
        seats = num(fields.get(f"seats{n}", ""))
        rows.append({
            "party": clean(fields[name_field]),
            "page": link_target(fields[name_field]),
            "alliance": alliance if has_party else None,
            "votes": num(fields.get(f"votes{n}", "")),
            "seats": int(seats) if seats is not None else None,
        })
    fields["__other_votes"] = other_votes
    return rows, fields


def main(src):
    out = {}
    for path in sorted(glob.glob(os.path.join(src, "*_Indian_general_election.wiki"))):
        year = int(re.match(r"(\d{4})", os.path.basename(path)).group(1))
        text = open(path, encoding="utf-8").read()
        best = None
        for t in templates(text):
            rows, fields = parse(t)
            total = sum(r["seats"] or 0 for r in rows)
            if best is None or total > best[0]:
                best = (total, rows, fields)
        total_seats, rows, fields = best
        votes_total = sum(r["votes"] or 0 for r in rows) + fields.get("__other_votes", 0)
        for r in rows:
            r["pct"] = round(100 * r["votes"] / votes_total, 2) if r["votes"] else None
        out[year] = {"seats": total_seats, "votes": votes_total, "parties": rows}
    return out


if __name__ == "__main__":
    data = main(sys.argv[1])
    if len(sys.argv) > 2 and sys.argv[2] == "--summary":
        for y, d in data.items():
            top = sorted(d["parties"], key=lambda r: -(r["seats"] or 0))[:5]
            print(y, d["seats"], "seats |", len(d["parties"]), "rows |", ", ".join(f'{r["party"][:22]} {r["seats"]} ({r["pct"]}%)' for r in top))
    else:
        # Keep parties that won a seat or at least 0.3% of the vote; fold the rest into one row per year.
        for y, d in data.items():
            keep, rest_votes, rest_n = [], 0, 0
            for r in d["parties"]:
                if (r["seats"] or 0) > 0 or (r["pct"] or 0) >= 0.3:
                    row = {"party": r["party"], "seats": r["seats"] or 0, "votes": int(r["votes"] or 0), "pct": r["pct"]}
                    if r["page"] != r["party"]:
                        row["page"] = r["page"]
                    if r["alliance"]:
                        row["alliance"] = r["alliance"]
                    keep.append(row)
                else:
                    rest_votes += r["votes"] or 0
                    rest_n += 1
            if rest_n:
                keep.append({"party": f"{rest_n} smaller parties", "seats": 0, "votes": int(rest_votes),
                             "pct": round(100 * rest_votes / d["votes"], 2), "small": True})
            d["parties"] = sorted(keep, key=lambda r: (-r["seats"], -(r["votes"] or 0)))
            d["votes"] = int(d["votes"])
        print("// Generated by scripts/extract_all_parties.py from Wikipedia's \"YYYY Indian general election\" pages.")
        print("// Per election: seats filled, total valid votes, and each party's seats, votes and % of votes.")
        print("// pct is computed over all valid votes listed (including NOTA where shown).")
        print("window.LS_PARTIES = {")
        for y, d in data.items():
            print(f'  "{y}": {{ "seats": {d["seats"]}, "votes": {d["votes"]}, "parties": [')
            for r in d["parties"]:
                print("    " + json.dumps(r, ensure_ascii=False) + ",")
            print("  ] },")
        print("};")
