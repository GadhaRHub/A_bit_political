(function () {
  "use strict";

  const { chapters, test } = window.LEARN;
  const STATES = window.DELIMITATION_STATES || [];
  const STORE = "parliament-game-v1";
  const MAJORITY = 272;
  const TOTAL_SEATS = 543;

  const home = document.getElementById("home");
  const deck = document.getElementById("deck");
  const aside = document.getElementById("revision");

  const core = chapters.filter((c) => !c.special);
  // A page can host a single chapter: <body data-chapter="delimitation">. Otherwise it shows the core chapters.
  const SINGLE = chapters.find((c) => c.id === document.body.dataset.chapter) || null;
  const pageChapters = SINGLE ? [SINGLE] : core;

  // Seat rules shared by the delimitation cards (defined in data/delimitation.js).
  const SEAT_RULES = window.DELIMITATION_RULES;
  const progress = load();
  let state = null; // { chapter (object), index, correct, answered, test }
  let rev = { filter: "all", index: 0, order: null, flipped: false };

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch (e) { /* private mode */ }
  }
  const wiki = (t) => "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replace(/ /g, "_")).replace(/%28/g, "(").replace(/%29/g, ")").replace(/%2C/g, ",");
  const srcLink = (s) => typeof s === "string"
    ? `<a href="${wiki(s)}" target="_blank" rel="noopener">${s}</a>`
    : `<a href="${s.url}" target="_blank" rel="noopener">${s.title}</a>`;
  const quizCount = (cards) => cards.filter((c) => c.type === "quiz").length;
  const coreDone = () => core.every((c) => progress[c.id]);

  function h(tag, attrs, html) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k.startsWith("on")) el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    }
    if (html != null) el.innerHTML = html;
    return el;
  }

  // ---------- Home ----------
  function renderHome() {
    if (SINGLE) { start(SINGLE, false); return; }
    state = null;
    deck.hidden = true;
    home.hidden = false;
    home.innerHTML = "";
    const done = core.filter((c) => progress[c.id]).length;
    home.appendChild(h("p", { class: "home-progress" }, `${done} of ${core.length} chapters done`));

    const grid = h("div", { class: "chapter-grid" });
    core.forEach((ch, i) => grid.appendChild(chapterCard(ch, `Chapter ${i + 1}`)));
    home.appendChild(grid);

    // Final test
    const t = progress.__test;
    const unlocked = coreDone();
    home.appendChild(h("button", { type: "button", class: "chapter-card test-card" + (unlocked ? "" : " locked"),
      disabled: unlocked ? false : "", onclick: () => startTest() },
      `<span class="chapter-num">${unlocked ? "Unlocked" : "🔒 Locked"}</span>
       <span class="chapter-title">Final test</span>
       <span class="chapter-blurb">${test.length} new, harder questions on everything in the ${core.length} chapters. No hints: answers are revealed at the end.</span>
       <span class="chapter-meta">${unlocked ? (t ? `Best score: ${t.best}/${test.length}` : "Ready when you are") : `Finish all ${core.length} chapters to unlock (${done}/${core.length})`}</span>`));

    if (core.some((c) => progress[c.id]) || progress.__test) {
      home.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => {
        for (const c of core) delete progress[c.id];
        delete progress.__test;
        save(); rev.index = 0; renderHome(); renderRevision();
      } }, "Reset progress"));
    }
  }

  function chapterCard(ch, label, special) {
    const p = progress[ch.id];
    return h("button", { type: "button", class: "chapter-card" + (p ? " done" : "") + (special ? " special" : ""), onclick: () => start(ch) },
      `<span class="chapter-num">${label}</span>
       <span class="chapter-title">${ch.title}</span>
       <span class="chapter-blurb">${ch.blurb}</span>
       <span class="chapter-meta">${p ? `✓ Done · ${p.correct}/${quizCount(ch.cards)} questions right` : `${ch.cards.length} cards`}</span>`);
  }

  // ---------- Deck ----------
  function start(ch, scroll = true) {
    state = { chapter: ch, cards: ch.cards, index: 0, correct: 0, answered: {}, test: false };
    openDeck(scroll);
  }
  function startTest() {
    if (!coreDone()) return;
    const cards = test.map((q) => ({ type: "quiz", ...q }));
    state = { chapter: { id: "__test", title: "Final test" }, cards, index: 0, correct: 0, answered: {}, test: true };
    openDeck();
  }
  function openDeck(scroll = true) {
    home.hidden = true;
    deck.hidden = false;
    renderCard();
    if (scroll) deck.scrollIntoView({ block: "start" });
  }

  function renderCard() {
    const { chapter: ch, cards } = state;
    deck.innerHTML = "";

    const top = h("div", { class: "deck-top" });
    top.appendChild(SINGLE
      ? h("button", { type: "button", class: "link-btn", onclick: () => start(SINGLE) }, "↺ Start again")
      : h("button", { type: "button", class: "link-btn", onclick: renderHome }, "← All chapters"));
    const num = core.indexOf(ch);
    top.appendChild(h("span", { class: "deck-title" }, state.test ? "Final test" : num >= 0 ? `Chapter ${num + 1}: ${ch.title}` : ch.title));
    deck.appendChild(top);

    const dots = h("div", { class: "dots", "aria-hidden": "true" });
    for (let i = 0; i <= cards.length; i++) {
      dots.appendChild(h("span", { class: "dot" + (i < state.index ? " past" : i === state.index ? " now" : "") }));
    }
    deck.appendChild(dots);

    const isEnd = state.index >= cards.length;
    const c = cards[state.index];
    deck.appendChild(isEnd ? (state.test ? renderTestEnd() : renderEnd(ch)) : RENDER[c.type](c, state.index));

    if (!isEnd) {
      const nav = h("div", { class: "deck-nav" });
      nav.appendChild(h("button", { type: "button", class: "btn secondary", onclick: () => go(-1),
        disabled: state.index === 0 || state.test ? "" : false }, "Back"));
      const gated = ["quiz", "order", "majority", "draw", "parliament", "sort"].includes(c.type) && !(state.index in state.answered);
      nav.appendChild(h("button", { type: "button", class: "btn primary next", onclick: () => go(1), disabled: gated ? "" : false },
        state.index === cards.length - 1 ? (state.test ? "See results" : "Finish") : "Next"));
      deck.appendChild(nav);
    }
    const focusable = deck.querySelector(".card [tabindex], .card button:not([disabled]), .next:not([disabled])");
    if (focusable) focusable.focus({ preventScroll: true });
  }

  function go(d) {
    state.index = Math.max(0, Math.min(state.cards.length, state.index + d));
    if (state.index === state.cards.length) {
      if (state.test) {
        const prev = progress.__test;
        progress.__test = { best: Math.max(prev ? prev.best : 0, state.correct), last: state.correct };
      } else {
        progress[state.chapter.id] = { correct: state.correct };
        renderRevision();
      }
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
      return flipCard(c.front, c.back, "card");
    },

    quiz(c, idx) {
      const card = h("article", { class: "card quiz" }, `${state.test ? `<p class="q-count">Question ${idx + 1} of ${state.cards.length}</p>` : ""}<h2>${c.question}</h2>`);
      const list = h("div", { class: "options", role: "group", "aria-label": "Answers" });
      const feedback = h("div", { class: "feedback", "aria-live": "polite" });
      const show = (picked) => {
        [...list.children].forEach((b, i) => {
          b.disabled = true;
          if (state.test) { if (i === picked) b.classList.add("picked"); return; }
          if (i === c.answer) b.classList.add("right");
          else if (i === picked) b.classList.add("wrong");
        });
        if (state.test) { feedback.innerHTML = `<p class="muted">Answer locked in. Results at the end.</p>`; return; }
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

    // Sort statements into buckets (e.g. Lok Sabha / Rajya Sabha / Both); instant feedback per item.
    sort(c, idx) {
      const card = h("article", { class: "card sort" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      const picks = (state.answered[idx] && state.answered[idx].picks) || {};
      const list = h("ol", { class: "sort-list" });
      const tally = h("p", { class: "sort-tally", "aria-live": "polite" });

      function draw() {
        list.innerHTML = "";
        c.items.forEach((it, i) => {
          const done = i in picks;
          const ok = done && picks[i] === it.answer;
          const li = h("li", { class: "sort-item" + (done ? (ok ? " ok" : " no") : "") });
          li.appendChild(h("span", { class: "sort-text" }, it.text));
          const btns = h("span", { class: "sort-btns", role: "group", "aria-label": "Which house" });
          c.buckets.forEach((b, k) => {
            const cls = "sort-btn" + (done && k === it.answer ? " right" : "") + (done && k === picks[i] && !ok ? " wrong" : "");
            btns.appendChild(h("button", { type: "button", class: cls, disabled: done ? "" : false,
              onclick: () => { picks[i] = k; draw(); } }, b));
          });
          li.appendChild(btns);
          if (done && !ok) li.appendChild(h("span", { class: "sort-fix" }, `It's ${c.buckets[it.answer]}`));
          list.appendChild(li);
        });
        const n = Object.keys(picks).length;
        const right = c.items.filter((it, i) => picks[i] === it.answer).length;
        tally.innerHTML = n < c.items.length
          ? `${n} of ${c.items.length} sorted · ${right} right so far`
          : `<span class="verdict ${right === c.items.length ? "ok" : ""}">${right} of ${c.items.length} right.</span> ${right === c.items.length ? "You know your houses." : "The ones you missed show the right house."}`;
        if (n === c.items.length && !(idx in state.answered)) {
          state.answered[idx] = { picks };
          unlockNext();
        }
      }
      card.append(list, tally);
      draw();
      return card;
    },

    // Paint a small grid into constituencies of near-equal population.
    draw(c, idx) {
      const n = c.solution ? Math.max(...c.solution) + 1 : 4;
      const card = h("article", { class: "card draw" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      const assign = new Array(c.cells.length).fill(-1);
      let brush = 0;
      const lo = c.perSeat * (1 - c.tolerance), hi = c.perSeat * (1 + c.tolerance);

      const picker = h("div", { class: "brushes", role: "group", "aria-label": "Constituency" });
      const grid = h("div", { class: "draw-grid", style: `grid-template-columns: repeat(${c.cols}, 1fr)` });
      const tally = h("div", { class: "tally" });
      const feedback = h("div", { class: "feedback", "aria-live": "polite" });
      const tools = h("div", { class: "draw-tools" });

      const connected = (k) => {
        const cells = assign.map((a, i) => (a === k ? i : -1)).filter((i) => i >= 0);
        if (!cells.length) return false;
        const seen = new Set([cells[0]]), stack = [cells[0]];
        while (stack.length) {
          const i = stack.pop(), r = Math.floor(i / c.cols), col = i % c.cols;
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const rr = r + dr, cc = col + dc, j = rr * c.cols + cc;
            if (rr >= 0 && rr < c.rows && cc >= 0 && cc < c.cols && assign[j] === k && !seen.has(j)) { seen.add(j); stack.push(j); }
          }
        }
        return seen.size === cells.length;
      };
      const popOf = (k) => assign.reduce((a, v, i) => a + (v === k ? c.cells[i] : 0), 0);

      function draw() {
        [...picker.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === brush)));
        [...grid.children].forEach((cell, i) => {
          cell.className = "draw-cell" + (assign[i] >= 0 ? ` k${assign[i]}` : "");
          cell.setAttribute("aria-label", `${c.cells[i]} thousand people, ${assign[i] >= 0 ? "constituency " + "ABCD"[assign[i]] : "unassigned"}`);
        });
        let allOk = assign.every((a) => a >= 0);
        tally.innerHTML = "";
        for (let k = 0; k < n; k++) {
          const p = popOf(k), conn = connected(k), ok = p >= lo && p <= hi && conn;
          if (!ok) allOk = false;
          const status = !p ? "empty" : !conn ? "split in pieces" : p < lo ? "too few people" : p > hi ? "too many people" : "✓ within ±10%";
          tally.appendChild(h("div", { class: "tally-row" + (ok ? " ok" : "") },
            `<span class="sw k${k}"></span><b>${"ABCD"[k]}</b><span class="tally-bar"><i style="width:${Math.min(100, (p / (c.perSeat * 1.5)) * 100)}%"></i><em style="left:${(lo / (c.perSeat * 1.5)) * 100}%;width:${((hi - lo) / (c.perSeat * 1.5)) * 100}%"></em></span><span class="tally-num">${p}k</span><span class="tally-status">${status}</span>`));
        }
        const left = assign.filter((a) => a < 0).length;
        if (allOk) {
          feedback.innerHTML = `<p class="verdict ok">✓ Every constituency is connected and within ±10% of 100,000.</p><p>${c.after}</p>`;
          if (!(idx in state.answered)) { state.answered[idx] = true; unlockNext(); }
        } else {
          feedback.innerHTML = left ? `<p class="muted">${left} square${left === 1 ? "" : "s"} still unassigned.</p>` : "";
        }
      }

      for (let k = 0; k < n; k++) {
        picker.appendChild(h("button", { type: "button", class: `brush k${k}`, onclick: () => { brush = k; draw(); } }, `Constituency ${"ABCD"[k]}`));
      }
      c.cells.forEach((v, i) => {
        grid.appendChild(h("button", { type: "button", class: "draw-cell", onclick: () => { assign[i] = assign[i] === brush ? -1 : brush; draw(); } },
          `<span>${v}k</span>`));
      });
      tools.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => { assign.fill(-1); draw(); } }, "Clear"));
      if (c.solution) {
        tools.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => { c.solution.forEach((v, i) => (assign[i] = v)); draw(); } }, "Show one answer"));
      }

      card.append(picker, grid, tally, tools, feedback);
      if (idx in state.answered && c.solution) c.solution.forEach((v, i) => (assign[i] = v));
      draw();
      return card;
    },

    // Parliament board: guess each region's seats before and after delimitation, then reveal.
    parliament(c, idx) {
      const MODES = window.DELIMITATION_MODES || [];
      const SVG = "http://www.w3.org/2000/svg";
      const VERSIONS = [
        { id: "before", tab: "Before", label: "Before: today", total: TOTAL_SEATS, seats: (s) => s.seats,
          note: "Today's 543 seats, fixed on the 1971 census." },
        { id: "bill", tab: "After: the bill", label: "After: the 2026 bill", total: SEAT_RULES.billTotal, seats: SEAT_RULES.bill,
          note: `Every state's seats × 1.5, odd numbers rounded up: ${SEAT_RULES.billTotal} seats.` },
        { id: "pop", tab: "After: by population", label: "After: by 2011 population", total: SEAT_RULES.billTotal, seats: SEAT_RULES.pop,
          note: `The same ${SEAT_RULES.billTotal} seats shared by 2011 census population. An illustration, not a proposal.` },
      ];
      const card = h("article", { class: "card parliament" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      let mode = null, ver = VERSIONS[0], show = "guess";
      let play = {}; // play[version id] = { guess: [], revealed, score }

      const groupsOf = () => {
        const named = new Set(mode.groups.flatMap((g) => g.states || []));
        return mode.groups.map((g) => ({ ...g, members: STATES.filter((st) => (g.rest ? !named.has(st.name) : g.states.includes(st.name))) }));
      };
      const actualFor = (v) => groupsOf().map((g) => g.members.reduce((a, st) => a + v.seats(st), 0));
      const scoreOf = (guess, actual, total) => {
        const off = guess.reduce((a, g, i) => a + Math.abs(g - actual[i]), 0);
        return off === 0 ? 100 : Math.min(99, Math.round(100 * (1 - off / (2 * total))));
      };

      const modeRow = h("div", { class: "mode-grid", role: "group", "aria-label": "How to group the states" });
      const body = h("div", { class: "parl-body" });
      MODES.forEach((m, i) => modeRow.appendChild(h("button", { type: "button", class: "mode-btn", "aria-pressed": "false",
        onclick: () => { mode = m; play = {}; ver = VERSIONS[0]; show = "guess"; draw(); } },
        `<b>${i + 1}.</b> ${m.label}`)));

      // Seat positions for a hemicycle of n seats, ordered left to right so groups form wedges.
      function seatLayout(n, W, H) {
        const rows = Math.max(6, Math.round(Math.sqrt(n / 3.2)));
        const R = Math.min(W / 2, H) - 6, r0 = R * 0.38;
        const radii = Array.from({ length: rows }, (_, i) => r0 + ((R - r0) * i) / (rows - 1));
        const sumR = radii.reduce((a, b) => a + b, 0);
        const counts = radii.map((r) => Math.floor((n * r) / sumR));
        let left = n - counts.reduce((a, b) => a + b, 0);
        for (let i = rows - 1; left > 0; i = (i - 1 + rows) % rows, left--) counts[i]++;
        const seats = [];
        radii.forEach((r, i) => {
          for (let j = 0; j < counts[i]; j++) {
            const a = Math.PI - (Math.PI * (j + 0.5)) / counts[i];
            seats.push({ a, x: W / 2 + r * Math.cos(a), y: H - 4 - r * Math.sin(a) });
          }
        });
        seats.sort((p, q) => q.a - p.a);
        const dot = Math.min(((R - r0) / (rows - 1)) * 0.42, (Math.PI * r0) / counts[0] * 0.42);
        return { seats, dot };
      }

      function board(counts, total, W, H, label) {
        const svg = document.createElementNS(SVG, "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("class", "parl-board");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", label);
        const { seats, dot } = seatLayout(total, W, H);
        let k = 0;
        counts.forEach((cnt, g) => {
          for (let i = 0; i < cnt && k < seats.length; i++, k++) {
            const el = document.createElementNS(SVG, "circle");
            el.setAttribute("cx", seats[k].x.toFixed(1)); el.setAttribute("cy", seats[k].y.toFixed(1)); el.setAttribute("r", dot.toFixed(2));
            el.setAttribute("class", `g${g}`);
            svg.appendChild(el);
          }
        });
        for (; k < seats.length; k++) {
          const el = document.createElementNS(SVG, "circle");
          el.setAttribute("cx", seats[k].x.toFixed(1)); el.setAttribute("cy", seats[k].y.toFixed(1)); el.setAttribute("r", dot.toFixed(2));
          el.setAttribute("class", "empty");
          svg.appendChild(el);
        }
        return svg;
      }

      function draw() {
        [...modeRow.children].forEach((b, i) => b.setAttribute("aria-pressed", String(MODES[i] === mode)));
        body.innerHTML = "";
        if (!mode) { body.appendChild(h("p", { class: "muted" }, "Pick one of the four ways to group the states.")); return; }
        const groups = groupsOf();
        const P = (play[ver.id] = play[ver.id] || { guess: groups.map(() => 0), revealed: false });
        const actual = actualFor(ver);

        // Version tabs
        const tabs = h("div", { class: "ver-tabs", role: "tablist" });
        VERSIONS.forEach((v) => {
          const pv = play[v.id];
          tabs.appendChild(h("button", { type: "button", role: "tab", class: "ver-tab", "aria-selected": String(v === ver),
            onclick: () => { ver = v; show = play[v.id] && play[v.id].revealed ? "actual" : "guess"; draw(); } },
            `${v.tab} <span>${v.total}${pv && pv.revealed && !pv.skipped ? ` · ${pv.score}/100` : ""}</span>`));
        });
        body.appendChild(tabs);
        body.appendChild(h("p", { class: "muted small ver-note" }, ver.note));

        // Board
        const showing = P.revealed && show === "actual" ? actual : P.guess;
        const wrap = h("div", { class: "board-wrap" });
        wrap.appendChild(board(showing, ver.total, 640, 330, `${ver.label}: ${groups.map((g, i) => `${g.name} ${showing[i]}`).join(", ")}`));
        const placed = P.guess.reduce((a, b) => a + b, 0);
        wrap.appendChild(h("div", { class: "board-centre" }, P.revealed && show === "actual"
          ? `<b>${ver.total}</b><span>actual seats</span>`
          : `<b>${placed}</b><span>of ${ver.total} placed</span>`));
        body.appendChild(wrap);
        if (P.revealed && !P.skipped) {
          const sw = h("div", { class: "segmented show-toggle", role: "group", "aria-label": "Board shows" });
          [["actual", "Actual"], ["guess", "My guess"]].forEach(([id, lab]) => sw.appendChild(h("button", { type: "button", "aria-pressed": String(show === id),
            onclick: () => { show = id; draw(); } }, lab)));
          body.appendChild(sw);
        }

        // Controls / results
        const list = h("div", { class: "group-list" });
        groups.forEach((g, i) => {
          const max = P.guess[i] + (ver.total - placed);
          const set = (v) => { if (P.revealed) return; P.guess[i] = Math.max(0, Math.min(max, v)); draw(); };
          const row = h("div", { class: "group-row" });
          row.appendChild(h("div", { class: "group-name" },
            `<span class="sw g${i}"></span><b>${g.name}</b><details><summary>${g.members.length} states/UTs</summary>${g.members.map((m) => m.name).join(", ")}</details>`));
          if (!P.revealed) {
            const ctl = h("div", { class: "group-ctl" });
            ctl.appendChild(h("button", { type: "button", class: "step", "aria-label": `${g.name} minus 10`, onclick: () => set(P.guess[i] - 10) }, "−10"));
            ctl.appendChild(h("button", { type: "button", class: "step", "aria-label": `${g.name} minus 1`, onclick: () => set(P.guess[i] - 1) }, "−1"));
            const range = h("input", { type: "range", min: 0, max: ver.total, value: P.guess[i], "aria-label": `${g.name} seats` });
            range.addEventListener("input", (e) => {
              const v = Math.min(max, +e.target.value);
              P.guess[i] = v; e.target.value = v;
              num.textContent = v;
              refreshLive();
            });
            range.addEventListener("change", () => draw());
            ctl.appendChild(range);
            ctl.appendChild(h("button", { type: "button", class: "step", "aria-label": `${g.name} plus 1`, onclick: () => set(P.guess[i] + 1) }, "+1"));
            ctl.appendChild(h("button", { type: "button", class: "step", "aria-label": `${g.name} plus 10`, onclick: () => set(P.guess[i] + 10) }, "+10"));
            const num = h("span", { class: "group-num" }, String(P.guess[i]));
            ctl.appendChild(num);
            row.appendChild(ctl);
          } else {
            const d = P.guess[i] - actual[i];
            row.appendChild(h("div", { class: "group-res" },
              `<span>You: <b>${P.guess[i]}</b></span><span>Actual: <b>${actual[i]}</b> (${((actual[i] / ver.total) * 100).toFixed(1)}%)</span><span class="${d === 0 ? "exact" : ""}">${d === 0 ? "✓ exact" : (d > 0 ? "+" : "") + d}</span>`));
          }
          list.appendChild(row);
        });
        body.appendChild(list);

        // Live board update while dragging, without rebuilding the controls
        function refreshLive() {
          const svg = wrap.querySelector("svg");
          svg.replaceWith(board(P.guess, ver.total, 640, 330, ver.label));
          const pl = P.guess.reduce((a, b) => a + b, 0);
          wrap.querySelector(".board-centre").innerHTML = `<b>${pl}</b><span>of ${ver.total} placed</span>`;
          foot.querySelector(".remaining").textContent = `${ver.total - pl} seats left to place`;
          foot.querySelector(".reveal").disabled = pl !== ver.total;
        }

        const foot = h("div", { class: "parl-foot" });
        if (!P.revealed) {
          const remaining = ver.total - placed;
          foot.appendChild(h("span", { class: "remaining" }, `${remaining} seats left to place`));
          foot.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => {
            const last = P.guess.length - 1; P.guess[last] += ver.total - P.guess.reduce((a, b) => a + b, 0); draw();
          } }, `Put the rest in "${groups[groups.length - 1].name}"`));
          foot.appendChild(h("button", { type: "button", class: "btn primary reveal", disabled: remaining !== 0 ? "" : false, onclick: () => {
            P.revealed = true; P.score = scoreOf(P.guess, actual, ver.total); show = "actual"; draw();
            if (!(idx in state.answered)) { state.answered[idx] = true; unlockNext(); }
          } }, "Reveal result"));
        } else {
          if (P.skipped) {
            foot.appendChild(h("p", { class: "muted" }, "You skipped guessing this one."));
            foot.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => { P.guess = groups.map(() => 0); P.revealed = false; P.skipped = false; show = "guess"; draw(); } }, "Play it instead"));
          }
          const msg = P.score >= 97 ? "Spot on." : P.score >= 90 ? "Very close." : P.score >= 75 ? "Not bad." : "Surprising, isn't it?";
          if (!P.skipped) {
            foot.appendChild(h("div", { class: "score-box" }, `<b>${P.score}</b><span>/ 100</span><em>${msg}</em>`));
            foot.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => { P.guess = groups.map(() => 0); P.revealed = false; show = "guess"; draw(); } }, "Try again"));
          }
        }
        body.appendChild(foot);

        // Compare versions
        if (P.revealed) {
          const cmp = h("details", { class: "compare", open: "" }, `<summary>Compare with the other versions</summary>`);
          const grid = h("div", { class: "compare-grid" });
          VERSIONS.forEach((v) => {
            const pv = play[v.id];
            const cell = h("div", { class: "compare-cell" + (v === ver ? " current" : "") });
            cell.appendChild(h("p", { class: "compare-title" }, `${v.label} <span>(${v.total})</span>`));
            if (pv && pv.revealed || v === ver) {
              const a = actualFor(v);
              cell.appendChild(board(a, v.total, 320, 165, `${v.label}: ${groups.map((g, i) => `${g.name} ${a[i]}`).join(", ")}`));
              cell.appendChild(h("ul", { class: "compare-list" }, groups.map((g, i) =>
                `<li><span class="sw g${i}"></span><span>${g.name}</span><span><b>${a[i]}</b> · ${((a[i] / v.total) * 100).toFixed(1)}%</span></li>`).join("")));
              if (pv && pv.revealed && !pv.skipped) cell.appendChild(h("p", { class: "muted small" }, `Your score: ${pv.score}/100`));
            } else {
              cell.appendChild(h("div", { class: "compare-locked" }));
              const btns = h("div", { class: "compare-btns" });
              btns.appendChild(h("button", { type: "button", class: "btn secondary sm", onclick: () => { ver = v; show = "guess"; draw(); } }, "Play this one"));
              btns.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => {
                const g0 = groupsOf().map(() => 0);
                play[v.id] = { guess: g0, revealed: true, score: 0, skipped: true }; draw();
              } }, "Just show me"));
              cell.appendChild(btns);
            }
            grid.appendChild(cell);
          });
          cmp.appendChild(grid);
          body.appendChild(cmp);
        }
      }

      card.append(modeRow, body);
      draw();
      return card;
    },

    // Compare rules for sharing Lok Sabha seats among states.
    allocate(c) {
      const card = h("article", { class: "card allocate" }, `<h2>${c.title}</h2><p>${c.body}</p>`);
      const billSeats = SEAT_RULES.bill;
      const billTotal = SEAT_RULES.billTotal;
      const popTotal = SEAT_RULES.popTotal;
      const RULES = [
        { id: "today", label: `Today (${TOTAL_SEATS})`, seats: (s) => s.seats,
          note: "Today's seats, fixed on the 1971 census since 1976." },
        { id: "bill", label: `The bill: +50% (${billTotal})`, seats: billSeats,
          note: "Every state's seats × 1.5, odd numbers rounded up. Shares stay as they are." },
        { id: "pop", label: `By 2011 population (${billTotal})`, seats: SEAT_RULES.pop,
          note: `The same ${billTotal} seats shared out by 2011 census population (largest remainder, at least one seat each). This is an illustration, not a proposal.` },
      ];
      let rule = RULES[1];
      let showAll = false;

      const ruleRow = h("div", { class: "lead-row", role: "group", "aria-label": "Rule" });
      const note = h("p", { class: "muted rule-note" });
      const tableWrap = h("div", { class: "alloc-wrap" });
      const more = h("button", { type: "button", class: "link-btn", onclick: () => { showAll = !showAll; draw(); } });

      function draw() {
        [...ruleRow.children].forEach((b, i) => b.setAttribute("aria-pressed", String(RULES[i] === rule)));
        note.textContent = rule.note;
        const total = STATES.reduce((a, s, i) => a + rule.seats(s, i), 0);
        const avg = popTotal / total;
        const rows = STATES.map((s, i) => ({ s, now: s.seats, n: rule.seats(s, i), per: s.pop2011 / rule.seats(s, i) }));
        const shown = showAll ? rows : rows.slice(0, 15);
        const maxPer = Math.max(...rows.slice(0, 20).map((r) => r.per)) * 1.05;
        tableWrap.innerHTML = `<table class="alloc"><thead><tr><th>State</th><th>Today</th><th>${rule.id === "today" ? "" : "Under rule"}</th><th class="per-h">People per MP (2011 census) <span>│ = national average, ${(avg / 1e6).toFixed(2)}M</span></th></tr></thead><tbody>${
          shown.map((r) => {
            const diff = r.n - r.now;
            const rel = r.per / avg - 1;
            return `<tr><td>${r.s.name}</td><td>${r.now}</td><td>${rule.id === "today" ? "" : `<b>${r.n}</b> <span class="delta">${diff > 0 ? "+" : ""}${diff}</span>`}</td>
              <td class="per"><span class="per-bar"><i style="width:${Math.min(100, (r.per / maxPer) * 100)}%"></i><em style="left:${(avg / maxPer) * 100}%"></em></span><span class="per-num">${(r.per / 1e6).toFixed(2)}M <span class="${Math.abs(rel) < 0.05 ? "" : rel > 0 ? "under" : "over"}">${rel > 0 ? "+" : ""}${Math.round(rel * 100)}%</span></span></td></tr>`;
          }).join("")}</tbody></table>`;
        more.textContent = showAll ? "Show fewer" : `Show all ${rows.length} states and UTs`;
      }

      RULES.forEach((r) => ruleRow.appendChild(h("button", { type: "button", class: "lead-btn", onclick: () => { rule = r; draw(); } }, r.label)));
      card.append(ruleRow, note, tableWrap, more,
        h("p", { class: "muted small" }, "Above the average (+%) means each voter there counts for less; below it (−%) means they count for more. Seats today from Wikipedia's Lok Sabha page; population from the 2011 census."));
      draw();
      return card;
    },
  };

  function flipCard(front, back, cls) {
    const card = h("article", { class: `${cls} flip`, tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": "Flip card" });
    card.innerHTML = `<div class="flip-inner">
        <div class="face front"><h2>${front}</h2><span class="hint-text">Tap to turn over</span></div>
        <div class="face back"><h3>${front}</h3><p>${back}</p></div>
      </div>`;
    const toggle = () => {
      const on = card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", String(on));
      return on;
    };
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    return card;
  }

  function renderEnd(ch) {
    const q = quizCount(ch.cards);
    const i = core.indexOf(ch);
    const next = i >= 0 ? core[i + 1] : null;
    const card = h("article", { class: "card end" },
      `<h2>Chapter complete</h2>
       <p class="score">${q ? `${state.correct} of ${q} questions right` : ""}</p>
       ${ch.review ? `<p class="muted">Its revision cards are now in the panel${window.matchMedia("(min-width: 1000px)").matches ? " on the right" : " below"}.</p>` : ""}
       <p class="sources">Sources: ${ch.sources.map(srcLink).join(" · ")}</p>`);
    const row = h("div", { class: "deck-nav" });
    row.appendChild(h("button", { type: "button", class: "btn secondary", onclick: () => start(ch) }, "Play again"));
    if (next) row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: () => start(next) }, `Next: ${next.title}`));
    else if (i >= 0 && coreDone()) row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: startTest }, "Take the final test"));
    else if (SINGLE && document.body.dataset.after) row.appendChild(h("a", { class: "btn primary next", href: document.body.dataset.afterHref || "#" }, document.body.dataset.after));
    else row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: renderHome }, "All chapters"));
    card.appendChild(row);
    return card;
  }

  function renderTestEnd() {
    const n = state.cards.length;
    const pct = state.correct / n;
    const verdict = pct === 1 ? "Perfect score." : pct >= 0.75 ? "Very good." : pct >= 0.5 ? "Not bad. Check the ones you missed below." : "Worth another look at the chapters.";
    const card = h("article", { class: "card end test-end" },
      `<h2>Final test: ${state.correct} / ${n}</h2><p class="score">${verdict}</p>
       <ol class="review-list">${state.cards.map((c, i) => {
         const picked = state.answered[i];
         const ok = picked === c.answer;
         return `<li class="${ok ? "ok" : "no"}"><p class="rq">${c.question}</p>
           <p><span class="verdict ${ok ? "ok" : "no"}">${ok ? "✓" : "✗"}</span> ${ok ? "" : `You said: ${c.options[picked]}. `}<b>Answer: ${c.options[c.answer]}</b></p>
           <p class="muted">${c.explain}</p></li>`;
       }).join("")}</ol>`);
    const row = h("div", { class: "deck-nav" });
    row.appendChild(h("button", { type: "button", class: "btn secondary", onclick: startTest }, "Retake"));
    row.appendChild(h("button", { type: "button", class: "btn primary next", onclick: renderHome }, "All chapters"));
    card.appendChild(row);
    return card;
  }

  // ---------- Revision panel ----------
  function renderRevision() {
    if (!aside) return;
    const unlocked = pageChapters.filter((c) => progress[c.id] && c.review);
    aside.innerHTML = `<h2>Revision cards</h2>`;
    if (!unlocked.length) {
      aside.appendChild(h("p", { class: "muted" }, "Finish a chapter to unlock its key questions here. Use them to check what you remember."));
      aside.appendChild(h("div", { class: "rev-placeholder", "aria-hidden": "true" }, "<span>?</span>"));
      return;
    }
    if (rev.filter !== "all" && !unlocked.some((c) => c.id === rev.filter)) rev.filter = "all";
    const pool = (rev.filter === "all" ? unlocked : unlocked.filter((c) => c.id === rev.filter))
      .flatMap((c) => c.review.map((r) => ({ ...r, ch: c.title })));
    if (!rev.order || rev.order.length !== pool.length) rev.order = pool.map((_, i) => i);
    rev.index = Math.min(rev.index, pool.length - 1);

    const sel = h("select", { class: "rev-filter", "aria-label": "Which chapter", onchange: (e) => { rev.filter = e.target.value; rev.index = 0; rev.order = null; renderRevision(); } },
      `<option value="all">All finished chapters (${unlocked.reduce((a, c) => a + c.review.length, 0)} cards)</option>` +
      unlocked.map((c) => `<option value="${c.id}"${rev.filter === c.id ? " selected" : ""}>${c.title}</option>`).join(""));
    aside.appendChild(sel);

    const item = pool[rev.order[rev.index]];
    const card = flipCard(item.q, item.a, "rev-card");
    card.insertAdjacentHTML("afterbegin", `<span class="rev-ch">${item.ch}</span>`);
    aside.appendChild(card);

    const nav = h("div", { class: "rev-nav" });
    nav.appendChild(h("button", { type: "button", class: "btn secondary sm", "aria-label": "Previous card",
      onclick: () => { rev.index = (rev.index - 1 + pool.length) % pool.length; renderRevision(); } }, "←"));
    nav.appendChild(h("span", { class: "rev-count" }, `${rev.index + 1} / ${pool.length}`));
    nav.appendChild(h("button", { type: "button", class: "btn secondary sm", "aria-label": "Next card",
      onclick: () => { rev.index = (rev.index + 1) % pool.length; renderRevision(); } }, "→"));
    nav.appendChild(h("button", { type: "button", class: "link-btn", onclick: () => {
      rev.order = pool.map((_, i) => i).sort(() => Math.random() - 0.5); rev.index = 0; renderRevision();
    } }, "Shuffle"));
    aside.appendChild(nav);
  }

  renderHome();
  renderRevision();
})();
