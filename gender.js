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

  // Series for the chart: % women.
  const lsPts = G.lokSabhaHistory.map((r) => {
    const total = r.male + r.female + r.transgender + r.other + r.unknown;
    return { year: r.year === 1951 ? 1952 : r.year, label: r.year === 1951 ? "1951–52" : String(r.year), value: (100 * r.female) / total, n: r.female, total, unknown: r.unknown };
  });
  const rsNow = G.current.rajyaSabha;
  const rsNowTotal = Object.values(rsNow).reduce((a, b) => a + b, 0);
  const rsPts = G.rajyaSabhaOfficial.map((r) => ({ year: r.year, label: String(r.year), value: r.pct, n: r.women, official: true }))
    .concat([{ year: 2026, label: `${G.asOf} (computed)`, value: (100 * rsNow.female) / rsNowTotal, n: rsNow.female, total: rsNowTotal, computed: true }]);
  const REPORTED = { 1952: [22, "Dataful"], 1977: [19, "Deccan Herald"], 2004: [45, "Dataful"], 2009: [59, "Dataful (dataset: 58)"], 2014: [62, "Dataful (others: 64)"], 2019: [78, "Dataful"], 2024: [74, "Dataful"] };

  host.innerHTML = `
    <h2 class="gh">Who sits in Parliament today</h2>
    <p class="muted">Gender as recorded on Wikidata for each member's Wikipedia article, as of ${esc(G.asOf)}.</p>
    <div class="gsplits">${split("Lok Sabha", G.current.lokSabha)}${split("Rajya Sabha", G.current.rajyaSabha)}${split("Council of Ministers", G.current.ministers)}</div>
    <h2 class="gh">Women in Parliament since 1952</h2>
    <p class="muted">Share of members who are women. The dotted line is one-third, the share the Women's Reservation Act (106th Amendment, 2023) will reserve in the Lok Sabha once it takes effect after delimitation.</p>
    <ul class="legend legend-wrap"><li><span class="lg-line" style="border-color:var(--g-female)"></span>Lok Sabha (computed, each election)</li>
      <li><span class="lg-line dash" style="border-color:var(--g-female)"></span>Rajya Sabha (official, 1952–2019; today computed)</li></ul>
    <div class="gchart"></div><div class="tooltip gtip" hidden></div>
    <details class="gdetails"><summary>Show the numbers, and how they compare with published figures</summary>
      <table class="gtable"><thead><tr><th>Lok Sabha</th><th>Women (computed)</th><th>Share</th><th>Not recorded</th><th>Published figure</th></tr></thead>
      <tbody>${lsPts.map((p) => `<tr><td>${p.label}</td><td>${p.n}</td><td>${p.value.toFixed(1)}%</td><td>${p.unknown}</td><td>${REPORTED[p.year] ? `${REPORTED[p.year][0]} <span class="muted">(${REPORTED[p.year][1]})</span>` : "—"}</td></tr>`).join("")}</tbody></table>
      <table class="gtable"><thead><tr><th>Rajya Sabha</th><th>Women</th><th>Share</th><th>Source</th></tr></thead>
      <tbody>${rsPts.map((p) => `<tr><td>${esc(p.label)}</td><td>${p.n}</td><td>${p.value.toFixed(1)}%</td><td>${p.official ? "Rajya Sabha Secretariat" : "Computed from today's members"}</td></tr>`).join("")}</tbody></table>
      <p class="muted small">Lok Sabha shares are computed from Wikipedia's member list for each Lok Sabha (general-election winners only) and Wikidata gender records; members without a record count in the total but not as women, so early years may be slightly low. Published figures differ between sources by a few seats. Rajya Sabha 1952–2019: "Rajya Sabha: The Journey Since 1952" (Rajya Sabha Secretariat, 2019), with vacant seats excluded.</p>
    </details>`;

  // Chart
  const box = host.querySelector(".gchart"), tip = host.querySelector(".gtip"), card = host.closest(".card");
  const SVG = "http://www.w3.org/2000/svg";
  const el = (n, a, p, t) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; if (p) p.appendChild(e); return e; };
  const W = Math.max(box.clientWidth, 340), H = W < 560 ? 280 : 340, m = { top: 16, right: 16, bottom: 28, left: 40 };
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom, yMax = 35;
  const x = (yr) => m.left + ((yr - 1950) / (2027 - 1950)) * iw, y = (v) => m.top + ih - (v / yMax) * ih;
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Share of women in the Lok Sabha and Rajya Sabha since 1952" }, box);
  for (let v = 0; v <= 35; v += 5) { el("line", { class: v ? "gridline" : "baseline", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }, svg); el("text", { x: m.left - 6, y: y(v) + 4, "text-anchor": "end" }, svg, v + "%"); }
  for (let yr = 1950; yr <= 2020; yr += 10) el("text", { x: x(yr), y: H - 8, "text-anchor": "middle" }, svg, yr);
  el("line", { class: "third", x1: m.left, x2: W - m.right, y1: y(33.33), y2: y(33.33) }, svg);
  el("text", { class: "third-label", x: m.left + 6, y: y(33.33) - 6 }, svg, "One-third (reservation target)");
  const path = (pts, dash) => el("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${x(p.year)},${y(p.value)}`).join(""), class: "gline", "stroke-dasharray": dash ? "6 4" : "none" }, svg);
  path(lsPts); path(rsPts, true);
  for (const p of lsPts) el("circle", { cx: x(p.year), cy: y(p.value), r: 4, class: "gdot" }, svg);
  for (const p of rsPts) el("circle", { cx: x(p.year), cy: y(p.value), r: 3, class: "gdot hollow" }, svg);
  const lastLs = lsPts[lsPts.length - 1], lastRs = rsPts[rsPts.length - 1];
  el("text", { class: "glabel", x: x(lastLs.year) - 6, y: y(lastLs.value) - 10, "text-anchor": "end" }, svg, `Lok Sabha ${lastLs.value.toFixed(1)}%`);
  el("text", { class: "glabel", x: x(lastRs.year) - 6, y: y(lastRs.value) + 18, "text-anchor": "end" }, svg, `Rajya Sabha ${lastRs.value.toFixed(1)}%`);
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
