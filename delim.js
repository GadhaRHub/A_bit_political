(function () {
  "use strict";

  const STATES = window.DELIMITATION_STATES;
  const R = window.DELIMITATION_RULES;
  const TODAY = STATES.reduce((a, s) => a + s.seats, 0);

  const chart = document.getElementById("d-chart");
  const tip = document.getElementById("d-tip");
  const card = chart.closest(".card");
  const note = document.getElementById("d-note");
  const summary = document.getElementById("d-summary");
  const sortSel = document.getElementById("d-sort");

  const RULES = {
    bill: { label: "After: the 2026 bill", seats: R.bill,
      note: "Every state's seats go up by 50% (odd numbers rounded up), so each state keeps roughly the same share of the house." },
    pop: { label: "After: by 2011 population", seats: R.pop,
      note: "An illustration: the same 824 seats shared by 2011 census population instead. Faster-growing states gain more; some gain very little." },
  };
  let rule = "bill";

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmtM = (n) => (n / 1e6).toFixed(2) + "M";
  const sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n);

  function rows() {
    const r = RULES[rule];
    const list = STATES.map((s) => {
      const after = r.seats(s);
      return { s, before: s.seats, after, gain: after - s.seats, pct: (after - s.seats) / s.seats,
        shareBefore: s.seats / TODAY, shareAfter: after / R.billTotal };
    });
    const by = sortSel.value;
    list.sort((a, b) => by === "name" ? a.s.name.localeCompare(b.s.name)
      : by === "gain" ? b.gain - a.gain || b.after - a.after
      : by === "pct" ? b.pct - a.pct || b.after - a.after
      : b.after - a.after || a.s.name.localeCompare(b.s.name));
    return list;
  }

  function render() {
    const r = RULES[rule];
    note.textContent = r.note;
    document.getElementById("d-after-label").textContent = `${r.label} (${R.billTotal})`;
    for (const b of document.querySelectorAll(".segmented button")) b.setAttribute("aria-pressed", String(b.dataset.rule === rule));

    const list = rows();
    const max = Math.max(...list.map((x) => Math.max(x.before, x.after)));
    const biggest = [...list].sort((a, b) => b.gain - a.gain)[0];
    const flat = list.filter((x) => x.gain <= 0);
    const minPct = Math.min(...list.map((x) => x.pct));
    summary.innerHTML = `
      <div><b>${TODAY} → ${R.billTotal}</b><span>seats in the Lok Sabha (+${R.billTotal - TODAY})</span></div>
      <div><b>${esc(biggest.s.name)} ${sign(biggest.gain)}</b><span>most seats added</span></div>
      ${flat.length
        ? `<div><b>${flat.length} states/UTs</b><span>gain nothing${flat.some((x) => x.gain < 0) ? ` or lose seats (${flat.filter((x) => x.gain < 0).map((x) => esc(x.s.name)).join(", ")} loses one)` : ""}</span></div>`
        : `<div><b>At least +${Math.round(minPct * 100)}%</b><span>for every state; one-seat states double (1 → 2) because of rounding</span></div>`}`;

    chart.innerHTML = list.map((x) => {
      const lo = (x.before / max) * 100, hi = (x.after / max) * 100;
      const bars = x.gain >= 0
        ? `<span class="d-bar after" style="width:${hi}%"></span><span class="d-bar today" style="width:${lo}%"></span>`
        : `<span class="d-bar today lost" style="width:${lo}%"></span><span class="d-bar after" style="width:${hi}%"></span>`;
      return `<div class="d-row${x.gain < 0 ? " loss" : x.gain === 0 ? " flat" : ""}" role="listitem" tabindex="0" data-name="${esc(x.s.name)}"
          aria-label="${esc(x.s.name)}: ${x.before} seats today, ${x.after} after, change ${sign(x.gain)}">
        <span class="d-name">${esc(x.s.name)}${x.s.ut ? ' <span class="ut">UT</span>' : ""}</span>
        <span class="d-track">${bars}</span>
        <span class="d-nums"><span class="b">${x.before}</span> → <b>${x.after}</b></span>
        <span class="d-gain">${sign(x.gain)}<span> (${x.gain >= 0 ? "+" : "−"}${Math.abs(Math.round(x.pct * 100))}%)</span></span>
      </div>`;
    }).join("");

    for (const row of chart.querySelectorAll(".d-row")) {
      const show = () => showTip(row);
      row.addEventListener("mouseenter", show);
      row.addEventListener("focus", show);
      row.addEventListener("click", show);
      row.addEventListener("mouseleave", () => (tip.hidden = true));
      row.addEventListener("blur", () => (tip.hidden = true));
    }

    renderTable(list);
  }

  function showTip(row) {
    const x = rows().find((y) => y.s.name === row.dataset.name);
    const avgBefore = R.popTotal / TODAY, avgAfter = R.popTotal / R.billTotal;
    const perB = x.s.pop2011 / x.before, perA = x.s.pop2011 / x.after;
    const rel = (v, avg) => { const p = Math.round((v / avg - 1) * 100); return `${p > 0 ? "+" : ""}${p}% vs average`; };
    tip.innerHTML = `<div class="tt-title">${esc(x.s.name)}</div>
      <div class="tt-row">Seats today<b>${x.before}</b></div>
      <div class="tt-row">${RULES[rule].label.replace("After: ", "After, ")}<b>${x.after} (${sign(x.gain)})</b></div>
      <div class="tt-row">Share of the house<b>${(x.shareBefore * 100).toFixed(2)}% → ${(x.shareAfter * 100).toFixed(2)}%</b></div>
      <div class="tt-sub">People per MP (2011 census)</div>
      <div class="tt-row">Today<b>${fmtM(perB)} <span>${rel(perB, avgBefore)}</span></b></div>
      <div class="tt-row">After<b>${fmtM(perA)} <span>${rel(perA, avgAfter)}</span></b></div>`;
    tip.hidden = false;
    const r = row.getBoundingClientRect(), c = card.getBoundingClientRect();
    let top = r.bottom - c.top + 4;
    if (top + tip.offsetHeight > card.clientHeight - 8) top = r.top - c.top - tip.offsetHeight - 4;
    tip.style.top = Math.max(8, top) + "px";
    tip.style.left = Math.max(8, Math.min(r.left - c.left + 140, card.clientWidth - tip.offsetWidth - 8)) + "px";
  }

  function renderTable(list) {
    document.getElementById("d-table").innerHTML = `<table><thead><tr><th>State / UT</th><th>2011 population</th><th>Seats today</th>
      <th>After: the bill</th><th>After: by 2011 population</th></tr></thead><tbody>${
      [...list].sort((a, b) => a.s.name.localeCompare(b.s.name)).map((x) =>
        `<tr><td>${esc(x.s.name)}</td><td>${x.s.pop2011.toLocaleString("en-IN")}</td><td>${x.before}</td><td>${R.bill(x.s)}</td><td>${R.pop(x.s)}</td></tr>`).join("")
    }<tr><th>Total</th><th>${R.popTotal.toLocaleString("en-IN")}</th><th>${TODAY}</th><th>${R.billTotal}</th><th>${R.billTotal}</th></tr></tbody></table>`;
  }

  for (const b of document.querySelectorAll(".segmented button")) {
    b.addEventListener("click", () => { rule = b.dataset.rule; tip.hidden = true; render(); });
  }
  sortSel.addEventListener("change", () => { tip.hidden = true; render(); });
  render();

  // Theory: the chapter's explainer sections, as a readable article
  const ch = (window.LEARN.chapters || []).find((c) => c.id === "delimitation");
  if (ch && ch.theory) {
    const wiki = (t) => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_")).replace(/%28/g, "(").replace(/%29/g, ")").replace(/%2C/g, ",");
    const src = ch.sources.map((x) => typeof x === "string"
      ? `<a href="${wiki(x)}" target="_blank" rel="noopener">${esc(x)}</a>`
      : `<a href="${x.url}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(" · ");
    document.getElementById("theory").innerHTML =
      `<p class="theory-kicker">${esc(ch.special)}</p>` +
      ch.theory.map((t, i) => `<section><h2><span>${i + 1}</span>${t.title}</h2><p>${t.body}</p></section>`).join("") +
      `<div class="theory-next"><a class="btn primary" href="#game">Now play the game →</a><a class="btn secondary" href="#numbers">See seats per state</a></div>
       <p class="theory-sources">Sources: ${src}</p>`;
  }

  // Sub-tabs: #theory (default), #game and #numbers
  const VIEWS = ["theory", "game", "numbers"];
  function showView() {
    const view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "theory";
    for (const a of document.querySelectorAll(".subtabs a")) a.setAttribute("aria-selected", String(a.dataset.view === view));
    for (const v of VIEWS) document.getElementById("view-" + v).hidden = v !== view;
    tip.hidden = true;
  }
  window.addEventListener("hashchange", () => { showView(); window.scrollTo({ top: 0 }); });
  showView();
})();
