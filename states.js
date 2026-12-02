(function () {
  "use strict";

  const M = window.MPS_ALL;
  const LS = window.LS_PARTIES;
  const YEARS = Object.keys(LS).map(Number).sort((a, b) => a - b);
  const ELECTIONS = YEARS.map((y, i) => ({ year: y, label: y === 1951 ? "1951–52" : String(y), ls: i + 1 }));
  const BINS = [[1, 1, "1"], [2, 3, "2–3"], [4, 7, "4–7"], [8, 15, "8–15"], [16, Infinity, "16+"]];

  const table = document.getElementById("heat");
  const tip = document.getElementById("heat-tip");
  const notes = document.getElementById("heat-notes");
  const card = table.closest(".card");
  const select = document.getElementById("party");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const INC = ["Indian National Congress", "Indian National Congress (R)", "Indian National Congress (Indira)"];
  // Preset selections; any single party is added below them.
  const PRESETS = [
    { id: "left", label: "CPI & CPI(M)", names: ["Communist Party of India", "Communist Party of India (Marxist)"] },
    { id: "cpi", label: "CPI", names: ["Communist Party of India"] },
    { id: "cpim", label: "CPI(M)", names: ["Communist Party of India (Marxist)"] },
    { id: "bjp", label: "BJP (with the Bharatiya Jana Sangh)", names: ["Bharatiya Janata Party", "Bharatiya Jana Sangh"] },
    { id: "inc", label: "INC", names: INC },
    { id: "janata", label: "Janata Party & Janata Dal", names: ["Janata Party", "Janata Dal"] },
  ];

  // Colour groups for the "largest party" view (same colours as the Seats page).
  const CATS = [
    { label: "Janata Party / Janata Dal", color: "var(--series-janata)", ink: "#fff", test: (n) => n === "Janata Party" || n === "Janata Dal" },
    { label: "INC", color: "var(--series-inc)", ink: "#fff", test: (n) => INC.includes(n) },
    { label: "BJP / Jana Sangh", color: "var(--series-bjp)", ink: "#191919", test: (n) => n === "Bharatiya Janata Party" || n === "Bharatiya Jana Sangh" },
    { label: "CPI", color: "var(--series-cpi)", ink: "#fff", test: (n) => n === "Communist Party of India" },
    { label: "CPI(M)", color: "var(--series-cpim)", ink: "#fff", test: (n) => n === "Communist Party of India (Marxist)" },
    { label: "Independent", color: "var(--series-ind)", ink: "#191919", test: (n) => n === "Independent" },
    { label: "Another party", color: "var(--series-other)", ink: "#191919", test: () => true },
  ];
  const cat = (n) => CATS.find((c) => c.test(n));
  const ABBR = {
    "Indian National Congress": "INC", "Indian National Congress (R)": "INC", "Indian National Congress (Indira)": "INC",
    "Communist Party of India (Marxist)": "CPI(M)", "Independent": "IND", "Janata Party": "JP", "Janata Dal": "JD",
    "Bharatiya Jana Sangh": "BJS", "Shiv Sena": "SS",
  };
  const abbr = (n) => ABBR[n] || n.replace(/\(.*?\)/g, "").split(/[\s–-]+/).filter((w) => w && !/^(of|and|the|&)$/i.test(w)).map((w) => w[0].toUpperCase()).join("").slice(0, 6);

  // Index: cells[state][ls] = [{name, constituency, party}]; general-election winners only.
  const cells = {};
  for (const e of ELECTIONS) {
    for (const [name, constituency, si, pi, by] of M.ls[e.ls] || []) {
      if (by) continue;
      const st = M.states[si];
      ((cells[st] = cells[st] || {})[e.ls] = cells[st][e.ls] || []).push({ name, constituency, party: M.parties[pi] });
    }
  }
  const stateSize = (st) => Object.values(cells[st]).reduce((a, l) => a + l.length, 0);

  // Party options: presets, then every party with at least one MP, by total MPs.
  const canon = (n) => (INC.includes(n) ? "Indian National Congress" : n);
  const totals = {};
  for (const st in cells) for (const ls in cells[st]) for (const m of cells[st][ls]) totals[canon(m.party)] = (totals[canon(m.party)] || 0) + 1;
  const singles = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  select.innerHTML = `<optgroup label="Groups">${PRESETS.map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join("")}</optgroup>
    <optgroup label="Every party (MPs across all elections)">${singles.map(([n, c]) => `<option value="p:${esc(n)}">${esc(n)} (${c})</option>`).join("")}</optgroup>`;

  function selection() {
    const v = select.value;
    if (v.startsWith("p:")) { const n = v.slice(2); return { label: n, names: n === "Indian National Congress" ? INC : [n] }; }
    return PRESETS.find((p) => p.id === v);
  }

  let view = "party";
  const bin = (n) => BINS.findIndex(([lo, hi]) => n >= lo && n <= hi) + 1;

  function render() {
    tip.hidden = true;
    for (const a of document.querySelectorAll(".subtabs a")) a.setAttribute("aria-selected", String(a.dataset.view === view));
    select.closest(".party-pick").hidden = view !== "party";
    return view === "party" ? renderParty() : renderLargest();
  }

  function renderParty() {
    const sel = selection();
    const names = new Set(sel.names);
    const multi = sel.names.length > 1;
    const mps = (st, e) => ((cells[st] || {})[e.ls] || []).filter((m) => names.has(m.party));
    const states = Object.keys(cells).map((st) => ({ st, total: ELECTIONS.reduce((a, e) => a + mps(st, e).length, 0) }))
      .filter((x) => x.total > 0).sort((a, b) => b.total - a.total || a.st.localeCompare(b.st));
    const cols = ELECTIONS.filter((e) => states.some((s) => mps(s.st, e).length));

    // Compare the lists with the official seat totals for this selection.
    const official = (e) => LS[e.year].parties.filter((p) => names.has(p.page || p.party) || (sel.names.includes("Indian National Congress") && INC.includes(p.page || p.party))).reduce((a, p) => a + p.seats, 0);
    const listed = (e) => states.reduce((a, s) => a + mps(s.st, e).length, 0);
    const mismatch = new Set(cols.filter((e) => official(e) !== listed(e)).map((e) => e.year));

    document.getElementById("grid-title").textContent = `${sel.label}: MPs elected by state`;
    document.getElementById("hint").textContent = "Darker means more MPs. Hover or tap a cell to see who was elected.";
    document.getElementById("legend").innerHTML = `<span>Fewer</span>${BINS.map(([, , l], i) => `<span class="lg"><i class="b${i + 1}"></i>${l}</span>`).join("")}<span>More MPs</span>`;
    if (!states.length) { table.innerHTML = ""; notes.innerHTML = "<p>No MPs found for this party.</p>"; return; }

    table.innerHTML = `<thead><tr><th class="state-col">State</th>${cols.map((e) => `<th title="${e.label}">${e.year}${mismatch.has(e.year) ? "<sup>*</sup>" : ""}</th>`).join("")}<th class="total-col">Total</th></tr></thead>
      <tbody>${states.map(({ st, total }) => `<tr><th class="state-col">${esc(st)}</th>${cols.map((e) => {
        const n = mps(st, e).length;
        return `<td class="cell ${n ? "b" + bin(n) : cells[st][e.ls] ? "zero" : "na"}" tabindex="0" data-state="${esc(st)}" data-ls="${e.ls}" aria-label="${esc(st)}, ${e.label}: ${n} MPs">${n || ""}</td>`;
      }).join("")}<td class="total-col">${total}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th class="state-col">MPs listed</th>${cols.map((e) => `<td>${listed(e)}</td>`).join("")}<td class="total-col"></td></tr>
      <tr><th class="state-col">Official seats</th>${cols.map((e) => `<td>${official(e)}</td>`).join("")}<td class="total-col"></td></tr></tfoot>`;
    notes.innerHTML = mismatch.size ? `<p><sup>*</sup> In ${[...mismatch].join(", ")}, the member lists don't match the official seat totals (compare the last two rows). Usual reasons: MPs who changed party during the term are listed under their later party, by-election winners aren't always marked, and some states voted after the main election (Assam and Punjab in 1985, Punjab in 1992).</p>` : "";
    bindTips((st, e) => {
      const list = mps(st, e);
      if (!list.length) return `<div class="tt-sub">No ${esc(sel.label)} MPs</div>`;
      return `<div class="tt-sub">${list.length} MP${list.length === 1 ? "" : "s"}</div><ul>${list.map((m) => `<li>${esc(m.name)} <span>${esc(m.constituency)}${multi ? " · " + esc(abbr(m.party)) : ""}</span></li>`).join("")}</ul>`;
    });
  }

  function renderLargest() {
    const states = Object.keys(cells).sort((a, b) => stateSize(b) - stateSize(a) || a.localeCompare(b));
    const top = (st, e) => {
      const list = (cells[st] || {})[e.ls];
      if (!list) return null;
      const c = {};
      for (const m of list) { const k = INC.includes(m.party) ? "Indian National Congress" : m.party; c[k] = (c[k] || 0) + 1; }
      const sorted = Object.entries(c).sort((a, b) => b[1] - a[1]);
      return { sorted, total: list.length, tie: sorted.length > 1 && sorted[0][1] === sorted[1][1] };
    };
    document.getElementById("grid-title").textContent = "Largest party in each state";
    document.getElementById("hint").textContent = "Each cell shows the party that won the most seats in that state, coloured by party group. Hover or tap for the full result.";
    document.getElementById("legend").innerHTML = CATS.map((c) => `<span class="lg"><i style="background:${c.color}"></i>${c.label}</span>`).join("") + `<span class="lg"><i class="tie-sw"></i>Tie</span>`;
    table.innerHTML = `<thead><tr><th class="state-col">State</th>${ELECTIONS.map((e) => `<th title="${e.label}">${e.year}</th>`).join("")}</tr></thead>
      <tbody>${states.map((st) => `<tr><th class="state-col">${esc(st)}</th>${ELECTIONS.map((e) => {
        const t = top(st, e);
        if (!t) return `<td class="cell na"></td>`;
        const [name] = t.sorted[0];
        const c = cat(name);
        return `<td class="cell lp${t.tie ? " tie" : ""}" tabindex="0" data-state="${esc(st)}" data-ls="${e.ls}" style="${t.tie ? "" : `background:${c.color};color:${c.ink}`}"
          aria-label="${esc(st)}, ${e.label}: ${t.tie ? "tie" : esc(name)}, ${t.sorted[0][1]} of ${t.total}">${t.tie ? "=" : esc(abbr(name))}</td>`;
      }).join("")}</tr>`).join("")}</tbody>`;
    notes.innerHTML = `<p>Abbreviations are built from party names (e.g. DMK, TDP, BSP). Hover a cell for the full names.</p>`;
    bindTips((st, e) => {
      const t = top(st, e);
      return `<div class="tt-sub">${t.total} seat${t.total === 1 ? "" : "s"}${t.tie ? " · tie for first" : ""}</div><ul class="lp-list">${t.sorted.map(([n, c]) =>
        `<li><span class="swatch sq" style="background:${cat(n).color}"></span>${esc(n)} <b>${c}</b></li>`).join("")}</ul>`;
    });
  }

  function bindTips(body) {
    for (const td of table.querySelectorAll("td.cell[data-state]")) {
      const show = () => {
        const e = ELECTIONS.find((x) => x.ls === +td.dataset.ls);
        tip.innerHTML = `<div class="tt-title">${esc(td.dataset.state)} · ${e.label}</div>${body(td.dataset.state, e)}`;
        tip.hidden = false;
        const r = td.getBoundingClientRect(), c = card.getBoundingClientRect();
        let left = r.right - c.left + 8;
        if (left + tip.offsetWidth > card.clientWidth - 8) left = r.left - c.left - tip.offsetWidth - 8;
        let top = Math.min(r.top - c.top - 8, card.clientHeight - tip.offsetHeight - 8);
        tip.style.left = Math.max(8, left) + "px";
        tip.style.top = Math.max(8, top) + "px";
      };
      td.addEventListener("mouseenter", show);
      td.addEventListener("focus", show);
      td.addEventListener("click", show);
      td.addEventListener("mouseleave", () => (tip.hidden = true));
      td.addEventListener("blur", () => (tip.hidden = true));
    }
  }

  function route() {
    view = location.hash === "#largest" ? "largest" : "party";
    render();
  }
  select.addEventListener("change", render);
  window.addEventListener("hashchange", route);
  route();
})();
