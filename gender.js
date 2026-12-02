// "Women & gender" view on the Members page. Uses data/gender.js (window.GENDER) and data/current.js.
window.renderGender = function (host) {
  "use strict";
  const G = window.GENDER;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  if (!G) {
    host.innerHTML = `<p class="estimate">The gender data file didn't load. Please refresh the page (Ctrl+Shift+R clears an old cached copy).</p>`;
    return;
  }
  const CATS = [["female", "Women", "var(--g-female)"], ["male", "Men", "var(--g-male)"], ["transgender", "Transgender", "var(--g-trans)"], ["other", "Other", "var(--g-trans)"], ["unknown", "Not recorded", "var(--g-unknown)"]];

  function split(title, c) {
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    const known = total - c.unknown;
    const pct = (n) => (total ? ((100 * n) / total).toFixed(1) : "0");
    return `<div class="gsplit"><h3>${title} <span>${total} members</span></h3>
      <div class="gbar" role="img" aria-label="${title}: ${CATS.filter(([k]) => c[k]).map(([k, l]) => `${l} ${c[k]}`).join(", ")}">${CATS.filter(([k]) => c[k]).map(([k, l, col]) =>
        `<span style="flex:${c[k]};background:${col}" title="${l}: ${c[k]}"></span>`).join("")}</div>
      <ul class="legend legend-wrap">${CATS.filter(([k]) => c[k] || k === "transgender").map(([k, l, col]) =>
        `<li><span class="swatch" style="background:${col}"></span>${l} <b>${c[k] || 0}</b> <span class="muted">(${pct(c[k] || 0)}%)</span></li>`).join("")}</ul>
      ${c.unknown ? `<p class="muted small">${c.unknown} member${c.unknown === 1 ? " has" : "s have"} no gender recorded on Wikidata (or no Wikipedia article); women are ${(100 * c.female / known).toFixed(1)}% of those with a record.</p>` : ""}</div>`;
  }

  // Series for the chart: % women. Official figures where they exist; today's split is computed from the member lists.
  const total = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  const comp = Object.fromEntries(G.lokSabhaHistory.map((r) => [r.year === 1951 ? 1952 : r.year, r]));
  const lsNow = G.current.lokSabha, rsNow = G.current.rajyaSabha;
  const lsPts = G.lokSabhaOfficial.map((r) => ({ year: r.year, label: String(r.year), value: r.pct, n: r.women, official: true }))
    .concat([{ year: 2026, label: `${G.asOf} (computed)`, value: (100 * lsNow.female) / total(lsNow), n: lsNow.female, computed: true }]);
  const rsPts = G.rajyaSabhaOfficial.map((r) => ({ year: r.year, label: String(r.year), value: r.pct, n: r.women, official: true }))
    .concat([{ year: 2026, label: `${G.asOf} (computed)`, value: (100 * rsNow.female) / total(rsNow), n: rsNow.female, computed: true }]);

  host.innerHTML = `
    <h2 class="gh">Who sits in Parliament today</h2>
    <p class="muted">Gender as recorded on Wikidata for each member's Wikipedia article, as of ${esc(G.asOf)}.</p>
    <div class="gsplits">${split("Lok Sabha", G.current.lokSabha)}${split("Rajya Sabha", G.current.rajyaSabha)}${split("Council of Ministers", G.current.ministers)}</div>
    <h2 class="gh">Women in Parliament since 1952</h2>
    <p class="muted">Share of members who are women. The dotted line is one-third, the share the Women's Reservation Act (106th Amendment, 2023) will reserve in the Lok Sabha once it takes effect after delimitation.</p>
    <ul class="legend legend-wrap"><li><span class="lg-line" style="border-color:var(--g-ls)"></span>Lok Sabha (official, each general election)</li>
      <li><span class="lg-line dash" style="border-color:var(--g-rs)"></span>Rajya Sabha (official, 1952–2019)</li>
      <li><span class="lg-dot"></span>Today (computed from the member lists)</li></ul>
    <div class="gchart"></div><div class="tooltip gtip" hidden></div>
    <details class="gdetails"><summary>Show the numbers, and how they compare with published figures</summary>
      <table class="gtable"><thead><tr><th>Lok Sabha</th><th>Women</th><th>Share</th><th>Source</th><th>Our count</th></tr></thead>
      <tbody>${lsPts.map((p) => { const c = comp[p.year]; const cov = c && c.unknown <= 2;
        return `<tr><td>${esc(p.label)}</td><td>${p.n}</td><td>${p.value.toFixed(1)}%</td><td>${p.official ? "Election Commission" : "Computed from today's members"}</td><td>${p.official ? (cov ? c.female : `<span class="muted">${c ? c.unknown + " not recorded" : "—"}</span>`) : "—"}</td></tr>`; }).join("")}</tbody></table>
      <table class="gtable"><thead><tr><th>Rajya Sabha</th><th>Women</th><th>Share</th><th>Source</th></tr></thead>
      <tbody>${rsPts.map((p) => `<tr><td>${esc(p.label)}</td><td>${p.n}</td><td>${p.value.toFixed(1)}%</td><td>${p.official ? "Rajya Sabha Secretariat" : "Computed from today's members"}</td></tr>`).join("")}</tbody></table>
      <p class="muted small">Lok Sabha: women elected at each general election, from the Election Commission of India's <a href="https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page137.html" target="_blank" rel="noopener">Atlas 2024, Annexure II</a> (1971–2024) and its <a href="https://static.pib.gov.in/WriteReadData/userfiles/GE2024/files/basic-html/page112.html" target="_blank" rel="noopener">General Election 2024 book</a> (1957). Published figures for 1952, 1962 and 1967 disagree between sources, so they are left out. "Our count" is computed from Wikipedia's member list for that Lok Sabha and Wikidata gender records, shown only where nearly every member has a record (before 2004, many MPs have no Wikipedia article). Six wrong Wikidata records for current MPs are corrected by hand. Rajya Sabha 1952–2019: "Rajya Sabha: The Journey Since 1952" (Rajya Sabha Secretariat, 2019), with vacant seats excluded. Today's figures are computed from the current member lists, so they include by-election winners.</p>
    </details>`;

  // Chart
  const box = host.querySelector(".gchart"), tip = host.querySelector(".gtip"), card = host.closest(".card");
  const SVG = "http://www.w3.org/2000/svg";
  const el = (n, a, p, t) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; if (p) p.appendChild(e); return e; };
  const W = Math.max(box.clientWidth, 340), H = W < 560 ? 280 : 340, m = { top: 16, right: W < 560 ? 86 : 120, bottom: 28, left: 40 };
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom, yMax = 35;
  const x = (yr) => m.left + ((yr - 1950) / (2027 - 1950)) * iw, y = (v) => m.top + ih - (v / yMax) * ih;
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Share of women in the Lok Sabha and Rajya Sabha since 1952" }, box);
  for (let v = 0; v <= 35; v += 5) { el("line", { class: v ? "gridline" : "baseline", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }, svg); el("text", { x: m.left - 6, y: y(v) + 4, "text-anchor": "end" }, svg, v + "%"); }
  for (let yr = 1950; yr <= 2020; yr += 10) el("text", { x: x(yr), y: H - 8, "text-anchor": "middle" }, svg, yr);
  el("line", { class: "third", x1: m.left, x2: W - m.right, y1: y(33.33), y2: y(33.33) }, svg);
  el("text", { class: "third-label", x: m.left + 6, y: y(33.33) - 6 }, svg, "One-third (reservation target)");
  // Official series only; a gap of more than 6 years (1957 to 1971) is left unjoined.
  const path = (pts, dash) => el("path", { d: pts.filter((p) => p.official).map((p, i, a) => `${i && p.year - a[i - 1].year <= 6 ? "L" : "M"}${x(p.year)},${y(p.value)}`).join(""), class: dash ? "gline rs" : "gline", "stroke-dasharray": dash ? "6 4" : "none" }, svg);
  path(lsPts); path(rsPts, true);
  for (const p of lsPts) el("circle", { cx: x(p.year), cy: y(p.value), r: 4, class: p.computed ? "gdot now" : "gdot" }, svg);
  for (const p of rsPts) el("circle", { cx: x(p.year), cy: y(p.value), r: p.computed ? 4 : 3, class: p.computed ? "gdot now" : "gdot rs" }, svg);
  const lastLs = lsPts[lsPts.length - 1], lastRs = rsPts[rsPts.length - 1];
  // End labels to the right of today's points, the higher value on top, kept at least 16px apart.
  const [hi, lo] = lastLs.value >= lastRs.value ? [[lastLs, "Lok Sabha", ""], [lastRs, "Rajya Sabha", "rs"]] : [[lastRs, "Rajya Sabha", "rs"], [lastLs, "Lok Sabha", ""]];
  const yHi = y(hi[0].value) + 4, yLo = Math.max(y(lo[0].value) + 4, yHi + 16);
  for (const [[p, name, cls], yy] of [[hi, yHi], [lo, yLo]]) el("text", { class: "glabel " + cls, x: x(p.year) + 10, y: yy }, svg, `${name} ${p.value.toFixed(1)}%`);
  const cross = el("line", { class: "crosshair", y1: m.top, y2: y(0), visibility: "hidden" }, svg);
  svg.addEventListener("pointermove", (ev) => {
    const r = svg.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * W;
    const near = (pts) => pts.reduce((a, b) => (Math.abs(x(b.year) - px) < Math.abs(x(a.year) - px) ? b : a));
    const a = near(lsPts), b = near(rsPts);
    const yr = Math.abs(x(a.year) - px) <= Math.abs(x(b.year) - px) ? a.year : b.year;
    cross.setAttribute("x1", x(yr)); cross.setAttribute("x2", x(yr)); cross.setAttribute("visibility", "visible");
    const ls = lsPts.find((p) => p.year === yr), rs = rsPts.find((p) => p.year === yr);
    tip.innerHTML = `<div class="tt-title">${yr}</div>${ls ? `<div class="tt-row">Lok Sabha (${ls.label})<b>${ls.n} · ${ls.value.toFixed(1)}%</b></div>` : ""}${rs ? `<div class="tt-row">Rajya Sabha<b>${rs.n} · ${rs.value.toFixed(1)}%</b></div>` : ""}`;
    tip.hidden = false;
    const c = card.getBoundingClientRect();
    let left = ev.clientX - c.left + 14;
    if (left + tip.offsetWidth > card.clientWidth - 8) left = ev.clientX - c.left - tip.offsetWidth - 14;
    tip.style.left = left + "px"; tip.style.top = (ev.clientY - c.top - 30) + "px";
  });
  svg.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); });
};
