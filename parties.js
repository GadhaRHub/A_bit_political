// All-party views for the Seats and Vote share pages.
// <body data-page="seats"> or <body data-page="votes">. Views are chosen by the URL hash.
(function () {
  "use strict";

  const PAGE = document.body.dataset.page; // "seats" | "votes"
  const LS = window.LS_PARTIES;
  const NDA = window.NDA_LS;
  const INC = new Set(window.INC_NAMES);
  const RS = window.RAJYA_SABHA_NOW;
  const RSH = (window.RS_HISTORY || []).filter((x) => x.date.endsWith("-08-01"));  // one snapshot a year
  const SVG = "http://www.w3.org/2000/svg";
  const YEARS = Object.keys(LS).map(Number).sort((a, b) => a - b);
  const LABEL = { 1951: "1951–52" };
  const yl = (y) => LABEL[y] || String(y);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nameOf = (p) => p.page || p.party;

  // Categories for the all-party chart, bottom to top (order validated for colour-blind separation).
  const CATS = [
    { id: "janata", label: "Janata Party / Janata Dal", color: "var(--series-janata)", test: (n) => n === "Janata Party" || n === "Janata Dal" },
    { id: "inc", label: "INC", color: "var(--series-inc)", test: (n) => INC.has(n) },
    { id: "bjp", label: "BJP (Jana Sangh before 1977)", color: "var(--series-bjp)", test: (n) => n === "Bharatiya Janata Party" || n === "Bharatiya Jana Sangh" },
    { id: "cpi", label: "CPI", color: "var(--series-cpi)", test: (n) => n === "Communist Party of India" },
    { id: "cpim", label: "CPI(M)", color: "var(--series-cpim)", test: (n) => n === "Communist Party of India (Marxist)" },
    { id: "ind", label: "Independents", color: "var(--series-ind)", test: (n) => /^Independent/.test(n) },
    { id: "other", label: "All other parties", color: "var(--series-other)", test: () => true },
  ];
  const catOf = (p) => CATS.find((c) => c.test(nameOf(p)));
  const val = (p) => (PAGE === "seats" ? p.seats : p.pct || 0);
  const fmt = (v) => (PAGE === "seats" ? `${v}` : `${v.toFixed(1)}%`);

  function el(name, attrs, parent, text) {
    const n = document.createElementNS(SVG, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function placeTip(tip, card, x, y) {
    tip.hidden = false;
    const c = card.getBoundingClientRect();
    let left = x - c.left + 14, top = y - c.top - tip.offsetHeight / 2;
    if (left + tip.offsetWidth > card.clientWidth - 8) left = x - c.left - tip.offsetWidth - 14;
    top = Math.max(8, Math.min(top, card.clientHeight - tip.offsetHeight - 8));
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = top + "px";
  }

  // ---------- All parties: stacked columns ----------
  // Data sources for the stacked chart: Lok Sabha elections, or yearly Rajya Sabha snapshots.
  const LS_SRC = {
    keys: YEARS, parties: (k) => LS[k].parties, label: yl, tick: (k, i, w) => (w < 700 ? "'" + String(k).slice(2) : yl(k)),
    every: (w) => (w < 560 ? 3 : 1), title: (k) => `${yl(k)} · ${PAGE === "seats" ? `${LS[k].seats} seats filled` : "vote share"}`,
    yMax: PAGE === "seats" ? 550 : 100, step: PAGE === "seats" ? 100 : 20, majority: PAGE === "seats" ? 272 : null,
  };
  const RS_SRC = {
    keys: RSH.map((x, i) => i), parties: (k) => Object.entries(RSH[k].parties).map(([party, seats]) => ({ party, seats })),
    label: (k) => RSH[k].date.slice(0, 4), tick: (k) => RSH[k].date.slice(0, 4), every: (w) => (w < 560 ? 20 : 10),
    title: (k) => `1 August ${RSH[k].date.slice(0, 4)} · about ${RSH[k].total} members`, yMax: 260, step: 50, majority: null,
  };

  function stacked(host, src = LS_SRC) {
    host.innerHTML = `<ul class="legend legend-wrap">${CATS.map((c) => `<li><span class="swatch sq" style="background:${c.color}"></span>${c.label}</li>`).join("")}${src.majority ? '<li><span class="lg-line dash thin"></span>272: majority of 543</li>' : ""}</ul>
      <div class="pchart"></div><div class="tooltip ptip" hidden></div>`;
    const box = host.querySelector(".pchart"), tip = host.querySelector(".ptip"), card = host.closest(".card");
    const width = Math.max(box.clientWidth, 340), height = width < 560 ? 320 : 400;
    const m = { top: 14, right: 8, bottom: 34, left: 40 };
    const iw = width - m.left - m.right, ih = height - m.top - m.bottom;
    const yMax = src.yMax, step = src.step;
    const band = iw / src.keys.length, bw = Math.min(30, band * 0.7);
    const y = (v) => m.top + ih - (v / yMax) * ih;
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img",
      "aria-label": `Stacked columns of ${PAGE === "seats" ? "Lok Sabha seats" : "vote share"} by party, 1951 to 2024` }, box);
    for (let v = 0; v <= yMax; v += step) {
      el("line", { class: v ? "gridline" : "baseline", x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }, svg);
      el("text", { x: m.left - 6, y: y(v) + 4, "text-anchor": "end" }, svg, PAGE === "seats" ? v : v + "%");
    }
    src.keys.forEach((yr, i) => {
      const d = { parties: src.parties(yr) };
      const cx = m.left + band * (i + 0.5);
      const sums = CATS.map((c) => d.parties.filter((p) => catOf(p) === c).reduce((a, p) => a + val(p), 0));
      let acc = 0;
      const g = el("g", { class: "pcol", tabindex: 0, role: "img",
        "aria-label": `${src.label(yr)}: ${CATS.map((c, k) => `${c.label} ${fmt(sums[k])}`).join(", ")}` }, svg);
      sums.forEach((v, k) => {
        if (v <= 0) return;
        const y0 = y(acc), y1 = y(acc + v);
        el("rect", { x: cx - bw / 2, y: y1, width: bw, height: Math.max(0, y0 - y1 - (y0 - y1 > 3 ? 1.5 : 0)), fill: CATS[k].color, rx: k === CATS.length - 1 || acc + v === sums.reduce((a, b) => a + b, 0) ? 2 : 0 }, g);
        acc += v;
      });
      el("rect", { class: "phit", x: cx - band / 2, y: m.top, width: band, height: ih }, g);
      if (i % src.every(width) === 0 || (src === LS_SRC && i === src.keys.length - 1)) {
        el("text", { x: cx, y: height - 14, "text-anchor": "middle", class: width < 700 ? "small-tick" : "" }, svg, src.tick(yr, i, width));
      }
      const show = (ev) => {
        const top = d.parties.filter((p) => val(p) > 0 && !p.small).slice().sort((a, b) => val(b) - val(a));
        const rows = top.slice(0, 10).map((p) => {
          const c = catOf(p);
          return `<div class="tt-row"><span class="swatch sq" style="background:${c.color}"></span>${esc(p.party)}<b>${fmt(val(p))}</b></div>`;
        }).join("");
        const more = top.length > 10 ? `<div class="tt-sub">+ ${top.length - 10} more ${PAGE === "seats" ? "with seats" : "parties"}</div>` : "";
        tip.innerHTML = `<div class="tt-title">${src.title(yr)}</div>${rows}${more}`;
        const r = (ev.currentTarget || g).getBoundingClientRect();
        placeTip(tip, card, r.left + r.width / 2, r.top + r.height / 3);
        g.classList.add("on");
      };
      g.addEventListener("mouseenter", show);
      g.addEventListener("focus", show);
      g.addEventListener("click", show);
      g.addEventListener("mouseleave", () => { tip.hidden = true; g.classList.remove("on"); });
      g.addEventListener("blur", () => { tip.hidden = true; g.classList.remove("on"); });
    });
    if (src.majority) {
      el("line", { class: "majority-line", x1: m.left, x2: width - m.right, y1: y(src.majority), y2: y(src.majority) }, svg);
    }
    // table
    const t = host.closest(".view").querySelector(".ptable");
    if (t) t.innerHTML = `<table><thead><tr><th>Election</th>${CATS.map((c) => `<th>${c.label}</th>`).join("")}</tr></thead><tbody>${
      src.keys.map((yr) => `<tr><td>${src.label(yr)}</td>${CATS.map((c) => `<td>${fmt(src.parties(yr).filter((p) => catOf(p) === c).reduce((a, p) => a + val(p), 0))}</td>`).join("")}</tr>`).join("")
    }</tbody></table>`;
  }

  // ---------- Line chart (NDA & BJP, INC) ----------
  function rsSeries(test) {
    return RSH.map((x) => {
      const hits = Object.entries(x.parties).filter(([n]) => test(n));
      const v = hits.reduce((a, [, c]) => a + c, 0);
      return v > 0 ? { year: +x.date.slice(0, 4), value: v } : null;
    }).filter(Boolean);
  }
  function series(test) {
    return YEARS.map((yr) => {
      const ps = LS[yr].parties.filter((p) => test(nameOf(p)));
      if (!ps.length) return null;
      return { year: yr, value: ps.reduce((a, p) => a + val(p), 0), name: ps.map((p) => p.party).join(" + ") };
    }).filter(Boolean);
  }
  function lines(host, defs, opts) {
    host.innerHTML = `<ul class="legend legend-wrap">${defs.map((d) => `<li><span class="lg-line ${d.dash ? "dash" : ""}" style="border-color:${d.color}"></span>${d.label}</li>`).join("")}</ul>
      <div class="pchart"></div><div class="tooltip ptip" hidden></div>`;
    const box = host.querySelector(".pchart"), tip = host.querySelector(".ptip"), card = host.closest(".card");
    const width = Math.max(box.clientWidth, 340), height = width < 560 ? 300 : 380;
    const m = { top: 18, right: 16, bottom: 30, left: 40 };
    const iw = width - m.left - m.right, ih = height - m.top - m.bottom;
    const maxV = Math.max(...defs.flatMap((d) => d.points.map((p) => p.value)));
    const step = PAGE === "seats" ? (maxV <= 25 ? 5 : maxV <= 70 ? 10 : 50) : 10;
    const yMax = Math.ceil((maxV * 1.08) / step) * step;
    const x = (yr) => m.left + ((yr - 1950) / (2026 - 1950)) * iw;
    const y = (v) => m.top + ih - (v / yMax) * ih;
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": opts.aria }, box);
    for (let v = 0; v <= yMax; v += step) {
      el("line", { class: v ? "gridline" : "baseline", x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }, svg);
      el("text", { x: m.left - 6, y: y(v) + 4, "text-anchor": "end" }, svg, PAGE === "seats" ? v : v + "%");
    }
    for (let yr = 1950; yr <= 2020; yr += 10) el("text", { x: x(yr), y: height - 8, "text-anchor": "middle" }, svg, yr);
    if (PAGE === "seats" && yMax >= 272 && !opts.rs) {
      el("line", { class: "majority-line", x1: m.left, x2: width - m.right, y1: y(272), y2: y(272) }, svg);
      el("text", { class: "majority-label", x: m.left + 4, y: y(272) - 5 }, svg, "272: majority of 543");
    }
    const cross = el("line", { class: "crosshair", y1: m.top, y2: y(0), visibility: "hidden" }, svg);
    for (const d of defs) {
      // break the line where years are missing from the series
      let path = "", prev = null;
      for (const p of d.points) {
        const gap = prev && (opts.rs ? p.year - prev.year > 1 : YEARS.indexOf(p.year) !== YEARS.indexOf(prev.year) + 1);
        path += `${!prev || gap ? "M" : "L"}${x(p.year)},${y(p.value)}`;
        prev = p;
      }
      el("path", { class: "series-line", d: path, stroke: d.color, "stroke-dasharray": d.dash ? "6 4" : "none" }, svg);
      if (!opts.rs) for (const p of d.points) el("circle", { class: "marker", cx: x(p.year), cy: y(p.value), r: 4.5, fill: d.color }, svg);
      const last = d.points[d.points.length - 1];
      if (d.endLabel !== false && !opts.rs) el("text", { class: "label", x: x(last.year) - 6, y: y(last.value) - 10, "text-anchor": "end" }, svg, `${d.short} ${fmt(last.value)}`);
    }
    const allYears = [...new Set(defs.flatMap((d) => d.points.map((p) => p.year)))].sort((a, b) => a - b);
    svg.addEventListener("pointermove", (ev) => {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * width;
      const yr = allYears.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a));
      cross.setAttribute("x1", x(yr)); cross.setAttribute("x2", x(yr)); cross.setAttribute("visibility", "visible");
      const rows = defs.map((d) => {
        const p = d.points.find((q) => q.year === yr);
        return `<div class="tt-row"><span class="lg-line ${d.dash ? "dash" : ""}" style="border-color:${d.color}"></span>${d.short}${p && p.name && d.showName ? ` <span class="tt-note">(${esc(p.name)})</span>` : ""}<b>${p ? fmt(p.value) : "—"}</b></div>`;
      }).join("");
      tip.innerHTML = `<div class="tt-title">${opts.rs ? `1 August ${yr}` : `${yl(yr)} general election`}</div>${rows}`;
      placeTip(tip, card, r.left + (x(yr) / width) * r.width, ev.clientY);
    });
    svg.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); });

    const t = host.closest(".view").querySelector(".ptable");
    if (t) t.innerHTML = `<table><thead><tr><th>Election</th>${defs.map((d) => `<th>${d.short}</th>`).join("")}</tr></thead><tbody>${
      allYears.map((yr) => `<tr><td>${yl(yr)}</td>${defs.map((d) => { const p = d.points.find((q) => q.year === yr); return `<td>${p ? fmt(p.value) : "—"}</td>`; }).join("")}</tr>`).join("")
    }</tbody></table>`;
  }

  function ndaView(host) {
    const ndaPts = NDA.map((r) => ({ year: r.year, value: PAGE === "seats" ? r.seats : r.pct }));
    lines(host, [
      { label: "BJP (from 1984)", short: "BJP", color: "var(--series-bjp)", points: series((n) => n === "Bharatiya Janata Party") },
      { label: "NDA total, BJP and allies (from 1998)", short: "NDA", color: "var(--series-bjp)", dash: true, points: ndaPts },
      { label: "Bharatiya Jana Sangh (BJP's predecessor, to 1971)", short: "Jana Sangh", color: "var(--series-ind)", points: series((n) => n === "Bharatiya Jana Sangh") },
    ], { aria: `Line chart of BJP and NDA ${PAGE === "seats" ? "seats" : "vote share"} in Lok Sabha elections` });
  }
  function incView(host) {
    lines(host, [
      { label: "Indian National Congress", short: "INC", color: "var(--series-inc)", showName: true, points: series((n) => INC.has(n)) },
    ], { aria: `Line chart of INC ${PAGE === "seats" ? "seats" : "vote share"} in Lok Sabha elections` });
  }

  // ---------- Rajya Sabha (current snapshot) ----------
  const RS_CATS = [
    { label: "BJP", color: "var(--series-bjp)", test: (n) => n === "Bharatiya Janata Party" },
    { label: "Other NDA (incl. nominated)", color: "color-mix(in srgb, var(--series-bjp) 45%, var(--surface-1))", test: (n, g) => g === "NDA" },
    { label: "INC", color: "var(--series-inc)", test: (n) => n === "Indian National Congress" },
    { label: "CPI(M)", color: "var(--series-cpim)", test: (n) => n === "Communist Party of India (Marxist)" },
    { label: "CPI", color: "var(--series-cpi)", test: (n) => n === "Communist Party of India" },
    { label: "Other INDIA", color: "color-mix(in srgb, var(--series-inc) 45%, var(--surface-1))", test: (n, g) => g === "INDIA" },
    { label: "Others", color: "var(--series-ind)", test: (n, g) => g === "Others" },
    { label: "Vacant", color: "var(--border)", test: () => true },
  ];
  const rsCat = (n, g) => RS_CATS.find((c) => c.test(n, g));

  function hemicycle(counts, colors, n, W, H, faded) {
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "rs-board", role: "img" });
    const rows = 8, R = Math.min(W / 2, H) - 16, r0 = R * 0.4;
    const radii = Array.from({ length: rows }, (_, i) => r0 + ((R - r0) * i) / (rows - 1));
    const sumR = radii.reduce((a, b) => a + b, 0);
    const cnt = radii.map((r) => Math.floor((n * r) / sumR));
    let left = n - cnt.reduce((a, b) => a + b, 0);
    for (let i = rows - 1; left > 0; i = (i - 1 + rows) % rows, left--) cnt[i]++;
    const seats = [];
    radii.forEach((r, i) => { for (let j = 0; j < cnt[i]; j++) { const a = Math.PI - (Math.PI * (j + 0.5)) / cnt[i]; seats.push({ a, x: W / 2 + r * Math.cos(a), y: H - 4 - r * Math.sin(a) }); } });
    seats.sort((p, q) => q.a - p.a);
    const dot = ((R - r0) / (rows - 1)) * 0.42;
    let k = 0;
    const ring = (x, y) => el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: (dot - 1).toFixed(2), fill: "none", stroke: "var(--axis)", "stroke-width": 1.5, "stroke-dasharray": "2 2", class: faded ? "faded" : "" }, svg);
    counts.forEach((c, i) => { for (let j = 0; j < c && k < seats.length; j++, k++) el("circle", { cx: seats[k].x.toFixed(1), cy: seats[k].y.toFixed(1), r: dot.toFixed(2), fill: colors[i], class: faded && faded[i] ? "faded" : "" }, svg); });
    for (; k < seats.length; k++) ring(seats[k].x, seats[k].y);  // seats the source doesn't account for
    return svg;
  }

  // Party groups for past years (alliances aren't known for them).
  const HIST_CATS = [
    { id: "bjp", label: "BJP (Jana Sangh before 1980)", color: "var(--series-bjp)", test: (n) => n === "Bharatiya Janata Party" || n === "Bharatiya Jana Sangh" },
    { id: "janata", label: "Janata Party / Janata Dal", color: "var(--series-janata)", test: (n) => n === "Janata Party" || n === "Janata Dal" },
    { id: "inc", label: "INC", color: "var(--series-inc)", test: (n) => n === "Indian National Congress" },
    { id: "cpim", label: "CPI(M)", color: "var(--series-cpim)", test: (n) => n === "Communist Party of India (Marxist)" },
    { id: "cpi", label: "CPI", color: "var(--series-cpi)", test: (n) => n === "Communist Party of India" },
    { id: "other", label: "Other parties", color: "var(--series-other)", test: (n) => !["Independent", "Nominated"].includes(n) },
    { id: "ind", label: "Independents", color: "var(--series-ind)", test: (n) => n === "Independent" },
    { id: "nom", label: "Nominated", color: "color-mix(in srgb, var(--series-ind) 45%, var(--surface-1))", test: () => true },
  ];
  const histCat = (n) => HIST_CATS.find((c) => c.test(n));

  // The Rajya Sabha as a half-circle, with a year slider (1952 … today).
  // `highlight` = RS_CATS labels for today's board; `histHighlight` = HIST_CATS ids for past years.
  function rsBoard(host, highlight, histHighlight) {
    const last = RSH.length; // slider position RSH.length = today (official)
    host.insertAdjacentHTML("beforeend", `<div class="rs-boardhead">
        <h3 class="rs-sub">The house in <span class="rs-year"></span></h3>
        <div class="rs-slider">
          <button type="button" class="btn secondary sm rs-play" aria-label="Play through the years">▶ Play</button>
          <input type="range" min="0" max="${last}" value="${last}" step="1" aria-label="Year">
          <span class="rs-ends">${RSH.length ? RSH[0].date.slice(0, 4) : ""}–today</span>
        </div>
      </div>
      <p class="muted small rs-note2"></p>
      <ul class="legend legend-wrap rs-legend"></ul>
      <div class="rs-wrap"></div>`);
    const blocks = host.querySelectorAll(".rs-boardhead");
    const head = blocks[blocks.length - 1];
    const range = head.querySelector("input"), yearEl = head.querySelector(".rs-year"), play = head.querySelector(".rs-play");
    const note = head.nextElementSibling, legendEl = note.nextElementSibling, wrap = legendEl.nextElementSibling;

    function draw(i) {
      let counts, colors, labels, total, faded, extra = "", centre;
      if (i >= last) {
        const flat = RS.groups.flatMap((g) => g.parties.map(([n, s]) => ({ n, s, g: g.name })));
        counts = RS_CATS.map((c) => flat.filter((p) => rsCat(p.n, p.g) === c).reduce((a, p) => a + p.s, 0));
        colors = RS_CATS.map((c) => c.color); labels = RS_CATS.map((c) => c.label); total = RS.total;
        faded = highlight ? RS_CATS.map((c) => !highlight.includes(c.label)) : null;
        const unlisted = total - counts.reduce((a, b) => a + b, 0);
        if (unlisted > 0) extra = `<li class="${highlight ? "dim" : ""}"><span class="swatch ring"></span>Not listed in source <b>${unlisted}</b></li>`;
        yearEl.textContent = `today (${RS.asOf})`;
        note.textContent = "Official party position, grouped by alliance.";
        centre = `<b>${total}</b><span>seats · majority ${RS.majority}</span>`;
      } else {
        const snap = RSH[i];
        counts = HIST_CATS.map((c) => Object.entries(snap.parties).filter(([n]) => histCat(n) === c).reduce((a, [, s]) => a + s, 0));
        colors = HIST_CATS.map((c) => c.color); labels = HIST_CATS.map((c) => c.label); total = snap.total;
        faded = histHighlight ? HIST_CATS.map((c) => !histHighlight.includes(c.id)) : null;
        yearEl.textContent = snap.date.slice(0, 4);
        note.textContent = `Estimated members on 1 August ${snap.date.slice(0, 4)}, grouped by party (alliances aren't known for past years).`;
        centre = `<b>~${total}</b><span>members (estimate)</span>`;
      }
      legendEl.innerHTML = labels.map((l, k) => counts[k] ? `<li class="${faded && faded[k] ? "dim" : ""}"><span class="swatch" style="background:${colors[k]}"></span>${l} <b>${counts[k]}</b></li>` : "").join("") + extra;
      wrap.innerHTML = "";
      wrap.appendChild(hemicycle(counts, colors, total, 620, 320, faded));
      wrap.insertAdjacentHTML("beforeend", `<div class="rs-centre">${centre}</div>`);
    }

    let timer = null;
    const stop = () => { clearInterval(timer); timer = null; play.textContent = "▶ Play"; };
    range.addEventListener("input", () => { stop(); draw(+range.value); });
    play.addEventListener("click", () => {
      if (timer) return stop();
      if (+range.value >= last) range.value = 0;
      play.textContent = "❚❚ Pause";
      timer = setInterval(() => {
        const v = +range.value + 1;
        range.value = v; draw(v);
        if (v >= last) stop();
      }, 350);
    });
    if (!RSH.length) { range.disabled = true; play.disabled = true; }
    draw(last);
  }

  const NO_DATA = `<p class="estimate">The Rajya Sabha history file didn't load, so the chart is empty. Please refresh the page; if it persists, your browser may be holding an old copy (a hard refresh, Ctrl+Shift+R, clears it).</p>`;

  const ESTIMATE = `<p class="estimate">Rajya Sabha history is <b>reconstructed</b> from Wikipedia's member lists for each state, one snapshot a year (1 August). It is an estimate: lists are incomplete in places, so yearly totals can be a few seats off. Today's half-circle uses the official party position.</p>`;

  function rsAll(host) {
    host.innerHTML = (RSH.length ? ESTIMATE : NO_DATA) + `<div class="rs-hist"></div>`;
    if (RSH.length) stacked(host.querySelector(".rs-hist"), RS_SRC);
    rsBoard(host);
    host.insertAdjacentHTML("beforeend", `<div class="rs-groups">${RS.groups.map((g) => {
      const tot = g.parties.reduce((a, [, s]) => a + s, 0);
      return `<div class="rs-group"><h3>${g.label} <span>${tot}</span></h3><ul>${g.parties.map(([n, s]) =>
        `<li><span class="swatch" style="background:${rsCat(n, g.name).color}"></span><span>${esc(n)}</span><b>${s}</b></li>`).join("")}</ul></div>`;
    }).join("")}</div>`);
  }

  function rsParty(host, defs, highlight, tiles, note, histHighlight) {
    host.innerHTML = (RSH.length ? ESTIMATE : NO_DATA) + `<div class="rs-hist"></div>`;
    if (RSH.length) lines(host.querySelector(".rs-hist"), defs, { rs: true, aria: "Rajya Sabha members over time (estimate)" });
    rsBoard(host, highlight, histHighlight);
    host.insertAdjacentHTML("beforeend", `<div class="rs-tiles">${tiles.map((t) => `<div class="rs-tile"><span class="swatch" style="background:${t.color}"></span><b>${t.value}</b><span>${t.label}</span></div>`).join("")}</div>
      <p class="muted rs-note">${note}</p>`);
  }

  function rsTiles(host, items, note) {
    host.innerHTML = `<div class="rs-tiles">${items.map((t) => `<div class="rs-tile"><span class="swatch" style="background:${t.color}"></span><b>${t.value}</b><span>${t.label}</span></div>`).join("")}</div>
      <p class="muted rs-note">${note}</p>`;
  }
  const rsSeats = (name) => RS.groups.flatMap((g) => g.parties).filter(([n]) => n === name).reduce((a, [, s]) => a + s, 0);
  const rsGroup = (name) => RS.groups.find((g) => g.name === name).parties.reduce((a, [, s]) => a + s, 0);

  // ---------- Views and routing ----------
  const RENDER = {
    "ls-all": (h) => stacked(h), "ls-nda": ndaView, "ls-inc": incView,
    "rs-all": rsAll,
    "rs-left": (h) => rsParty(h, [
      { label: "CPI(M)", short: "CPI(M)", color: "var(--series-cpim)", points: rsSeries((n) => n === "Communist Party of India (Marxist)") },
      { label: "CPI", short: "CPI", color: "var(--series-cpi)", points: rsSeries((n) => n === "Communist Party of India") },
    ], ["CPI(M)", "CPI"], [
      { value: rsSeats("Communist Party of India (Marxist)"), label: "CPI(M) members today", color: "var(--series-cpim)" },
      { value: rsSeats("Communist Party of India"), label: "CPI members today", color: "var(--series-cpi)" },
    ], "Both sit with the opposition INDIA bloc.", ["cpim", "cpi"]),
    "rs-nda": (h) => rsParty(h, [
      { label: "BJP (from 1980)", short: "BJP", color: "var(--series-bjp)", points: rsSeries((n) => n === "Bharatiya Janata Party") },
      { label: "Bharatiya Jana Sangh (BJP's predecessor)", short: "Jana Sangh", color: "var(--series-ind)", points: rsSeries((n) => n === "Bharatiya Jana Sangh") },
    ], ["BJP", "Other NDA (incl. nominated)"], [
      { value: rsSeats("Bharatiya Janata Party"), label: "BJP members today", color: "var(--series-bjp)" },
      { value: rsGroup("NDA"), label: `NDA in total (including ${rsSeats("Nominated")} nominated and ${RS.groups[0].parties.find(([n]) => n === "Independents")[1]} independents)`, color: "color-mix(in srgb, var(--series-bjp) 45%, var(--surface-1))" },
      { value: RS.majority, label: "needed for a majority", color: "var(--border)" },
    ], `With ${rsGroup("NDA")} of ${RS.total}, the NDA has a majority in the Rajya Sabha. The history line shows the BJP alone: alliance membership over time isn't in the member lists.`, ["bjp"]),
    "rs-inc": (h) => rsParty(h, [
      { label: "INC", short: "INC", color: "var(--series-inc)", points: rsSeries((n) => n === "Indian National Congress") },
    ], ["INC", "Other INDIA"], [
      { value: rsSeats("Indian National Congress"), label: "INC members today", color: "var(--series-inc)" },
      { value: rsGroup("INDIA"), label: "INDIA bloc in total", color: "color-mix(in srgb, var(--series-inc) 45%, var(--surface-1))" },
      { value: RS.majority, label: "needed for a majority", color: "var(--border)" },
    ], "The INC is the largest opposition party; its leader is the Leader of the Opposition in the Rajya Sabha.", ["inc"]),
  };
  if (PAGE === "votes") { RENDER["all"] = RENDER["ls-all"]; RENDER["nda"] = ndaView; RENDER["inc"] = incView; }

  const views = [...document.querySelectorAll(".view")];
  const DEFAULT = PAGE === "seats" ? "ls-all" : "all";
  function route() {
    const id = views.some((v) => v.dataset.view === location.hash.slice(1)) ? location.hash.slice(1) : DEFAULT;
    const house = id.startsWith("rs-") ? "rs" : "ls";
    for (const v of views) v.hidden = v.dataset.view !== id;
    for (const a of document.querySelectorAll(".subtabs a")) {
      const target = a.dataset.target;
      const on = a.dataset.level === "1" ? target === house : target.replace(/^(ls|rs)-/, "") === id.replace(/^(ls|rs)-/, "");
      a.setAttribute("aria-selected", String(on));
      if (a.dataset.level === "2" && PAGE === "seats") a.href = `#${house}-${target.replace(/^(ls|rs)-/, "")}`;
    }
    const host = document.querySelector(`.view[data-view="${id}"] .phost`);
    if (host && RENDER[id]) RENDER[id](host);
    // The CPI & CPI(M) view uses app.js, which re-measures on resize.
    if (/left$/.test(id) && !id.startsWith("rs")) window.dispatchEvent(new Event("resize"));
  }
  window.addEventListener("hashchange", route);
  let rt, lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    // Only redraw when the width changes: phones fire resize on scroll (address bar), which would reset the slider.
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => {
      const v = views.find((x) => !x.hidden);
      const host = v && v.querySelector(".phost");
      if (host && RENDER[v.dataset.view]) RENDER[v.dataset.view](host);
    }, 150);
  });
  route();
})();
