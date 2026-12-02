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
  const PHOTOS = window.PHOTOS || {};
  const initials = (n) => n.replace(/\(.*?\)/g, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  function photo(m, size = 36) {
    const ph = m.page && PHOTOS[m.page];
    if (!ph) return `<span class="avatar none" style="width:${size}px;height:${size}px" aria-hidden="true">${esc(initials(m.name))}</span>`;
    const [src, file, author, lic] = ph;
    const credit = `Photo${author ? ": " + author : ""}${lic ? " (" + lic + ")" : ""}, via Wikimedia Commons. Click for details.`;
    return `<a class="avatar" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}" target="_blank" rel="noopener" title="${esc(credit)}">
      <img src="${esc(src)}" alt="" loading="lazy" width="${size}" height="${size}" style="width:${size}px;height:${size}px"></a>`;
  }
  const party = (p) => `<span class="pty"><span class="swatch" style="background:${color(p)}"></span>${esc(p || "—")}</span>`;

  const VIEWS = {
    ls: {
      rows: C.lokSabha, stateKey: "state",
      cols: [["", "photo"], ["Name", "name"], ["Constituency", "constituency"], ["State", "state"], ["Party", "party"]],
      cell: (m, k) => k === "photo" ? photo(m) : (k === "party" ? party(m.party) : k === "name" ? `${esc(m.name)}${m.note ? ` <span class="tag">by-election</span>` : ""}` : esc(m[k])),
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
      cols: [["", "photo"], ["Name", "name"], ["State", "state"], ["Party", "party"], ["Term", "term"]],
      cell: (m, k) => k === "photo" ? photo(m) : (k === "party" ? party(m.party) : k === "term" ? `${esc(m.start)} – ${esc(m.end)}` : esc(m[k])),
      search: (m) => `${m.name} ${m.state} ${m.party}`,
      summary: () => tiles(C.rajyaSabha, 245, `${C.rajyaSabha.length} members of 245 seats, including 12 nominated by the President`),
      notes: () => `<p>Rajya Sabha members are elected by state legislators for six-year terms (about a third retire every two years); "Nominated" members are chosen by the President.</p>`,
    },
    ministers: {
      rows: C.ministers, stateKey: null,
      cols: [["", "photo"], ["Name", "name"], ["Rank", "rank"], ["Portfolio", "portfolios"], ["Party", "party"], ["House", "house"]],
      cell: (m, k) => k === "photo" ? photo(m) : k === "party" ? party(m.party)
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

  const HOUSE = { ls: "Lok Sabha", rs: "Rajya Sabha", ministers: "Council of Ministers" };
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
    let empty = "";
    if (!rows.length) {
      const where = term ? Object.entries(VIEWS).filter(([id, o]) => id !== view && o.rows.some((m) => o.search(m).toLowerCase().includes(term))).map(([id]) => `<a href="#${id}">${HOUSE[id]}</a>`) : [];
      empty = `<tr><td colspan="${v.cols.length}" class="empty">${term ? `No one matching “${esc(q.value.trim())}” in the ${HOUSE[view]}${fState.value || fParty.value ? " with these filters" : ""}.` : "No members with these filters."}${where.length ? ` Found in the ${where.join(" and the ")}.` : term ? " They are not part of the current Lok Sabha or Rajya Sabha, or a minister." : ""}</td></tr>`;
    }
    table.innerHTML = `<thead><tr>${v.cols.map(([label, k]) => k === "photo" ? `<th class="ph"><span class="sr">Photo</span></th>` : `<th><button type="button" data-k="${k}" class="${sortKey === k ? (sortDir > 0 ? "asc" : "desc") : ""}">${label}</button></th>`).join("")}</tr></thead>
      <tbody>${rows.map((m) => `<tr>${v.cols.map(([, k]) => `<td${k === "photo" ? ' class="ph"' : ""}>${v.cell(m, k)}</td>`).join("")}</tr>`).join("")}${empty}</tbody>`;
    count.textContent = `${rows.length} of ${v.rows.length}`;
    for (const b of table.querySelectorAll("th button")) {
      b.addEventListener("click", () => {
        if (sortKey === b.dataset.k) sortDir = -sortDir; else { sortKey = b.dataset.k; sortDir = 1; }
        render();
      });
    }
  }

  const genderView = document.getElementById("gender-view");
  // The "Women & gender" tab appears only once its data file is published.
  const genderTab = document.querySelector('.subtabs a[data-view="gender"]');
  if (!window.GENDER && genderTab) genderTab.hidden = true;
  function route() {
    const h = location.hash.slice(1);
    for (const a of document.querySelectorAll(".subtabs a")) a.setAttribute("aria-selected", String(a.dataset.view === (h === "gender" ? "gender" : (["ls", "rs", "ministers"].includes(h) ? h : "ls"))));
    const isGender = h === "gender" && !!window.GENDER;
    genderView.hidden = !isGender;
    for (const el of [summary, document.querySelector(".filters"), document.querySelector(".table-wrap"), notes]) el.hidden = isGender;
    if (isGender) { window.renderGender(genderView); return; }
    view = ["ls", "rs", "ministers"].includes(h) ? h : "ls";
    q.value = ""; sortKey = null; sortDir = 1;
    summary.innerHTML = VIEWS[view].summary();
    notes.innerHTML = VIEWS[view].notes();
    options();
    render();
  }

  // ---------- "Who's in Parliament?" search across all three lists ----------
  const fold = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  const people = new Map(); // one entry per person (an MP can also be a minister)
  const keyOf = (m) => m.page || fold(m.name);
  const add = (m, role) => {
    const k = keyOf(m);
    const p = people.get(k) || { name: m.name, page: m.page, party: m.party, roles: [] };
    p.roles.push(role);
    people.set(k, p);
  };
  C.lokSabha.forEach((m) => add(m, { house: "Lok Sabha", text: `MP for ${m.constituency}, ${m.state}${m.note ? " (by-election)" : ""}` }));
  C.rajyaSabha.forEach((m) => add(m, { house: "Rajya Sabha", text: m.state === "Nominated" ? "Nominated member" : `Member from ${m.state}, term ${m.start} – ${m.end}` }));
  // A minister joins the card of the MP in the same seat (their articles can be titled differently, e.g. "J. P. Nadda").
  const surname = (n) => fold(n).split(" ").pop();
  C.ministers.forEach((m) => {
    const same = m.house === "Lok Sabha" ? C.lokSabha.find((x) => x.constituency === m.seat && surname(x.name) === surname(m.name))
      : m.house === "Rajya Sabha" ? C.rajyaSabha.find((x) => x.state === m.seat && surname(x.name) === surname(m.name)) : null;
    const role = { house: "Minister", text: `${m.rank}: ${m.portfolios.join("; ")}` };
    if (same) { people.get(keyOf(same)).roles.push(role); if (!people.get(keyOf(same)).page && m.page) people.get(keyOf(same)).page = m.page; }
    else add(m, role);
  });
  const index = [...people.values()].map((p) => ({ p, words: fold(`${p.name} ${p.page || ""}`).split(" ") }));

  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

  const who = document.getElementById("who"), whoOut = document.getElementById("who-results");
  function card(p) {
    return `<div class="who-card">${photo(p, 56)}<div><b>${esc(p.name)}</b> ${party(p.party)}
      <ul>${p.roles.map((r) => `<li><span class="role ${r.house === "Minister" ? "min" : ""}">${r.house}</span> ${esc(r.text)}</li>`).join("")}</ul></div></div>`;
  }
  function searchWho() {
    const qq = fold(who.value);
    if (qq.length < 2) { whoOut.innerHTML = ""; return; }
    const qt = qq.split(" ");
    const hits = index.filter(({ words }) => qt.every((t) => words.some((w) => w.startsWith(t)))).map((x) => x.p);
    if (hits.length) {
      whoOut.innerHTML = `<p class="who-yes">✓ ${hits.length === 1 ? "Found" : `${hits.length} people found`} in the current Parliament${hits.length > 12 ? " (showing 12; type more of the name)" : ""}:</p>` + hits.slice(0, 12).map(card).join("");
      return;
    }
    // Not found: suggest close spellings.
    const scored = index.map(({ p, words }) => {
      const full = fold(p.name);
      const best = Math.max(sim(qq, full), ...qt.map((t) => Math.max(...words.map((w) => sim(t, w)))) .map((x) => x * (qt.length === 1 ? 1 : 0.9)));
      return { p, s: best };
    }).filter((x) => x.s >= 0.72).sort((a, b) => b.s - a.s).slice(0, 4);
    whoOut.innerHTML = `<p class="who-no">✗ No one named “${esc(who.value.trim())}” is part of the current Lok Sabha or Rajya Sabha, or the Council of Ministers.</p>`
      + (scored.length ? `<p class="hint">Did you mean: ${scored.map(({ p }) => `<button type="button" class="link-btn suggest" data-name="${esc(p.name)}">${esc(p.name)}</button>`).join(", ")}?</p>` : "");
    for (const b of whoOut.querySelectorAll(".suggest")) b.addEventListener("click", () => { who.value = b.dataset.name; searchWho(); });
  }
  who.addEventListener("input", searchWho);

  q.addEventListener("input", render);
  fState.addEventListener("change", render);
  fParty.addEventListener("change", render);
  window.addEventListener("hashchange", route);
  route();
})();
