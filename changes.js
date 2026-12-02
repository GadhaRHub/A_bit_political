(function () {
  "use strict";
  const D = window.CHANGES;
  const KINDS = ["Lok Sabha", "Rajya Sabha", "Government", "Legislation", "Party"];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wiki = (t) => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_")).replace(/%28/g, "(").replace(/%29/g, ")").replace(/%2C/g, ",");
  const src = (s) => typeof s === "string" ? `<a href="${wiki(s)}" target="_blank" rel="noopener">${esc(s)}</a>` : `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a>`;
  const fmtDate = (e) => e.approx || new Date(e.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const month = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  document.getElementById("sub").textContent = `By-elections, vacancies, party switches, government and legislation since the 2024 general election. Last checked ${D.updated}.`;
  const on = new Set(KINDS);
  const chips = document.getElementById("chips");
  chips.innerHTML = KINDS.map((k) => `<button type="button" class="chip k-${k.replace(/\s/g, "")}" aria-pressed="true" data-k="${k}">${k} <span>${D.events.filter((e) => e.kind === k).length}</span></button>`).join("");
  for (const b of chips.querySelectorAll("button")) b.addEventListener("click", () => {
    on.has(b.dataset.k) ? on.delete(b.dataset.k) : on.add(b.dataset.k);
    b.setAttribute("aria-pressed", String(on.has(b.dataset.k)));
    render();
  });
  const q = document.getElementById("tl-q");
  q.addEventListener("input", render);

  function render() {
    const t = q.value.trim().toLowerCase();
    const list = D.events.filter((e) => on.has(e.kind) && (!t || `${e.title} ${e.text} ${e.kind}`.toLowerCase().includes(t)))
      .sort((a, b) => b.date.localeCompare(a.date));
    let last = "", html = "";
    for (const e of list) {
      const m = e.approx || month(e.date);
      if (m !== last) { html += `<li class="month"><h2>${esc(m)}</h2></li>`; last = m; }
      html += `<li class="ev"><span class="dot k-${e.kind.replace(/\s/g, "")}" aria-hidden="true"></span>
        <div><p class="meta"><span class="kind k-${e.kind.replace(/\s/g, "")}">${esc(e.kind)}</span> ${esc(fmtDate(e))}</p>
        <h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><p class="src">Source: ${src(e.src)}</p></div></li>`;
    }
    document.getElementById("timeline").innerHTML = html;
    document.getElementById("tl-empty").hidden = list.length > 0;
  }
  render();
})();
