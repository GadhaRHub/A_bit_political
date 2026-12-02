(function () {
  "use strict";

  const C = window.CURRENT;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const table = document.getElementById("list");
  const q = document.getElementById("q");
  const fState = document.getElementById("f-state");
  const fParty = document.getElementById("f-party");
  const count = document.getElementById("count");
  const summary = document.getElementById("summary");
  const notes = document.getElementById("notes");
  document.getElementById("asof").textContent = `As listed on Wikipedia on ${C.asOf}: the sitting Lok Sabha (elected 2024), the Rajya Sabha, and the Union Council of Ministers.`;

  // Party colours, as on the rest of the site.
  const COLORS = [
    [/^Bharatiya Janata Party$/, "var(--series-bjp)"],
    [/^Indian National Congress/, "var(--series-inc)"],
    [/^Communist Party of India \(Marxist\)$/, "var(--series-cpim)"],
    [/^Communist Party of India$/, "var(--series-cpi)"],
    [/^Independent$/, "var(--series-ind)"],
  ];
  const color = (p) => (COLORS.find(([re]) => re.test(p)) || [null, "var(--series-other)"])[1];
  const party = (p) => `<span class="pty"><span class="swatch" style="background:${color(p)}"></span>${esc(p || "—")}</span>`;

  const VIEWS = {
    ls: {
      rows: C.lokSabha, stateKey: "state",
      cols: [["Name", "name"], ["Constituency", "constituency"], ["State", "state"], ["Party", "party"]],
      cell: (m, k) => (k === "party" ? party(m.party) : k === "name" ? `${esc(m.name)}${m.note ? ` <span class="tag">by-election</span>` : ""}` : esc(m[k])),
      search: (m) => `${m.name} ${m.constituency} ${m.state} ${m.party}`,
      summary: () => tiles(C.lokSabha, 543, `${C.lokSabha.length} sitting members, ${C.vacant.filter((v) => !v.conflict).length} vacant seats`),
      notes: () => {
        const vac = C.vacant.filter((v) => !v.conflict).map((v) => `${esc(v.constituency)} (${esc(v.state)})`).join(", ");
        const conf = C.vacant.filter((v) => v.conflict).map((v) => esc(v.constituency)).join(", ");
        return `<p><b>Vacant seats:</b> ${vac || "none"}.${conf ? ` Wikipedia also lists ${conf} as vacant while still naming a sitting member, who is shown here.` : ""} Members marked <span class="tag">by-election</span> won their seat after the 2024 general election.</p>`;
      },
    },
    rs: {
      rows: C.rajyaSabha, stateKey: "state",
      cols: [["Name", "name"], ["State", "state"], ["Party", "party"], ["Term", "term"]],
      cell: (m, k) => (k === "party" ? party(m.party) : k === "term" ? `${esc(m.start)} – ${esc(m.end)}` : esc(m[k])),
      search: (m) => `${m.name} ${m.state} ${m.party}`,
      summary: () => tiles(C.rajyaSabha, 245, `${C.rajyaSabha.length} members of 245 seats, including 12 nominated by the President`),
      notes: () => `<p>Rajya Sabha members are elected by state legislators for six-year terms (about a third retire every two years); "Nominated" members are chosen by the President.</p>`,
    },
    ministers: {
      rows: C.ministers, stateKey: null,
      cols: [["Name", "name"], ["Rank", "rank"], ["Portfolio", "portfolios"], ["Party", "party"], ["House", "house"]],
      cell: (m, k) => k === "party" ? party(m.party)
        : k === "portfolios" ? `<ul class="ports">${m.portfolios.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`
        : k === "house" ? (m.house ? `${esc(m.house)}<br><span class="muted">${esc(m.seat)}</span>` : "—")
        : k === "rank" ? `<span class="rank r${["Cabinet Minister", "Minister of State (Independent Charge)", "Minister of State"].indexOf(m.rank)}">${esc(m.rank)}</span>`
        : esc(m[k]),
      search: (m) => `${m.name} ${m.rank} ${m.portfolios.join(" ")} ${m.party} ${m.house} ${m.seat}`,
      summary: () => {
        const by = (r) => C.ministers.filter((m) => m.rank === r).length;
        const ls = C.ministers.filter((m) => m.house === "Lok Sabha").length, rs = C.ministers.filter((m) => m.house === "Rajya Sabha").length;
        return `<div class="tiles"><div><b>${C.ministers.length}</b><span>ministers in all</span></div>
          <div><b>${by("Cabinet Minister")}</b><span>Cabinet Ministers, including the Prime Minister</span></div>
          <div><b>${by("Minister of State (Independent Charge)")}</b><span>Ministers of State (Independent Charge)</span></div>
          <div><b>${by("Minister of State")}</b><span>Ministers of State</span></div>
          <div><b>${ls} / ${rs}</b><span>from the Lok Sabha / Rajya Sabha</span></div></div>`;
      },
      notes: () => `<p>Cabinet Ministers head ministries; Ministers of State (Independent Charge) run a ministry or department on their own; Ministers of State assist a Cabinet Minister. Someone who holds more than one rank is listed once, under the higher rank, with all portfolios.</p>`,
    },
  };

  function tiles(rows, seats, line) {
    const by = {};
    for (const m of rows) by[m.party] = (by[m.party] || 0) + 1;
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const shown = top.slice(0, 8), rest = top.slice(8).reduce((a, [, n]) => a + n, 0);
    return `<p class="line">${line}.</p><div class="bar" role="img" aria-label="Members by party">${shown.map(([p, n]) =>
      `<span style="flex:${n};background:${color(p)}" title="${esc(p)}: ${n}"></span>`).join("")}${rest ? `<span style="flex:${rest};background:var(--series-other)" title="Other parties: ${rest}"></span>` : ""}</div>
      <ul class="legend legend-wrap">${shown.map(([p, n]) => `<li><span class="swatch" style="background:${color(p)}"></span>${esc(p)} <b>${n}</b></li>`).join("")}${rest ? `<li><span class="swatch" style="background:var(--series-other)"></span>${top.length - 8} other parties <b>${rest}</b></li>` : ""}</ul>`;
  }

  let view = "ls", sortKey = null, sortDir = 1;

  function options() {
    const v = VIEWS[view];
    fState.hidden = !v.stateKey;
    if (v.stateKey) {
      const states = [...new Set(v.rows.map((m) => m[v.stateKey]))].sort();
      fState.innerHTML = `<option value="">All states</option>` + states.map((s) => `<option>${esc(s)}</option>`).join("");
    }
    const by = {};
    for (const m of v.rows) by[m.party] = (by[m.party] || 0) + 1;
    fParty.innerHTML = `<option value="">All parties</option>` + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<option value="${esc(p)}">${esc(p)} (${n})</option>`).join("");
  }

  function render() {
    const v = VIEWS[view];
    const term = q.value.trim().toLowerCase();
    let rows = v.rows.filter((m) => (!term || v.search(m).toLowerCase().includes(term))
      && (!fState.value || !v.stateKey || m[v.stateKey] === fState.value) && (!fParty.value || m.party === fParty.value));
    if (sortKey) {
      rows = rows.slice().sort((a, b) => String(a[sortKey] || "").localeCompare(String(b[sortKey] || "")) * sortDir);
    }
    table.innerHTML = `<thead><tr>${v.cols.map(([label, k]) => `<th><button type="button" data-k="${k}" class="${sortKey === k ? (sortDir > 0 ? "asc" : "desc") : ""}">${label}</button></th>`).join("")}</tr></thead>
      <tbody>${rows.map((m) => `<tr>${v.cols.map(([, k]) => `<td>${v.cell(m, k)}</td>`).join("")}</tr>`).join("")}</tbody>`;
    count.textContent = `${rows.length} of ${v.rows.length}`;
    for (const b of table.querySelectorAll("th button")) {
      b.addEventListener("click", () => {
        if (sortKey === b.dataset.k) sortDir = -sortDir; else { sortKey = b.dataset.k; sortDir = 1; }
        render();
      });
    }
  }

  function route() {
    view = ["ls", "rs", "ministers"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "ls";
    for (const a of document.querySelectorAll(".subtabs a")) a.setAttribute("aria-selected", String(a.dataset.view === view));
    q.value = ""; sortKey = null; sortDir = 1;
    summary.innerHTML = VIEWS[view].summary();
    notes.innerHTML = VIEWS[view].notes();
    options();
    render();
  }

  q.addEventListener("input", render);
  fState.addEventListener("change", render);
  fParty.addEventListener("change", render);
  window.addEventListener("hashchange", route);
  route();
})();
