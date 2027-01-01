// Fact engine: pure logic, no DOM. Follows the "Multiplication facts six-week
// schedule" doc: facts 1 to 12, flips dropped (6 x 7 and 7 x 6 are one fact),
// and the three-second rule.

export const MAX = 12;
export const FAST_MS = 3000;
const HISTORY = 5;

/** One id per unordered pair, smaller number first. */
export function factId(a, b) {
  return a <= b ? `${a}x${b}` : `${b}x${a}`;
}

/** All 78 facts, in table order. */
export function allFacts() {
  const facts = [];
  for (let a = 1; a <= MAX; a++) {
    for (let b = a; b <= MAX; b++) {
      facts.push({ id: factId(a, b), a, b, answer: a * b });
    }
  }
  return facts;
}

/** Facts that include any of the given numbers. */
export function factsFor(numbers) {
  return allFacts().filter((f) => numbers.includes(f.a) || numbers.includes(f.b));
}

/**
 * The facts for a number's day in teaching order: n x 1 up to n x 12 for each
 * number in turn, skipping any fact already listed.
 */
export function factsInOrder(numbers) {
  const byId = new Map(allFacts().map((f) => [f.id, f]));
  const seen = new Set();
  const out = [];
  for (const n of numbers) {
    for (let m = 1; m <= MAX; m++) {
      const id = factId(n, m);
      if (!seen.has(id)) {
        seen.add(id);
        out.push({ ...byId.get(id), a: n, b: m });
      }
    }
  }
  return out;
}

/** Three-second rule. ms is the time to the first tap or key press. */
export function classify(correct, ms) {
  if (!correct) return "wrong";
  return ms <= FAST_MS ? "fast" : "slow";
}

/** Record one answer for a fact. Keeps only the last few results. */
export function record(progress, id, result, ms) {
  const entry = progress[id] || (progress[id] = { h: [] });
  entry.h.push({ r: result, ms: Math.round(ms) });
  if (entry.h.length > HISTORY) entry.h.shift();
  return entry;
}

/** "new" = never asked, "known" = last answer was right and quick, else "notyet". */
export function status(progress, id) {
  const entry = progress[id];
  if (!entry || entry.h.length === 0) return "new";
  return entry.h[entry.h.length - 1].r === "fast" ? "known" : "notyet";
}

/** Facts whose last answer was slow or wrong. */
export function troubleFacts(progress) {
  return allFacts().filter((f) => status(progress, f.id) === "notyet");
}

/** Not-yet facts first (shuffled), then the rest (shuffled). */
export function troubleFirst(progress, facts, random = Math.random) {
  const notYet = facts.filter((f) => status(progress, f.id) === "notyet");
  const rest = facts.filter((f) => status(progress, f.id) !== "notyet");
  return [...shuffle(notYet, random), ...shuffle(rest, random)];
}

export function countKnown(progress) {
  return allFacts().filter((f) => status(progress, f.id) === "known").length;
}

export function shuffle(items, random = Math.random) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Show a fact either way round; it is still tracked as one fact. */
export function flipMaybe(fact, random = Math.random) {
  return random() < 0.5 ? { ...fact, a: fact.b, b: fact.a } : fact;
}
