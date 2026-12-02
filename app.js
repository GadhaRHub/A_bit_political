(function () {
  "use strict";

  const DATA = window.LOK_SABHA;
  const DETAILS = window.ELECTION_DETAILS || {};
  const MPS = window.LOK_SABHA_MPS || {};
  // The chart plots seats won or vote share, set by <div id="chart" data-metric="...">.
  const METRICS = {
    seats: { val: (r) => r.won, fmt: (v) => `${v} seats`, tick: (v) => v, step: 10, peakLabel: (v) => v,
      aria: "Line chart of Lok Sabha seats won by CPI and CPI(M) from 1951 to 2024" },
    votes: { val: (r) => r.voteShare, fmt: (v) => `${v.toFixed(2)}%`, tick: (v) => v + "%", step: 2, peakLabel: (v) => v.toFixed(2) + "%",
      aria: "Line chart of national vote share of CPI and CPI(M) from 1951 to 2024" },
  };
  const METRIC = METRICS[document.getElementById("chart").dataset.metric || "seats"];
  const val = METRIC.val;
  const SERIES = [
    { key: "CPI", name: "Communist Party of India", color: "var(--series-cpi)" },
    { key: "CPI(M)", name: "Communist Party of India (Marxist)", color: "var(--series-cpim)" },
  ];
  // Options offered when a marker is clicked. `ready: false` marks ones still to be built.
  const MENU_OPTIONS = [
    { id: "summary", label: "Election summary", ready: true },
    { id: "mps", label: "MPs elected", ready: true },
    { id: "events", label: "Notable events", ready: true },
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
    const maxVal = Math.max(...SERIES.flatMap((s) => DATA[s.key].map(val)));
    // Leave ~10% headroom so the peak labels clear the annotation at the top.
    const yMax = Math.ceil((maxVal * 1.1) / METRIC.step) * METRIC.step;
    const x = (yr) => m.left + ((yr - x0) / (x1 - x0)) * innerW;
    const y = (v) => m.top + innerH - (v / yMax) * innerH;
    scale = { x, y, m, innerW, innerH, width, height };

    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img",
      "aria-label": METRIC.aria }, chartEl);

    // Grid + y axis
    for (let v = 0; v <= yMax; v += METRIC.step) {
      el("line", { class: v === 0 ? "baseline" : "gridline", x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }, svg);
      const t = el("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, svg);
      t.textContent = METRIC.tick(v);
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
      const d = DATA[s.key].map((r, i) => `${i ? "L" : "M"}${x(r.year)},${y(val(r))}`).join("");
      el("path", { class: "series-line", d, stroke: s.color }, svg);
    }

    // Direct labels above each party's peak
    for (const s of SERIES) {
      const peak = DATA[s.key].reduce((a, b) => (val(b) > val(a) ? b : a));
      const t = el("text", { class: "label", x: x(peak.year), y: y(val(peak)) - 14, "text-anchor": "middle" }, svg);
      t.textContent = `${s.key} · ${METRIC.peakLabel(val(peak))}`;
    }

    // Markers (visible dot + larger invisible hit target)
    for (const s of SERIES) {
      for (const r of DATA[s.key]) {
        const g = el("g", { class: "marker-group" }, svg);
        const cx = x(r.year), cy = y(val(r));
        el("circle", { class: "marker", cx, cy, r: 5, fill: s.color }, g);
        const hit = el("circle", { class: "hit", cx, cy, r: 12, tabindex: 0, role: "button",
          "aria-haspopup": "menu",
          "aria-label": `${s.key}, ${r.label}: ${METRIC.fmt(val(r))}. Open options.` }, g);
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
      return `<div class="tt-row"><span class="swatch" style="background:${s.color}"></span>${s.key}<b>${r ? METRIC.fmt(val(r)) : "—"}</b></div>`;
    }).join("");
    tooltip.innerHTML = `<div class="tt-title">${labelFor(year)} general election</div>${rows}`;
    tooltip.hidden = false;
    const ys = SERIES.map((s) => rowFor(s.key, year)).filter(Boolean).map(val);
    place(tooltip, scale.x(year), scale.y(Math.max(...ys)));
  }

  // Markers of the other party close enough to be covered by this one's hit target.
  function overlapping(series, row, cy) {
    return SERIES.map((s) => {
      const r = rowFor(s.key, row.year);
      return r && Math.abs(scale.y(val(r)) - cy) < 20 ? { series: s, row: r } : null;
    }).filter(Boolean);
  }

  function openMenu(series, row, group, cx, cy) {
    tooltip.hidden = true;
    const ch = chartEl.querySelector(".crosshair");
    if (ch) ch.setAttribute("visibility", "hidden");
    setActive(group);
    const choices = overlapping(series, row, cy);
    let current = choices.length > 1 ? null : { series, row };

    const draw = () => {
      menu.innerHTML = "";
      const title = document.createElement("div");
      title.className = "menu-title";
      if (current) {
        title.innerHTML = `<strong>${current.series.key} · ${current.row.label}</strong><span>${current.row.won} seats won of ${current.row.contested} contested · ${current.row.voteShare}% of votes</span>`;
      } else {
        title.innerHTML = `<strong>${row.label}</strong><span>These markers overlap. Which party?</span>`;
      }
      menu.appendChild(title);
      if (!current) {
        for (const c of choices) {
          const b = document.createElement("button");
          b.type = "button";
          b.setAttribute("role", "menuitem");
          b.innerHTML = `<span class="swatch" style="background:${c.series.color}"></span> ${c.series.key} <span class="soon">${METRIC.fmt(val(c.row))}</span>`;
          b.addEventListener("click", (ev) => { ev.stopPropagation(); current = c; draw(); });
          menu.appendChild(b);
        }
      } else {
        for (const opt of MENU_OPTIONS) {
          const b = document.createElement("button");
          b.type = "button";
          b.setAttribute("role", "menuitem");
          b.innerHTML = opt.label + (opt.ready ? "" : '<span class="soon">coming soon</span>');
          const pick = current;
          b.addEventListener("click", () => { closeMenu(); showDetails(opt.id, pick.series, pick.row); });
          menu.appendChild(b);
        }
      }
      menu.hidden = false;
      place(menu, cx, cy);
      menu.querySelector("button").focus();
    };
    draw();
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
    } else if (optionId === "mps") {
      body = renderMps(series, row);
    } else if (optionId === "events") {
      body = renderEvents(row, extra.events || []);
    } else {
      body = `<p class="placeholder">Not added yet. This section will be filled in later (see <code>data/details.js</code>).</p>`;
    }
    detailsEl.innerHTML = `<button type="button" class="close" aria-label="Close details">Close</button>
      <h2>${series.name}: ${opt.label}, ${row.label} (Lok Sabha ${row.lokSabha})</h2>${body}`;
    detailsEl.hidden = false;
    detailsEl.querySelector(".close").addEventListener("click", () => { detailsEl.hidden = true; });
    detailsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function wikiUrl(title) {
    return "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_")).replace(/%2C/g, ",").replace(/%28/g, "(").replace(/%29/g, ")");
  }

  function renderEvents(row, events) {
    if (!events.length) {
      return `<p class="placeholder">No events recorded yet for this election. Add them in <code>data/details.js</code>.</p>`;
    }
    const items = events.map((e) => {
      const text = typeof e === "string" ? e : e.text;
      const src = typeof e === "string" ? "" : e.src;
      const link = src ? ` <a class="src" href="${wikiUrl(src)}" target="_blank" rel="noopener">${escapeHtml(src)}</a>` : "";
      return `<li>${escapeHtml(text)}${link}</li>`;
    }).join("");
    return `<p class="summary">Around the ${row.label} election and during the ${ordinal(row.lokSabha)} Lok Sabha's term.</p><ul class="events">${items}</ul>`;
  }

  function ordinal(n) {
    const s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function renderMps(series, row) {
    const list = ((MPS[series.key] || {})[row.lokSabha] || []).slice();
    if (!list.length) {
      return `<p class="placeholder">No MPs listed yet for this election (see <code>data/mps.js</code>).</p>`;
    }
    list.sort((a, b) => a.state.localeCompare(b.state) || a.constituency.localeCompare(b.constituency));
    const general = list.filter((m) => !m.byElection).length;
    const byCount = list.length - general;
    let summary = `${general} MP${general === 1 ? "" : "s"} elected in the general election`;
    if (byCount) summary += `, plus ${byCount} who won a by-election during the term`;
    let warn = "";
    if (general !== row.won) {
      warn = `<p class="warn">Wikipedia's member list names ${general} ${series.key} MP${general === 1 ? "" : "s"} for this election, but the party's official tally is ${row.won}. The list may be incomplete or include members who changed party. Corrections go in <code>data/mps.js</code>.</p>`;
    }
    const rows = list.map((m) => `<tr><td>${escapeHtml(m.name)}${m.note ? ` <span class="note">(${escapeHtml(m.note)})</span>` : ""}</td><td>${escapeHtml(m.constituency)}</td><td>${escapeHtml(m.state)}</td></tr>`).join("");
    return `<p class="summary">${summary}.</p>${warn}
      <table class="mps"><thead><tr><th>MP</th><th>Constituency</th><th>State</th></tr></thead><tbody>${rows}</tbody></table>`;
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
