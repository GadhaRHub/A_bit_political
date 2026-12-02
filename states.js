(function () {
  "use strict";

  const RESULTS = window.LOK_SABHA;
  const MPS = window.LOK_SABHA_MPS;
  const PARTIES = ["CPI", "CPI(M)"];
  // Only pure renames are merged; historical states keep their own rows.
  const RENAME = { "Madras": "Madras State", "Orissa": "Odisha", "Travancore Cochin": "Travancore–Cochin" };
  // Bins for the sequential colour scale (CSS classes b1..b5).
  const BINS = [[1, 1, "1"], [2, 3, "2–3"], [4, 7, "4–7"], [8, 15, "8–15"], [16, Infinity, "16+"]];

  const table = document.getElementById("heat");
  const tip = document.getElementById("heat-tip");
  const notes = document.getElementById("heat-notes");
  const card = table.closest(".card");

  // Elections (columns): union of both parties' election years.
  const elections = [];
  for (const p of PARTIES) for (const r of RESULTS[p]) {
    if (!elections.some((e) => e.year === r.year)) elections.push({ year: r.year, label: r.label, ls: r.lokSabha });
  }
  elections.sort((a, b) => a.year - b.year);

  // cells[state][ls][party] = [mp, ...]
  const cells = {};
  for (const p of PARTIES) {
    for (const ls in MPS[p]) {
      for (const m of MPS[p][ls]) {
        if (m.byElection) continue;
        const st = RENAME[m.state] || m.state;
        ((cells[st] = cells[st] || {})[ls] = cells[st][ls] || { CPI: [], "CPI(M)": [] })[p].push(m);
      }
    }
  }

  let mode = "both";
  const partiesFor = () => (mode === "both" ? PARTIES : [mode]);
  const existed = (p, e) => RESULTS[p].some((r) => r.year === e.year);
  const mpsAt = (st, e) => {
    const c = (cells[st] || {})[e.ls];
    return c ? partiesFor().flatMap((p) => c[p].map((m) => ({ ...m, party: p }))) : [];
  };
  const bin = (n) => BINS.findIndex(([lo, hi]) => n >= lo && n <= hi) + 1;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render() {
    const parties = partiesFor();
    const cols = elections.filter((e) => parties.some((p) => existed(p, e)));
    const states = Object.keys(cells)
      .map((st) => ({ st, total: cols.reduce((a, e) => a + mpsAt(st, e).length, 0) }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total || a.st.localeCompare(b.st));

    // Columns where the MP list total differs from the official seat total.
    const mismatch = new Set();
    for (const e of cols) {
      for (const p of parties) {
        const r = RESULTS[p].find((x) => x.year === e.year);
        if (!r) continue;
        const listed = states.reduce((a, s) => a + mpsAt(s.st, e).filter((m) => m.party === p).length, 0);
        if (listed !== r.won) mismatch.add(e.year);
      }
    }

    const head = `<thead><tr><th scope="col" class="state-col">State</th>${cols.map((e) =>
      `<th scope="col" title="${e.label} general election">${e.year}${mismatch.has(e.year) ? "<sup>*</sup>" : ""}</th>`).join("")}<th scope="col" class="total-col">Total</th></tr></thead>`;

    const body = states.map(({ st, total }) => {
      const tds = cols.map((e) => {
        const n = mpsAt(st, e).length;
        const absent = parties.every((p) => !existed(p, e));
        return `<td class="cell ${n ? "b" + bin(n) : absent ? "na" : "zero"}" tabindex="0" data-state="${esc(st)}" data-year="${e.year}"
          aria-label="${esc(st)}, ${e.label}: ${n} MP${n === 1 ? "" : "s"}">${n || ""}</td>`;
      }).join("");
      return `<tr><th scope="row" class="state-col">${esc(st)}</th>${tds}<td class="total-col">${total}</td></tr>`;
    }).join("");

    const official = cols.map((e) => parties.reduce((a, p) => {
      const r = RESULTS[p].find((x) => x.year === e.year);
      return a + (r ? r.won : 0);
    }, 0));
    const listedTotals = cols.map((e) => states.reduce((a, s) => a + mpsAt(s.st, e).length, 0));
    const foot = `<tfoot>
      <tr><th scope="row" class="state-col">MPs listed</th>${listedTotals.map((n) => `<td>${n}</td>`).join("")}<td class="total-col">${listedTotals.reduce((a, b) => a + b, 0)}</td></tr>
      <tr><th scope="row" class="state-col">Official seats</th>${official.map((n) => `<td>${n}</td>`).join("")}<td class="total-col">${official.reduce((a, b) => a + b, 0)}</td></tr>
    </tfoot>`;

    table.innerHTML = head + `<tbody>${body}</tbody>` + foot;
    table.setAttribute("aria-label", `MPs elected by state: ${mode === "both" ? "CPI and CPI(M)" : mode}`);

    notes.innerHTML = mismatch.size
      ? `<p><sup>*</sup> In ${[...mismatch].join(", ")}, the Wikipedia member lists don't add up to the official seat totals, so those columns may be missing an MP or include one extra. Compare the last two rows.</p>`
      : "";

    for (const td of table.querySelectorAll("td.cell")) {
      td.addEventListener("mouseenter", () => showTip(td));
      td.addEventListener("focus", () => showTip(td));
      td.addEventListener("click", () => showTip(td));
      td.addEventListener("mouseleave", hideTip);
      td.addEventListener("blur", hideTip);
    }
  }

  function showTip(td) {
    const st = td.dataset.state;
    const e = elections.find((x) => x.year === +td.dataset.year);
    const list = mpsAt(st, e);
    const parties = partiesFor();
    let html = `<div class="tt-title">${esc(st)} · ${e.label}</div>`;
    if (parties.every((p) => !existed(p, e))) {
      html += `<div class="tt-sub">The CPI(M) was formed in 1964.</div>`;
    } else if (!list.length) {
      html += `<div class="tt-sub">No ${mode === "both" ? "CPI or CPI(M)" : mode} MPs</div>`;
    } else {
      html += `<div class="tt-sub">${list.length} MP${list.length === 1 ? "" : "s"}</div><ul>${list.map((m) =>
        `<li>${esc(m.name)} <span>${esc(m.constituency)}${parties.length > 1 ? ` · ${m.party}` : ""}</span></li>`).join("")}</ul>`;
    }
    tip.innerHTML = html;
    tip.hidden = false;
    const r = td.getBoundingClientRect(), c = card.getBoundingClientRect();
    let left = r.right - c.left + 8;
    if (left + tip.offsetWidth > card.clientWidth - 8) left = r.left - c.left - tip.offsetWidth - 8;
    let top = r.top - c.top - 8;
    top = Math.min(top, card.clientHeight - tip.offsetHeight - 8);
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { tip.hidden = true; }

  // Legend
  document.querySelector(".heat-legend").innerHTML =
    `<span>Fewer</span>${BINS.map(([, , label], i) => `<span class="lg"><i class="b${i + 1}"></i>${label}</span>`).join("")}<span>More MPs</span>`;

  // Party switch
  for (const b of document.querySelectorAll(".segmented button")) {
    b.addEventListener("click", () => {
      mode = b.dataset.party;
      for (const o of document.querySelectorAll(".segmented button")) o.setAttribute("aria-pressed", String(o === b));
      hideTip();
      render();
    });
  }

  render();
})();
