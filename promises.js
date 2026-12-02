(function () {
  "use strict";
  const D = window.PROMISES;
  const ST = [
    ["done", "Done"], ["ongoing", "Ongoing, kept so far"], ["progress", "In progress"],
    ["notyet", "Not yet achieved"], ["noevidence", "No evidence found"], ["unmeasurable", "Not measurable"],
  ];
  const LABEL = Object.fromEntries(ST);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const count = (k) => D.items.filter((p) => p.status === k).length;

  document.getElementById("sub").textContent =
    `What the BJP promised in its 2024 manifesto, and what has happened since. ${D.items.length} headline promises, last checked ${D.checked}.`;
  document.getElementById("src").href = D.source.url;

  const bar = document.getElementById("bar");
  bar.setAttribute("aria-label", ST.map(([k, l]) => `${l}: ${count(k)}`).join(", "));
  bar.innerHTML = ST.filter(([k]) => count(k)).map(([k, l]) =>
    `<span class="st-${k}" style="flex:${count(k)}" title="${esc(l)}: ${count(k)}">${count(k)}</span>`).join("");

  const on = new Set(ST.map(([k]) => k));
  const chips = document.getElementById("chips");
  chips.innerHTML = ST.map(([k, l]) =>
    `<button type="button" class="chip st-${k}" aria-pressed="true" data-k="${k}">${esc(l)} <span>${count(k)}</span></button>`).join("");
  for (const b of chips.querySelectorAll("button")) b.addEventListener("click", () => {
    // First click isolates one status; later clicks toggle.
    if (on.size === ST.length) { on.clear(); on.add(b.dataset.k); }
    else if (on.has(b.dataset.k)) { on.delete(b.dataset.k); if (!on.size) ST.forEach(([k]) => on.add(k)); }
    else on.add(b.dataset.k);
    for (const c of chips.querySelectorAll("button")) c.setAttribute("aria-pressed", String(on.has(c.dataset.k)));
    render();
  });

  const sel = document.getElementById("section");
  const sections = [...new Set(D.items.map((p) => p.section))];
  sel.innerHTML = `<option value="">All</option>` + sections.map((s) => `<option>${esc(s)}</option>`).join("");
  sel.addEventListener("change", render);
  const q = document.getElementById("q");
  q.addEventListener("input", render);

  function render() {
    const t = q.value.trim().toLowerCase();
    const list = D.items.filter((p) => on.has(p.status) && (!sel.value || p.section === sel.value) &&
      (!t || `${p.title} ${p.quote} ${p.note} ${p.section}`.toLowerCase().includes(t)));
    document.getElementById("list").innerHTML = list.map((p) => `
      <li class="promise st-${p.status}">
        <div class="top"><h3><span class="n">${p.n}.</span>${esc(p.title)}</h3><span class="pill">${esc(LABEL[p.status])}</span></div>
        <p class="sec">${esc(p.section)}</p>
        <blockquote>“${esc(p.quote)}”</blockquote>
        <p>${esc(p.note)}</p>
        ${p.sources.length ? `<p class="src">Sources: ${p.sources.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(" · ")}</p>` : ""}
      </li>`).join("");
    document.getElementById("empty").hidden = list.length > 0;
  }
  render();
})();
