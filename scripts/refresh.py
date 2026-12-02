"""Weekly refresh: re-read Wikipedia's current-member and ministry pages, rebuild data/current.js, and report changes.

Usage: python3 scripts/refresh.py [workdir]
- Downloads (rendered HTML) the 18th Lok Sabha list, the current Rajya Sabha list and the Third Modi ministry page.
- Rebuilds data/current.js (scripts/extract_current.py) and compares it with the previous version.
- Writes a Markdown report (<workdir>/refresh_report.md) and proposed timeline entries (<workdir>/proposed_changes.json).
It does not commit or publish anything: changes are reviewed first.
"""
import datetime as dt
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

UA = "LokSabhaSeatsViz/0.1 (educational static site)"
PAGES = ["List_of_members_of_the_18th_Lok_Sabha", "List_of_current_members_of_the_Rajya_Sabha", "Third_Modi_ministry"]


def fetch(title, dest):
    url = f"https://en.wikipedia.org/w/index.php?title={title}&action=render"
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as r:
                open(dest, "wb").write(r.read())
                return
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 0) or 10 * 2 ** attempt)


def load(path):
    t = open(path, encoding="utf-8").read()
    return json.loads(t[t.index("{"):t.rindex("}") + 1])


def main(work):
    pages = os.path.join(work, "pages")
    os.makedirs(pages, exist_ok=True)
    for p in PAGES:
        fetch(p, os.path.join(pages, p + ".html"))
        time.sleep(2)
    old = load("data/current.js")
    today = f"{dt.date.today().day} {dt.date.today():%B %Y}"
    new_js = subprocess.run([sys.executable, "scripts/extract_current.py", pages, today],
                            capture_output=True, text=True, check=True).stdout
    open("data/current.js", "w", encoding="utf-8").write(new_js)
    new = load("data/current.js")

    lines, proposals = [f"# Weekly refresh: {today}", ""], []

    def section(title, items):
        lines.append(f"## {title}")
        lines.extend(f"- {x}" for x in items) if items else lines.append("- No changes")
        lines.append("")

    # Lok Sabha, by constituency
    o = {m["constituency"]: m for m in old["lokSabha"]}
    n = {m["constituency"]: m for m in new["lokSabha"]}
    ls = []
    for c in sorted(set(o) | set(n)):
        a, b = o.get(c), n.get(c)
        if a and not b:
            ls.append(f"{a['name']} ({a['party']}) is no longer listed for {c}")
            proposals.append({"kind": "Lok Sabha", "title": f"{c} seat changes",
                              "text": f"{a['name']} ({a['party']}) is no longer listed as MP for {c}. Check the reason before publishing."})
        elif b and not a:
            ls.append(f"{b['name']} ({b['party']}) is now MP for {c}, {b['state']}" + (f" ({b['note']})" if b["note"] else ""))
            proposals.append({"kind": "Lok Sabha", "title": f"{c} by-election",
                              "text": f"{b['name']} ({b['party']}) was elected MP for {c} in {b['state']}."})
        elif a["name"] != b["name"]:
            ls.append(f"{c}: {a['name']} ({a['party']}) -> {b['name']} ({b['party']})")
            proposals.append({"kind": "Lok Sabha", "title": f"{c} by-election",
                              "text": f"{b['name']} ({b['party']}) replaced {a['name']} ({a['party']}) as MP for {c}."})
        elif a["party"] != b["party"]:
            ls.append(f"{b['name']} ({c}) is now listed under {b['party']} (was {a['party']})")
            proposals.append({"kind": "Party", "title": f"{b['name']} listed under a new party",
                              "text": f"{b['name']}, MP for {c}, is now listed under {b['party']} (previously {a['party']})."})
    vac_o = {v["constituency"] for v in old["vacant"]}
    vac_n = {v["constituency"] for v in new["vacant"]}
    ls += [f"New vacancy: {v}" for v in sorted(vac_n - vac_o)] + [f"Vacancy filled or removed: {v}" for v in sorted(vac_o - vac_n)]
    section(f"Lok Sabha ({len(old['lokSabha'])} -> {len(new['lokSabha'])} members)", ls)

    # Rajya Sabha, by name
    o = {m["name"]: m for m in old["rajyaSabha"]}
    n = {m["name"]: m for m in new["rajyaSabha"]}
    rs = [f"Left: {k} ({o[k]['party']}, {o[k]['state']})" for k in sorted(set(o) - set(n))]
    for k in sorted(set(n) - set(o)):
        rs.append(f"Joined: {k} ({n[k]['party']}, {n[k]['state']}, term {n[k]['start']} – {n[k]['end']})")
        proposals.append({"kind": "Rajya Sabha", "title": f"{k} joins the Rajya Sabha",
                          "text": f"{k} ({n[k]['party']}) began a term from {n[k]['state']} on {n[k]['start']}."})
    for k in sorted(set(o) & set(n)):
        if o[k]["party"] != n[k]["party"]:
            rs.append(f"{k} is now listed under {n[k]['party']} (was {o[k]['party']})")
            proposals.append({"kind": "Party", "title": f"{k} listed under a new party",
                              "text": f"{k}, Rajya Sabha member from {n[k]['state']}, is now listed under {n[k]['party']} (previously {o[k]['party']})."})
    section(f"Rajya Sabha ({len(old['rajyaSabha'])} -> {len(new['rajyaSabha'])} members)", rs)

    # Ministers, by name
    o = {m["name"]: m for m in old["ministers"]}
    n = {m["name"]: m for m in new["ministers"]}
    mi = [f"No longer a minister: {k} ({o[k]['rank']})" for k in sorted(set(o) - set(n))]
    mi += [f"New minister: {k} ({n[k]['rank']}: {'; '.join(n[k]['portfolios'])})" for k in sorted(set(n) - set(o))]
    for k in sorted(set(o) & set(n)):
        if o[k]["rank"] != n[k]["rank"] or o[k]["portfolios"] != n[k]["portfolios"]:
            mi.append(f"{k}: {o[k]['rank']} / {'; '.join(o[k]['portfolios'])} -> {n[k]['rank']} / {'; '.join(n[k]['portfolios'])}")
    if mi:
        proposals.append({"kind": "Government", "title": "Changes in the Council of Ministers", "text": "; ".join(mi)[:600]})
    section(f"Council of Ministers ({len(old['ministers'])} -> {len(new['ministers'])})", mi)

    report = "\n".join(lines)
    open(os.path.join(work, "refresh_report.md"), "w").write(report)
    json.dump(proposals, open(os.path.join(work, "proposed_changes.json"), "w"), indent=1, ensure_ascii=False)
    print(report)
    print(f"\n{len(proposals)} proposed timeline entries in {os.path.join(work, 'proposed_changes.json')}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(prefix="refresh-"))
