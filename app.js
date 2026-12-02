(function () {
  "use strict";

  const DATA = window.LOK_SABHA;
  const DETAILS = window.ELECTION_DETAILS || {};
  const SERIES = [
    { key: "CPI", name: "Communist Party of India", color: "var(--series-cpi)" },
    { key: "CPI(M)", name: "Communist Party of India (Marxist)", color: "var(--series-cpim)" },
  ];
  // Options offered when a marker is clicked. `ready: false` marks ones still to be built.
  const MENU_OPTIONS = [
    { id: "summary", label: "Election summary", ready: true },
    { id: "mps", label: "MPs elected", ready: false },
    { id: "events", label: "Notable events", ready: false },
  ];
  const ANNOTATIONS = [{ year: 1964, label: "1964: CPI splits, CPI(M) formed" }];

  const SVG_NS = "http://www.w3.org/2000/svg";
  const chartEl = document.getElementById("chart");
  const cardEl = chartEl.closest(".card");
  const tooltip = document.getElementById("tooltip");
  const menu = document.getElementById("menu");
  const detailsEl = document.getElementById("details");

  const years = [...new Set(SERIES.flatMap((s) => DATA[s.key].map((r) => r.year)))].sort((a, b) => a - b);
  const rowFor = (key, year) => DATA[key].find((r) => r.year === year);
  const labelFor = (year) => (rowFor("CPI", year) || rowFor("CPI(M)", year)).label;
  const fmt = (n) => (n == null ? "—" : n.toLocaleString("en-IN"));

  let scale = null;
  let activeMarker = null;

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function render() {
    chartEl.innerHTML = "";
    const width = Math.max(chartEl.clientWidth, 320);
    const height = width < 560 ? 300 : 380;
    const m = { top: 28, right: 16, bottom: 32, left: 36 };
    const innerW = width - m.left - m.right;
    const innerH = height - m.top - m.bottom;

    const x0 = 1950, x1 = 2026;
    const maxSeats = Math.max(...SERIES.flatMap((s) => DATA[s.key].map((r) => r.won)));
    const yMax = Math.ceil(maxSeats / 10) * 10;
    const x = (yr) => m.left + ((yr - x0) / (x1 - x0)) * innerW;
    const y = (v) => m.top + innerH - (v / yMax) * innerH;
    scale = { x, y, m, innerW, innerH, width, height };

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img",
      "aria-label": "Line chart of Lok Sabha seats won by CPI and CPI(M) from 1951 to 2024" }, chartEl);

    // Grid + y axis
    for (let v = 0; v <= yMax; v += 10) {
      el("line", { class: v === 0 ? "baseline" : "gridline", x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }, svg);
      const t = el("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, svg);
      t.textContent = v;
    }
    // X axis ticks: every decade
    for (let yr = 1950; yr <= 2020; yr += 10) {
      const t = el("text", { x: x(yr), y: height - 8, "text-anchor": "middle" }, svg);
      t.textContent = yr;
    }

    // Annotations
    for (const a of ANNOTATIONS) {
      el("line", { class: "event-line", x1: x(a.year), x2: x(a.year), y1: m.top - 8, y2: y(0) }, svg);
      const t = el("text", { x: x(a.year) + 6, y: m.top - 12 }, svg);
      t.textContent = a.label;
    }

    const crosshair = el("line", { class: "crosshair", y1: m.top, y2: y(0), visibility: "hidden" }, svg);

    // Lines
    for (const s of SERIES) {
      const d = DATA[s.key].map((r, i) => `${i ? "L" : "M"}${x(r.year)},${y(r.won)}`).join("");
      el("path", { class: "series-line", d, stroke: s.color }, svg);
    }

    // Direct labels above each party's peak
    for (const s of SERIES) {
      const peak = DATA[s.key].reduce((a, b) => (b.won > a.won ? b : a));
      const t = el("text", { class: "label", x: x(peak.year), y: y(peak.won) - 14, "text-anchor": "middle" }, svg);
      t.textContent = `${s.key} · ${peak.won}`;
    }

    // Markers (visible dot + larger invisible hit target)
    for (const s of SERIES) {
      for (const r of DATA[s.key]) {
        const g = el("g", { class: "marker-group" }, svg);
        const cx = x(r.year), cy = y(r.won);
        el("circle", { class: "marker", cx, cy, r: 5, fill: s.color }, g);
        const hit = el("circle", { class: "hit", cx, cy, r: 12, tabindex: 0, role: "button",
          "aria-haspopup": "menu",
          "aria-label": `${s.key}, ${r.label}: ${r.won} seats. Open options.` }, g);
        el("circle", { class: "focus-ring", cx, cy, r: 9 }, g);
        const open = (ev) => { ev.stopPropagation(); openMenu(s, r, g, cx, cy); };
        hit.addEventListener("click", open);
        hit.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(ev); }
        });
      }
    }

    // Hover: snap crosshair to nearest election year
    svg.addEventListener("pointermove", (ev) => {
      if (!menu.hidden) return;
      const pt = svg.getBoundingClientRect();
      const px = ((ev.clientX - pt.left) / pt.width) * width;
      const nearest = years.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a));
      crosshair.setAttribute("x1", x(nearest));
      crosshair.setAttribute("x2", x(nearest));
      crosshair.setAttribute("visibility", "visible");
      showTooltip(nearest);
    });
    svg.addEventListener("pointerleave", () => {
      crosshair.setAttribute("visibility", "hidden");
      tooltip.hidden = true;
    });
  }

  // Convert chart (viewBox) coordinates to positions inside the card.
  function toCard(cx, cy) {
    const svgRect = chartEl.querySelector("svg").getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const k = svgRect.width / scale.width;
    return { left: svgRect.left - cardRect.left + cx * k, top: svgRect.top - cardRect.top + cy * k };
  }

  function place(box, cx, cy) {
    const p = toCard(cx, cy);
    box.style.left = "0px";
    box.style.top = "0px";
    const bw = box.offsetWidth, bh = box.offsetHeight;
    const maxLeft = cardEl.clientWidth - bw - 8;
    let left = p.left + 14;
    if (left > maxLeft) left = p.left - bw - 14;
    let top = p.top - bh / 2;
    top = Math.max(8, Math.min(top, cardEl.clientHeight - bh - 8));
    box.style.left = Math.max(8, left) + "px";
    box.style.top = top + "px";
  }

  function showTooltip(year) {
    const rows = SERIES.map((s) => {
      const r = rowFor(s.key, year);
      return `<div class="tt-row"><span class="swatch" style="background:${s.color}"></span>${s.key}<b>${r ? r.won + " seats" : "—"}</b></div>`;
    }).join("");
    tooltip.innerHTML = `<div class="tt-title">${labelFor(year)} general election</div>${rows}`;
    tooltip.hidden = false;
    const ys = SERIES.map((s) => rowFor(s.key, year)).filter(Boolean).map((r) => r.won);
    place(tooltip, scale.x(year), scale.y(Math.max(...ys)));
  }

  function openMenu(series, row, group, cx, cy) {
    tooltip.hidden = true;
    const ch = chartEl.querySelector(".crosshair");
    if (ch) ch.setAttribute("visibility", "hidden");
    setActive(group);
    menu.innerHTML = `<div class="menu-title"><strong>${series.key} · ${row.label}</strong><span>${row.won} seats won of ${row.contested} contested</span></div>`;
    for (const opt of MENU_OPTIONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.innerHTML = opt.label + (opt.ready ? "" : '<span class="soon">coming soon</span>');
      b.addEventListener("click", () => { closeMenu(); showDetails(opt.id, series, row); });
      menu.appendChild(b);
    }
    menu.hidden = false;
    place(menu, cx, cy);
    menu.querySelector("button").focus();
  }

  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    setActive(null);
  }

  function setActive(group) {
    if (activeMarker) activeMarker.classList.remove("active");
    activeMarker = group;
    if (group) group.classList.add("active");
  }

  function showDetails(optionId, series, row) {
    const extra = (DETAILS[series.key] || {})[row.year] || {};
    const opt = MENU_OPTIONS.find((o) => o.id === optionId);
    let body;
    if (optionId === "summary") {
      const prev = DATA[series.key][DATA[series.key].indexOf(row) - 1];
      const change = prev ? row.won - prev.won : null;
      const stats = [
        ["Seats won", row.won],
        ["Seats contested", row.contested],
        ["Strike rate", Math.round((row.won / row.contested) * 100) + "%"],
        ["Change from last election", change == null ? "New" : (change > 0 ? "+" : "") + change],
        ["Votes", fmt(row.votes)],
        ["Vote share", row.voteShare == null ? "—" : row.voteShare + "%"],
      ];
      body = `<dl class="stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
    } else if (optionId === "mps" && extra.mps && extra.mps.length) {
      body = `<table><thead><tr><th>MP</th><th>Constituency</th><th>State</th></tr></thead><tbody>${
        extra.mps.map((p) => `<tr><td>${p.name}</td><td>${p.constituency || ""}</td><td>${p.state || ""}</td></tr>`).join("")
      }</tbody></table>`;
    } else if (optionId === "events" && extra.events && extra.events.length) {
      body = `<ul>${extra.events.map((e) => `<li>${e}</li>`).join("")}</ul>`;
    } else {
      body = `<p class="placeholder">Not added yet. This section will be filled in later (see <code>data/details.js</code>).</p>`;
    }
    detailsEl.innerHTML = `<button type="button" class="close" aria-label="Close details">Close</button>
      <h2>${series.name}: ${opt.label}, ${row.label} (Lok Sabha ${row.lokSabha})</h2>${body}`;
    detailsEl.hidden = false;
    detailsEl.querySelector(".close").addEventListener("click", () => { detailsEl.hidden = true; });
    detailsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderTable() {
    const head = `<tr><th>Election</th><th>Lok Sabha</th>${SERIES.map((s) => `<th>${s.key} seats</th><th>${s.key} vote %</th>`).join("")}</tr>`;
    const body = years.map((yr) => {
      const cells = SERIES.map((s) => {
        const r = rowFor(s.key, yr);
        return `<td>${r ? r.won : "—"}</td><td>${r && r.voteShare != null ? r.voteShare.toFixed(2) : "—"}</td>`;
      }).join("");
      const r = rowFor("CPI", yr) || rowFor("CPI(M)", yr);
      return `<tr><td>${r.label}</td><td>${r.lokSabha}</td>${cells}</tr>`;
    }).join("");
    document.getElementById("table").innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
  }

  document.addEventListener("click", (ev) => { if (!menu.contains(ev.target)) closeMenu(); });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !menu.hidden) {
      const prev = activeMarker;
      closeMenu();
      if (prev) prev.querySelector(".hit").focus();
    }
  });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { closeMenu(); render(); }, 120);
  });

  render();
  renderTable();
})();
