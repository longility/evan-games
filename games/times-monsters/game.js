// Times Monsters: screens and battle loop. All fact logic lives in facts.js.

import {
  allFacts, factsFor, factsInOrder, classify, record, status, troubleFacts, troubleFirst, countKnown, shuffle, flipMaybe, factId, MAX,
} from "./facts.js";
import {
  ZONES, SPEED_GROUPS, CHECKUP_LABELS, STARTER, BOSS, TROUBLE, SPEEDSTER, CATCH_SHARE, MAX_TRIES, ROUND_SIZE,
} from "./schedule.js";
import { load, save, clear } from "../../shared/storage.js";
import { play, isMuted, toggleMute } from "../../shared/sound.js";

const KEY = "times-monsters-v1";
const fresh = () => ({ facts: {}, zones: {}, checkups: [], checkupRun: null, days: {} });

/** Local date as YYYY-MM-DD, optionally some days back. */
function dayKey(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-CA");
}

/** Note that he played today and how many facts he knows now. */
function logDay() {
  const day = state.days[dayKey()] || (state.days[dayKey()] = { answered: 0, known: 0 });
  day.answered += 1;
  day.known = countKnown(state.facts);
}

/** The 12 x 12 times table coloured by fact status. Shared by "My facts" and Grown-ups. */
function factGrid() {
  const nums = Array.from({ length: MAX }, (_, i) => i + 1);
  return `
    <table class="grid">
      <tr><th>×</th>${nums.map((n) => `<th>${n}</th>`).join("")}</tr>
      ${nums.map((r) => `<tr><th>${r}</th>${nums.map((c) => `<td class="${status(state.facts, factId(r, c))}">${r * c}</td>`).join("")}</tr>`).join("")}
    </table>
    <p class="legend">
      <span class="known">know it</span><span class="notyet">not yet</span><span class="new">not tried</span>
    </p>`;
}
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

const muteButton = () => `<button class="small" data-go="mute" aria-label="Sound on or off">${isMuted() ? "🔇" : "🔊"}</button>`;

function mute() {
  toggleMute();
  app.querySelector('[data-go="mute"]').textContent = isMuted() ? "🔇" : "🔊";
  play("ok");
}

/** A digit or Backspace from the number pad or the keyboard. */
function press(key) {
  if (!input) return;
  play("tap");
  input(key);
}

const CONFETTI = ["🎉", "⭐", "✨", "🎊", "💛", "💚"];
const confettiHtml = () => `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<span style="left:${Math.round(Math.random() * 96)}%;animation-delay:${(Math.random() * 0.9).toFixed(2)}s">${CONFETTI[i % CONFETTI.length]}</span>`).join("")}</div>`;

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
  const known = countKnown(state.facts);
  const team = [STARTER, ...wonZones().map((z) => z.monster)].map((m) => m.emoji).join("");
  show(`
    <div class="topbar">
      <a href="../../">← All games</a>
      <div class="grow"></div>
      ${muteButton()}
      <button class="small" data-go="grownups">Grown-ups</button>
    </div>
    <div class="center">
      <h1>Times Monsters</h1>
      <div class="team" title="Your team">${team}</div>
      <div class="progress">
        <span class="pill" id="monsters">Monsters ${wonZones().length}/${ZONES.length}</span>
        <div class="bar count grow"><div style="width:${(100 * known) / 78}%"></div></div>
        <span class="pill" id="known">Facts ${known}/78</span>
        <button class="small" data-go="myfacts">My facts</button>
      </div>
    </div>
    <div class="zones">
      ${ZONES.map((z) => `
        <button class="zone ${zoneState(z).won ? "won" : ""} ${z === nextZone ? "next" : ""}" data-go="zone" data-arg="${z.id}">
          <span class="face">${z.monster.emoji}</span>
          <span class="label">${z.label}</span>
          <span class="name">${z.monster.name}${!zoneState(z).won && zoneState(z).last ? ` · ${zoneState(z).last}` : ""}</span>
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
    myfacts,
    mute,
    zone: (id) => zoneIntro(ZONES.find((z) => z.id === id)),
    mixup,
    trouble: troubleRound,
    speed: speedMenu,
    checkup: checkupMenu,
  });
}

function message({ emoji, title, text = "", extra = "", button = "OK", then = home, secondary, sound, confetti }) {
  show(`
    ${confetti ? confettiHtml() : ""}
    <div class="stack center" style="padding-top:6vh">
      <div class="big-emoji">${emoji}</div>
      <h2>${title}</h2>
      <p>${text}</p>
      ${extra}
      <div class="row">
        ${secondary ? `<button data-go="secondary">${secondary.label}</button>` : ""}
        <button class="primary" data-primary data-go="then">${button}</button>
      </div>
    </div>`);
  actions({ then, secondary: secondary ? secondary.then : home });
  if (sound) play(sound);
}

// ---------------------------------------------------------------- rounds

/**
 * Ask a list of facts one at a time.
 * opts: foe, title, facts, requeue (slow and missed facts come back),
 * feedback (false for check-ups), keepOrder, startAt, onAnswer, onDone, onQuit.
 */
function runRound(opts) {
  const { foe, title, requeue = false, feedback = true, onDone, onQuit = home } = opts;
  const queue = opts.facts.map((fact) => ({ fact, tries: 0, credit: 0, missed: false, checked: false }));
  const total = queue.length + (opts.startAt || 0);
  // practise: facts missed or slow in this round, for the recap at the end.
  const stats = { fast: 0, slow: 0, wrong: 0, asked: 0, practise: new Map() };
  const me = leader();

  show(`
    <div class="battle">
      <div class="topbar">
        <button class="small" data-go="quit">${feedback ? "✕ Stop" : "⏸ Pause"}</button>
        <div class="bar grow ${feedback ? "" : "count"}"><div id="bar"></div></div>
        <div class="bartext" id="bartext" ${feedback ? "hidden" : ""}></div>
        ${muteButton()}
      </div>
      <div class="field">
        <div class="arena">
          <div class="who">${title}</div>
          ${feedback ? `
          <div class="fighters">
            <div><div class="me" id="me">${me.emoji}</div><div class="who">${me.name}</div></div>
            <div class="foe-box"><div class="foe" id="foe">${foe.emoji}</div><span class="burst" id="burst"></span><div class="who">${foe.name}</div></div>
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
        </div>
      </div>
    </div>`);
  actions({ quit: onQuit, mute });

  const el = (id) => document.getElementById(id);
  el("pad").addEventListener("pointerdown", (e) => {
    const key = e.target.closest("[data-d]");
    if (key && input) {
      e.preventDefault();
      press(key.dataset.d);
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

  /** Restart a CSS animation on an element by re-adding its class. */
  function restart(node, base, name) {
    if (!node) return;
    node.className = base;
    void node.offsetWidth;
    node.classList.add(name);
  }

  /** Monster reaction plus the matching effect: bighit, hit, bonk or down. */
  function animate(name) {
    restart(el("foe"), "foe", name);
    if (name === "bighit" || name === "hit") {
      el("burst").textContent = name === "bighit" ? "💥" : "✨";
      restart(el("burst"), "burst", name === "bighit" ? "go" : "go-small");
      restart(el("bar"), "", "flash");
    }
    if (name === "bonk") restart(el("me"), "me", "shake");
  }

  function ask() {
    drawBar();
    if (queue.length === 0) {
      input = null;
      if (opts.defeat) {
        // The monster spins down before the result screen.
        animate("down");
        setTimeout(() => onDone(stats), 650);
      } else {
        onDone(stats);
      }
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
    el("question").dataset.mode = "ask";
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
    if (result !== "fast") stats.practise.set(item.fact.id, item.fact);
    if (requeue && item.tries < MAX_TRIES) {
      if (result === "wrong") {
        // Comes back while it is still fresh.
        item.missed = true;
        queue.splice(Math.min(2, queue.length), 0, item);
      } else if (result === "slow") {
        item.credit = Math.max(item.credit, 0.5);
        queue.splice(Math.min(3, queue.length), 0, item);
      } else if (item.missed && !item.checked) {
        // Quick after a miss: one more check at the end of the round.
        item.checked = true;
        item.credit = 0.75;
        queue.push(item);
      }
    }
    logDay();
    if (opts.onAnswer) opts.onAnswer(item.fact, result);
    persist();

    if (!feedback) {
      ask();
      return;
    }
    drawBar();
    if (result === "wrong") {
      play("miss");
      animate("bonk");
      teach(item, shown);
      return;
    }
    play(result === "fast" ? "super" : "hit");
    animate(result === "fast" ? "bighit" : "hit");
    el("msg").textContent = result === "fast" ? "" : "🐢";
    setTimeout(ask, result === "fast" ? 400 : 600);
  }

  /** After a miss: show the whole fact and have him type the answer himself. Not timed, not scored. */
  function teach(item, shown) {
    const target = String(item.fact.answer);
    let typed = "";
    const draw = () => {
      el("question").innerHTML = `${shown.a} × ${shown.b} = <span class="answer">${typed || "&nbsp;"}</span>`;
    };
    el("question").dataset.mode = "copy";
    el("msg").className = "msg teach";
    el("msg").textContent = `${shown.a} × ${shown.b} = ${target}. Now you type it!`;
    draw();
    input = (key) => {
      typed = key === "back" ? typed.slice(0, -1) : typed + key;
      if (typed.length >= target.length && typed !== target) typed = "";
      draw();
      if (typed === target) {
        input = null;
        play("ok");
        setTimeout(ask, 350);
      }
    };
  }

  ask();
}

const tally = (s) => `Quick: ${s.fast} · Slow: ${s.slow} · Missed: ${s.wrong}`;

/** End-of-round list of the facts that were missed or slow, written out in full. */
function recap(...rounds) {
  const facts = new Map(rounds.flatMap((s) => [...s.practise]));
  if (facts.size === 0) return `<p class="recap-title">All quick! ⚡</p>`;
  const sorted = [...facts.values()].sort((x, y) => x.a - y.a || x.b - y.b);
  return `<p class="recap-title">Facts to practise</p>
    <div class="recap">${sorted.map((f) => `<span>${f.a} × ${f.b} = ${f.answer}</span>`).join("")}</div>`;
}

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
    facts: first ? factsInOrder(zone.numbers) : troubleFirst(state.facts, factsFor(zone.numbers)),
    keepOrder: first,
    requeue: true,
    defeat: true,
    onDone: (battle) => message({
      sound: "win",
      emoji: "😵‍💫",
      title: `${zone.monster.name} is worn out!`,
      text: "Now the catch round. Mostly quick answers will catch it.",
      button: "Catch round!",
      then: () => catchRound(zone, battle),
    }),
  });
}

function catchRound(zone, battle) {
  runRound({
    foe: zone.monster,
    title: `${zone.label} catch round`,
    facts: shuffle(factsFor(zone.numbers)),
    onDone: (stats) => {
      const caught = stats.fast >= Math.ceil(stats.asked * CATCH_SHARE);
      const zs = zoneState(zone);
      zs.last = `${stats.fast}/${stats.asked}`;
      if (caught) zs.won = true;
      persist();
      const extra = recap(battle, stats);
      message(caught
        ? {
          emoji: zone.monster.emoji,
          title: `${zone.monster.name} joined your team! 🎉`,
          text: `Quick answers: ${stats.fast} of ${stats.asked}.`,
          extra,
          sound: "fanfare",
          confetti: true,
        }
        : {
          emoji: zone.monster.emoji,
          title: `${zone.monster.name} is almost your friend!`,
          text: `${stats.fast} of ${stats.asked} quick. Come back tomorrow for more ${zone.label}.`,
          extra,
          sound: "nearly",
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
    defeat: true,
    facts: shuffle(factsFor(played)).slice(0, ROUND_SIZE),
    requeue: true,
    onDone: (stats) => message({ emoji: "🏆", title: `${BOSS.name} is beaten!`, text: tally(stats), extra: recap(stats), sound: "win" }),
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
    defeat: true,
    facts: shuffle(facts).slice(0, ROUND_SIZE),
    requeue: true,
    onDone: (stats) => message({ emoji: "💪", title: "Trouble facts tamed!", text: tally(stats), extra: recap(stats), sound: "win" }),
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
        onDone: (stats) => message({ emoji: "🏁", title: "Speed round done!", text: tally(stats), extra: recap(stats), sound: "win" }),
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
        date: dayKey(),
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

function myfacts() {
  const known = countKnown(state.facts);
  show(`
    <div class="topbar"><button class="small" data-go="home">← Back</button><h2 style="margin:0">My facts</h2></div>
    <div class="card center">
      <h2>${known === 78 ? "You know all 78 facts! 🏆" : `You know ${known} of 78 facts`}</h2>
      <p>Answer fast to turn a square green. Turn the whole table green!</p>
      ${factGrid()}
    </div>`);
  actions({ home });
}

function grownups() {
  const DAYS = 14;
  const days = Array.from({ length: DAYS }, (_, i) => dayKey(DAYS - 1 - i));
  const played = days.filter((d) => state.days[d]).length;
  show(`
    <div class="topbar"><button class="small" data-go="home">← Back</button><h2 style="margin:0">Grown-ups</h2></div>
    <div class="card center">
      <h2>Facts he knows: ${countKnown(state.facts)} of 78</h2>
      ${factGrid()}
      <p>"Knows it" = his latest answer was right and started within three seconds.</p>
    </div>
    <div class="card center">
      <h2>Last ${DAYS} days: played on ${played}</h2>
      <div class="days">
        ${days.map((d) => {
    const log = state.days[d];
    const date = new Date(`${d}T12:00:00`);
    const label = `${date.toLocaleDateString(undefined, { weekday: "short" })}<br>${date.getDate()}`;
    return `<div class="day ${log ? "played" : ""}" data-day="${d}">
            <div class="col">${log ? `<div style="height:${Math.max(6, (100 * log.known) / 78)}%"></div>` : ""}</div>
            <strong>${log ? log.known : "–"}</strong>
            <span>${label}</span>
          </div>`;
  }).join("")}
      </div>
      <p>The number is how many facts he knew at the end of that day. A dash means he did not play.</p>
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
    press(e.key);
  } else if (input && e.key === "Backspace") {
    e.preventDefault();
    press("back");
  } else if (e.key === "Enter" || e.key === " ") {
    const primary = app.querySelector("[data-primary]");
    if (primary) {
      e.preventDefault();
      primary.click();
    }
  }
});

home();
