// Times Monsters: screens and battle loop. All fact logic lives in facts.js.

import {
  allFacts, factsFor, factsInOrder, classify, record, status, troubleFacts, countKnown, shuffle, flipMaybe, factId, MAX,
} from "./facts.js";
import {
  ZONES, SPEED_GROUPS, CHECKUP_LABELS, STARTER, BOSS, TROUBLE, SPEEDSTER, CATCH_SHARE, MAX_TRIES, ROUND_SIZE,
} from "./schedule.js";
import { load, save, clear } from "../../shared/storage.js";

const KEY = "times-monsters-v1";
const fresh = () => ({ facts: {}, zones: {}, checkups: [], checkupRun: null });
let state = { ...fresh(), ...load(KEY, {}) };
const persist = () => save(KEY, state);

const app = document.getElementById("app");
// What digits and Backspace do right now. Null while no question is waiting.
let input = null;

const zoneState = (zone) => state.zones[zone.id] || (state.zones[zone.id] = { visits: 0, won: false });
const wonZones = () => ZONES.filter((z) => zoneState(z).won);
const leader = () => {
  const won = wonZones();
  return won.length ? won[won.length - 1].monster : STARTER;
};

function show(html) {
  input = null;
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

/** Wire up every [data-go] button on the current screen. */
function actions(map) {
  app.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", () => map[el.dataset.go](el.dataset.arg));
  });
}

// ---------------------------------------------------------------- home

function home() {
  const nextZone = ZONES.find((z) => !zoneState(z).won);
  const trouble = troubleFacts(state.facts).length;
  const team = [STARTER, ...wonZones().map((z) => z.monster)].map((m) => m.emoji).join("");
  show(`
    <div class="topbar">
      <a href="../../">← All games</a>
      <div class="grow"></div>
      <button class="small" data-go="grownups">Grown-ups</button>
    </div>
    <div class="center">
      <h1>Times Monsters</h1>
      <div class="team" title="Your team">${team}</div>
    </div>
    <div class="zones">
      ${ZONES.map((z) => `
        <button class="zone ${zoneState(z).won ? "won" : ""} ${z === nextZone ? "next" : ""}" data-go="zone" data-arg="${z.id}">
          <span class="face">${z.monster.emoji}</span>
          <span class="label">${z.label}</span>
          <span class="name">${z.monster.name}</span>
        </button>`).join("")}
    </div>
    <div class="modes">
      <button data-go="mixup">${BOSS.emoji} Mix-up</button>
      <button data-go="trouble">${TROUBLE.emoji} Trouble facts (${trouble})</button>
      <button data-go="speed">${SPEEDSTER.emoji} Speed round</button>
      <button data-go="checkup">📋 Check-up</button>
    </div>`);
  actions({
    grownups,
    zone: (id) => zoneIntro(ZONES.find((z) => z.id === id)),
    mixup,
    trouble: troubleRound,
    speed: speedMenu,
    checkup: checkupMenu,
  });
}

function message({ emoji, title, text = "", button = "OK", then = home, secondary }) {
  show(`
    <div class="stack center" style="padding-top:6vh">
      <div class="big-emoji">${emoji}</div>
      <h2>${title}</h2>
      <p>${text}</p>
      <div class="row">
        ${secondary ? `<button data-go="secondary">${secondary.label}</button>` : ""}
        <button class="primary" data-primary data-go="then">${button}</button>
      </div>
    </div>`);
  actions({ then, secondary: secondary ? secondary.then : home });
}

// ---------------------------------------------------------------- rounds

/**
 * Ask a list of facts one at a time.
 * opts: foe, title, facts, requeue (slow and missed facts come back),
 * feedback (false for check-ups), keepOrder, startAt, onAnswer, onDone, onQuit.
 */
function runRound(opts) {
  const { foe, title, requeue = false, feedback = true, onDone, onQuit = home } = opts;
  const queue = opts.facts.map((fact) => ({ fact, tries: 0, credit: 0 }));
  const total = queue.length + (opts.startAt || 0);
  const stats = { fast: 0, slow: 0, wrong: 0, asked: 0 };
  const me = leader();

  show(`
    <div class="battle">
      <div class="topbar">
        <button class="small" data-go="quit">${feedback ? "✕ Stop" : "⏸ Pause"}</button>
        <div class="bar grow ${feedback ? "" : "count"}"><div id="bar"></div></div>
        <div class="bartext" id="bartext" ${feedback ? "hidden" : ""}></div>
      </div>
      <div class="field">
        <div class="arena">
          <div class="who">${title}</div>
          ${feedback ? `
          <div class="fighters">
            <div><div class="me">${me.emoji}</div><div class="who">${me.name}</div></div>
            <div><div class="foe" id="foe">${foe.emoji}</div><div class="who">${foe.name}</div></div>
          </div>` : ""}
          <div class="question" id="question"></div>
          <div class="msg" id="msg"></div>
        </div>
        <div>
          <div class="pad" id="pad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${d}</button>`).join("")}
            <button data-d="back" aria-label="Delete">⌫</button>
            <button data-d="0">0</button>
            <button class="ghost" tabindex="-1" aria-hidden="true"></button>
          </div>
          <div class="next-slot" id="next"></div>
        </div>
      </div>
    </div>`);
  actions({ quit: onQuit });

  const el = (id) => document.getElementById(id);
  el("pad").addEventListener("pointerdown", (e) => {
    const key = e.target.closest("[data-d]");
    if (key && input) {
      e.preventDefault();
      input(key.dataset.d);
    }
  });

  function drawBar() {
    if (feedback) {
      const left = queue.reduce((sum, item) => sum + 1 - item.credit, 0);
      el("bar").style.width = `${(100 * left) / opts.facts.length}%`;
      el("bartext").textContent = "";
    } else {
      const done = total - queue.length;
      el("bar").style.width = `${(100 * done) / total}%`;
      el("bartext").textContent = `${done} / ${total}`;
    }
  }

  function animate(name) {
    const foeEl = el("foe");
    if (!foeEl) return;
    foeEl.className = "foe";
    void foeEl.offsetWidth; // restart the animation
    foeEl.classList.add(name);
  }

  function ask() {
    drawBar();
    if (queue.length === 0) {
      input = null;
      onDone(stats);
      return;
    }
    const item = queue[0];
    const shown = opts.keepOrder ? item.fact : flipMaybe(item.fact);
    let typed = "";
    let firstMs = null;
    const started = performance.now();
    const digits = String(item.fact.answer).length;
    const draw = () => {
      el("question").innerHTML = `${shown.a} × ${shown.b} = <span class="answer">${typed || "&nbsp;"}</span>`;
    };
    el("msg").textContent = "";
    el("msg").className = "msg";
    el("next").innerHTML = "";
    draw();

    input = (key) => {
      if (key === "back") {
        typed = typed.slice(0, -1);
        draw();
        return;
      }
      // Three-second rule: the clock stops at the first tap or key press.
      if (firstMs === null) firstMs = performance.now() - started;
      typed += key;
      draw();
      if (typed.length >= digits) answer(item, shown, Number(typed) === item.fact.answer, firstMs);
    };
  }

  function answer(item, shown, correct, ms) {
    input = null;
    queue.shift();
    const result = classify(correct, ms);
    record(state.facts, item.fact.id, result, ms);
    stats[result] += 1;
    stats.asked += 1;
    item.tries += 1;
    if (result !== "fast" && requeue && item.tries < MAX_TRIES) {
      if (result === "slow") item.credit = 0.5;
      queue.splice(Math.min(3, queue.length), 0, item);
    }
    if (opts.onAnswer) opts.onAnswer(item.fact, result);
    persist();

    if (!feedback) {
      ask();
      return;
    }
    drawBar();
    const msg = el("msg");
    if (result === "wrong") {
      animate("bonk");
      msg.className = "msg wrong";
      msg.textContent = `${shown.a} × ${shown.b} = ${item.fact.answer}`;
      el("question").innerHTML = `${shown.a} × ${shown.b} = <span class="answer">${item.fact.answer}</span>`;
      el("next").innerHTML = `<button class="primary" data-primary>Got it</button>`;
      el("next").firstElementChild.addEventListener("click", ask);
      return;
    }
    animate(result === "fast" ? "bighit" : "hit");
    msg.className = `msg ${result}`;
    msg.textContent = result === "fast" ? "⚡ Super hit!" : "👍 Right! Faster next time for a super hit.";
    setTimeout(ask, result === "fast" ? 700 : 1300);
  }

  ask();
}

const tally = (s) => `Quick: ${s.fast} · Slow: ${s.slow} · Missed: ${s.wrong}`;

// ---------------------------------------------------------------- number days

function zoneIntro(zone) {
  const first = zoneState(zone).visits === 0;
  message({
    emoji: zone.monster.emoji,
    title: `A wild ${zone.monster.name} appeared!`,
    text: `${zone.label}. ${first ? "First time here, so the facts come in order. Spot the pattern!" : "Answer fast for super hits."}`,
    button: "Battle!",
    then: () => zoneBattle(zone),
    secondary: { label: "← Back", then: home },
  });
}

function zoneBattle(zone) {
  const zs = zoneState(zone);
  const first = zs.visits === 0;
  zs.visits += 1;
  persist();
  runRound({
    foe: zone.monster,
    title: `${zone.label} battle`,
    facts: first ? factsInOrder(zone.numbers) : shuffle(factsFor(zone.numbers)),
    keepOrder: first,
    requeue: true,
    onDone: () => message({
      emoji: "😵‍💫",
      title: `${zone.monster.name} is worn out!`,
      text: "Now the catch round. Mostly quick answers will catch it.",
      button: "Catch round!",
      then: () => catchRound(zone),
    }),
  });
}

function catchRound(zone) {
  runRound({
    foe: zone.monster,
    title: `${zone.label} catch round`,
    facts: shuffle(factsFor(zone.numbers)),
    onDone: (stats) => {
      const caught = stats.fast >= Math.ceil(stats.asked * CATCH_SHARE);
      if (caught) zoneState(zone).won = true;
      persist();
      message(caught
        ? {
          emoji: zone.monster.emoji,
          title: `${zone.monster.name} joined your team! 🎉`,
          text: `Quick answers: ${stats.fast} of ${stats.asked}.`,
        }
        : {
          emoji: "💨",
          title: `${zone.monster.name} got away!`,
          text: `Quick answers: ${stats.fast} of ${stats.asked}. Come back for another day of ${zone.label}.`,
        });
    },
  });
}

// ---------------------------------------------------------------- other days

function mixup() {
  const played = ZONES.filter((z) => zoneState(z).visits > 0).flatMap((z) => z.numbers);
  if (played.length === 0) {
    message({ emoji: BOSS.emoji, title: "Nothing to mix yet", text: "Battle a number first, then come back." });
    return;
  }
  runRound({
    foe: BOSS,
    title: "Mix-up boss battle",
    facts: shuffle(factsFor(played)).slice(0, ROUND_SIZE),
    requeue: true,
    onDone: (stats) => message({ emoji: "🏆", title: `${BOSS.name} is beaten!`, text: tally(stats) }),
  });
}

function troubleRound() {
  const facts = troubleFacts(state.facts);
  if (facts.length === 0) {
    message({ emoji: "🎉", title: "No trouble facts!", text: "Every fact you have tried, you know fast." });
    return;
  }
  runRound({
    foe: TROUBLE,
    title: "Trouble facts",
    facts: shuffle(facts).slice(0, ROUND_SIZE),
    requeue: true,
    onDone: (stats) => message({ emoji: "💪", title: "Trouble facts tamed!", text: tally(stats) }),
  });
}

function speedMenu() {
  show(`
    <div class="topbar"><button class="small" data-go="home">← Back</button></div>
    <div class="stack center">
      <div class="big-emoji">${SPEEDSTER.emoji}</div>
      <h2>Speed round</h2>
      <div class="modes" style="width:100%">
        ${SPEED_GROUPS.map((g) => `<button data-go="speed" data-arg="${g.id}">${g.label}</button>`).join("")}
      </div>
    </div>`);
  actions({
    home,
    speed: (id) => {
      const group = SPEED_GROUPS.find((g) => g.id === id);
      runRound({
        foe: SPEEDSTER,
        title: `Speed: ${group.label}`,
        facts: shuffle(factsFor(group.numbers)).slice(0, ROUND_SIZE),
        onDone: (stats) => message({ emoji: "🏁", title: "Speed round done!", text: tally(stats) }),
      });
    },
  });
}

// ---------------------------------------------------------------- check-ups

function checkupMenu() {
  const run = state.checkupRun;
  show(`
    <div class="topbar"><button class="small" data-go="home">← Back</button></div>
    <div class="stack center">
      <div class="big-emoji">📋</div>
      <h2>Check-up</h2>
      <p>All 78 facts, mixed up. No hints and no monsters. Just do your best!</p>
      ${run ? `<button class="primary" data-primary data-go="resume">Keep going: ${run.label} (${run.at} of ${run.order.length} done)</button>
               <p>Or start a new one:</p>` : ""}
      <div class="row">
        ${CHECKUP_LABELS.map((l) => `<button data-go="start" data-arg="${l}">${l}</button>`).join("")}
      </div>
    </div>`);
  actions({
    home,
    resume: checkupRun,
    start: (label) => {
      state.checkupRun = { label, order: shuffle(allFacts()).map((f) => f.id), at: 0, known: 0 };
      persist();
      checkupRun();
    },
  });
}

function checkupRun() {
  const run = state.checkupRun;
  const byId = new Map(allFacts().map((f) => [f.id, f]));
  runRound({
    title: `${run.label} check-up`,
    facts: run.order.slice(run.at).map((id) => byId.get(id)),
    startAt: run.at,
    feedback: false,
    onAnswer: (fact, result) => {
      run.at += 1;
      if (result === "fast") run.known += 1;
    },
    onQuit: home,
    onDone: () => {
      state.checkups.push({
        label: run.label,
        date: new Date().toLocaleDateString("en-CA"), // local date, YYYY-MM-DD
        known: run.known,
        total: run.order.length,
      });
      state.checkupRun = null;
      persist();
      message({
        emoji: "⭐",
        title: "Check-up finished!",
        text: `Facts you know: ${run.known} out of ${run.order.length}.`,
      });
    },
  });
}

// ---------------------------------------------------------------- grown-ups

function grownups() {
  const nums = Array.from({ length: MAX }, (_, i) => i + 1);
  show(`
    <div class="topbar"><button class="small" data-go="home">← Back</button><h2 style="margin:0">Grown-ups</h2></div>
    <div class="card center">
      <h2>Facts he knows: ${countKnown(state.facts)} of 78</h2>
      <table class="grid">
        <tr><th>×</th>${nums.map((n) => `<th>${n}</th>`).join("")}</tr>
        ${nums.map((r) => `<tr><th>${r}</th>${nums.map((c) => `<td class="${status(state.facts, factId(r, c))}">${r * c}</td>`).join("")}</tr>`).join("")}
      </table>
      <p class="legend">
        <span style="background:#8fdc9a">knows it</span><span style="background:#ffc078">not yet</span><span style="background:#dfe5f1">not tried</span>
      </p>
      <p>"Knows it" = his latest answer was right and started within three seconds.</p>
    </div>
    <div class="card center">
      <h2>Check-ups</h2>
      ${state.checkups.length ? `
      <table class="scores">
        <tr><th>Check-up</th><th>Date</th><th>Facts he knows</th><th>Out of</th></tr>
        ${state.checkups.map((c) => `<tr><td>${c.label}</td><td>${c.date}</td><td>${c.known}</td><td>${c.total}</td></tr>`).join("")}
      </table>` : "<p>None finished yet.</p>"}
    </div>
    <div class="center"><button class="danger" data-go="reset">Erase all progress</button></div>`);
  actions({
    home,
    reset: () => {
      if (window.confirm("Erase all monsters, fact progress and check-up scores on this device?")) {
        clear(KEY);
        state = fresh();
        home();
      }
    },
  });
}

// ---------------------------------------------------------------- keyboard

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (input && /^[0-9]$/.test(e.key)) {
    e.preventDefault();
    input(e.key);
  } else if (input && e.key === "Backspace") {
    e.preventDefault();
    input("back");
  } else if (e.key === "Enter" || e.key === " ") {
    const primary = app.querySelector("[data-primary]");
    if (primary) {
      e.preventDefault();
      primary.click();
    }
  }
});

home();
