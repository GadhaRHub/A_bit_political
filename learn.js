(function () {
  "use strict";

  const { chapters } = window.LEARN;
  const STORE = "parliament-game-v1";
  const MAJORITY = 272;
  const TOTAL_SEATS = 543;

  const home = document.getElementById("home");
  const deck = document.getElementById("deck");

  const progress = load();
  let state = null; // { chapter, index, correct, answered }

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) { /* private mode */ }
  }
  const wiki = (t) => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_")).replace(/%28/g, "(").replace(/%29/g, ")");
  const quizCount = (ch) => ch.cards.filter((c) => c.type === "quiz").length;

  function h(tag, attrs, html) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k.startsWith("on")) el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    if (html != null) el.innerHTML = html;
    return el;
  }

  // ---------- Home: chapter cards ----------
  function renderHome() {
    deck.hidden = true;
    home.hidden = false;
    home.innerHTML = "";
    const done = chapters.filter((c) => progress[c.id]).length;
    home.appendChild(h("p", { class: "home-progress" }, `${done} of ${chapters.length} chapters done`));
    const grid = h("div", { class: "chapter-grid" });
    chapters.forEach((ch, i) => {
      const p = progress[ch.id];
      const btn = h("button", { type: "button", class: "chapter-card" + (p ? " done" : ""), onclick: () => start(i) },
        `<span class="chapter-num">Chapter ${i + 1}</span>
         <span class="chapter-title">${ch.title}</span>
         <span class="chapter-blurb">${ch.blurb}</span>
         <span class="chapter-meta">${p ? `✓ Done · ${p.correct}/${quizCount(ch)} questions right` : `${ch.cards.length} cards`}</span>`);
      grid.appendChild(btn);
    });
    home.appendChild(grid);
    if (done) {
      home.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => {
        for (const k in progress) delete progress[k];
        save(); renderHome();
      } }, "Reset progress"));
    }
  }

  // ---------- Deck ----------
  function start(i) {
    state = { chapter: i, index: 0, correct: 0, answered: {} };
    home.hidden = true;
    deck.hidden = false;
    renderCard();
    window.scrollTo({ top: 0 });
  }

  function renderCard() {
    const ch = chapters[state.chapter];
    deck.innerHTML = "";

    const top = h("div", { class: "deck-top" });
    top.appendChild(h("button", { type: "button", class: "link-btn", onclick: renderHome }, "← All chapters"));
    top.appendChild(h("span", { class: "deck-title" }, `Chapter ${state.chapter + 1}: ${ch.title}`));
    deck.appendChild(top);

    const dots = h("div", { class: "dots", "aria-hidden": "true" });
    for (let i = 0; i <= ch.cards.length; i++) {
      dots.appendChild(h("span", { class: "dot" + (i < state.index ? " past" : i === state.index ? " now" : "") }));
    }
    deck.appendChild(dots);

    const isEnd = state.index >= ch.cards.length;
    const card = isEnd ? renderEnd(ch) : RENDER[ch.cards[state.index].type](ch.cards[state.index], state.index);
    deck.appendChild(card);

    if (!isEnd) {
      const nav = h("div", { class: "deck-nav" });
      nav.appendChild(h("button", { type: "button", class: "btn secondary", onclick: () => go(-1),
        ...(state.index === 0 ? { disabled: "" } : {}) }, "Back"));
      const next = h("button", { type: "button", class: "btn primary next", onclick: () => go(1) },
        state.index === ch.cards.length - 1 ? "Finish" : "Next");
      const c = ch.cards[state.index];
      if ((c.type === "quiz" || c.type === "order" || c.type === "majority") && !(state.index in state.answered)) {
        next.disabled = true;
      }
      nav.appendChild(next);
      deck.appendChild(nav);
    }
    const focusable = deck.querySelector(".card [tabindex], .card button:not([disabled]), .next:not([disabled])");
    if (focusable) focusable.focus({ preventScroll: true });
  }

  function go(d) {
    const ch = chapters[state.chapter];
    state.index = Math.max(0, Math.min(ch.cards.length, state.index + d));
    if (state.index === ch.cards.length) {
      progress[ch.id] = { correct: state.correct };
      save();
    }
    renderCard();
  }

  function unlockNext() {
    const next = deck.querySelector(".next");
    if (next) { next.disabled = false; next.focus({ preventScroll: true }); }
  }

  const RENDER = {
    info(c) {
      return h("article", { class: "card" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
    },

    flip(c) {
      const card = h("article", { class: "card flip", tabindex: "0", role: "button", "aria-pressed": "false",
        "aria-label": "Flip card" });
      card.innerHTML = `<div class="flip-inner">
          <div class="face front"><h2>${c.front}</h2><span class="hint-text">Tap to turn over</span></div>
          <div class="face back"><h3>${c.front}</h3><p>${c.back}</p></div>
        </div>`;
      const toggle = () => {
        const on = card.classList.toggle("flipped");
        card.setAttribute("aria-pressed", String(on));
      };
      card.addEventListener("click", toggle);
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      return card;
    },

    quiz(c, idx) {
      const card = h("article", { class: "card quiz" }, `<h2>${c.question}</h2>`);
      const list = h("div", { class: "options", role: "group", "aria-label": "Answers" });
      const feedback = h("div", { class: "feedback", "aria-live": "polite" });
      const show = (picked) => {
        [...list.children].forEach((b, i) => {
          b.disabled = true;
          if (i === c.answer) b.classList.add("right");
          else if (i === picked) b.classList.add("wrong");
        });
        const ok = picked === c.answer;
        feedback.innerHTML = `<p class="verdict ${ok ? "ok" : "no"}">${ok ? "✓ Correct" : "✗ Not quite"}</p><p>${c.explain}</p>`;
      };
      c.options.forEach((opt, i) => {
        list.appendChild(h("button", { type: "button", class: "option", onclick: () => {
          if (idx in state.answered) return;
          state.answered[idx] = i;
          if (i === c.answer) state.correct++;
          show(i);
          unlockNext();
        } }, opt));
      });
      card.appendChild(list);
      card.appendChild(feedback);
      if (idx in state.answered) show(state.answered[idx]);
      return card;
    },

    order(c, idx) {
      const card = h("article", { class: "card order" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      const picked = h("ol", { class: "order-picked" });
      const pool = h("div", { class: "order-pool" });
      const feedback = h("div", { class: "feedback", "aria-live": "polite" });
      let next = 0;
      const finish = () => {
        pool.innerHTML = "";
        picked.innerHTML = c.steps.map((s) => `<li class="placed">${s}</li>`).join("");
        feedback.innerHTML = `<p class="verdict ok">✓ That's the journey of a bill.</p>`;
      };
      if (idx in state.answered) {
        finish();
      } else {
        const shuffled = c.steps.map((s, i) => ({ s, i })).sort(() => Math.random() - 0.5);
        if (shuffled.every((x, k) => x.i === k)) shuffled.reverse();
        shuffled.forEach(({ s, i }) => {
          const b = h("button", { type: "button", class: "option", onclick: () => {
            if (i === next) {
              picked.appendChild(h("li", { class: "placed" }, s));
              b.remove();
              next++;
              feedback.innerHTML = "";
              if (next === c.steps.length) {
                state.answered[idx] = true;
                finish();
                unlockNext();
              }
            } else {
              b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
              feedback.innerHTML = `<p class="verdict no">✗ Not yet. What has to happen first?</p>`;
            }
          } }, s);
          pool.appendChild(b);
        });
      }
      card.appendChild(picked);
      card.appendChild(pool);
      card.appendChild(feedback);
      return card;
    },

    majority(c, idx) {
      const card = h("article", { class: "card majority" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      let lead = null;
      const chosen = new Set();

      const leadRow = h("div", { class: "lead-row", role: "group", "aria-label": "Lead party" });
      const meter = h("div", { class: "meter", role: "img" });
      const total = h("p", { class: "meter-total" });
      const chips = h("div", { class: "chips", role: "group", "aria-label": "Partners" });
      const feedback = h("div", { class: "feedback", "aria-live": "polite" });

      const seatsOf = (name) => c.parties.find((p) => p.name === name).seats;
      const sum = () => (lead ? seatsOf(lead) : 0) + [...chosen].reduce((a, n) => a + seatsOf(n), 0);

      function draw() {
        [...leadRow.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.name === lead)));
        const s = sum();
        meter.innerHTML = "";
        if (lead) meter.appendChild(h("div", { class: "seg lead", style: `width:${(seatsOf(lead) / TOTAL_SEATS) * 100}%` }));
        for (const n of chosen) meter.appendChild(h("div", { class: "seg partner", style: `width:${(seatsOf(n) / TOTAL_SEATS) * 100}%` }));
        meter.appendChild(h("div", { class: "mark", style: `left:${(MAJORITY / TOTAL_SEATS) * 100}%` }, "<span>272</span>"));
        meter.setAttribute("aria-label", `${s} of ${TOTAL_SEATS} seats; ${MAJORITY} needed`);
        total.innerHTML = lead
          ? `<b>${s}</b> seats · ${s >= MAJORITY ? "majority reached" : `${MAJORITY - s} more needed`}`
          : "Pick a party to lead.";

        chips.innerHTML = "";
        if (lead) {
          for (const p of c.parties) {
            if (p.name === lead) continue;
            const on = chosen.has(p.name);
            chips.appendChild(h("button", { type: "button", class: "chip" + (on ? " on" : ""), "aria-pressed": String(on),
              onclick: () => { on ? chosen.delete(p.name) : chosen.add(p.name); draw(); } },
              `<span class="chip-name">${p.name}</span><span class="chip-seats">${p.seats}</span><span class="chip-bloc">${p.bloc}</span>`));
          }
        }

        if (lead && s >= MAJORITY) {
          const leadBloc = c.parties.find((p) => p.name === lead).bloc;
          const crossers = [...chosen].filter((n) => { const b = c.parties.find((p) => p.name === n).bloc; return b !== leadBloc && b !== "Other"; });
          let note = `<p class="verdict ok">✓ ${s} seats: you can form a government.</p>`;
          if (crossers.length) {
            note += `<p>On paper that works, but you've brought in parties from the rival alliance (${crossers.join(", ")}). In real life, parties don't always cross over: alliances, ideology and state rivalries get in the way.</p>`;
          }
          feedback.innerHTML = note + `<p>${c.outcome}</p>`;
          if (!(idx in state.answered)) { state.answered[idx] = true; unlockNext(); }
        } else {
          feedback.innerHTML = "";
        }
      }

      c.lead.forEach((l) => {
        leadRow.appendChild(h("button", { type: "button", class: "lead-btn", "data-name": l.name, "aria-pressed": "false",
          onclick: () => { lead = l.name; chosen.clear(); draw(); } }, `Lead with ${l.name} (${l.seats})`));
      });

      card.appendChild(leadRow);
      card.appendChild(meter);
      card.appendChild(total);
      card.appendChild(chips);
      card.appendChild(feedback);
      draw();
      return card;
    },
  };

  function renderEnd(ch) {
    const q = quizCount(ch);
    const nextIdx = chapters.indexOf(ch) + 1;
    const card = h("article", { class: "card end" },
      `<h2>Chapter complete</h2>
       <p class="score">${q ? `${state.correct} of ${q} questions right` : ""}</p>
       <p class="sources">Sources (Wikipedia): ${ch.sources.map((s) => `<a href="${wiki(s)}" target="_blank" rel="noopener">${s}</a>`).join(" · ")}</p>`);
    const row = h("div", { class: "deck-nav" });
    row.appendChild(h("button", { type: "button", class: "btn secondary", onclick: () => start(state.chapter) }, "Play again"));
    if (nextIdx < chapters.length) {
      row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: () => start(nextIdx) }, `Next: ${chapters[nextIdx].title}`));
    } else {
      row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: renderHome }, "All chapters"));
    }
    card.appendChild(row);
    return card;
  }

  renderHome();
})();
