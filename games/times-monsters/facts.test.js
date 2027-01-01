import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allFacts, factId, factsFor, factsInOrder, classify, record, status, troubleFacts, troubleFirst, countKnown, FAST_MS,
} from "./facts.js";

test("there are 78 facts with flips dropped", () => {
  const facts = allFacts();
  assert.equal(facts.length, 78);
  assert.equal(new Set(facts.map((f) => f.id)).size, 78);
  assert.equal(factId(7, 6), factId(6, 7));
});

test("a number's day has its 12 facts, in order", () => {
  assert.equal(factsFor([7]).length, 12);
  const ordered = factsInOrder([7]);
  assert.deepEqual(ordered.map((f) => `${f.a}x${f.b}`).slice(0, 3), ["7x1", "7x2", "7x3"]);
  assert.equal(ordered[7].answer, 56);
  assert.equal(factsInOrder([1, 2]).length, 23);
});

test("three-second rule", () => {
  assert.equal(classify(true, FAST_MS), "fast");
  assert.equal(classify(true, FAST_MS + 1), "slow");
  assert.equal(classify(false, 500), "wrong");
});

test("status follows the latest answer and trouble facts are the not-yet ones", () => {
  const progress = {};
  assert.equal(status(progress, "6x7"), "new");
  record(progress, "6x7", "wrong", 900);
  record(progress, "3x4", "slow", 5000);
  record(progress, "2x2", "fast", 800);
  assert.equal(status(progress, "6x7"), "notyet");
  assert.deepEqual(troubleFacts(progress).map((f) => f.id).sort(), ["3x4", "6x7"]);
  record(progress, "6x7", "fast", 1200);
  assert.equal(status(progress, "6x7"), "known");
  assert.equal(countKnown(progress), 2);
});

test("history is capped", () => {
  const progress = {};
  for (let i = 0; i < 9; i++) record(progress, "1x1", "fast", 100);
  assert.equal(progress["1x1"].h.length, 5);
});

test("a return visit asks the not-yet facts first", () => {
  const progress = {};
  record(progress, "7x8", "wrong", 900);
  record(progress, "6x7", "slow", 4000);
  record(progress, "2x7", "fast", 900);
  const order = troubleFirst(progress, factsFor([7])).map((f) => f.id);
  assert.equal(order.length, 12);
  assert.deepEqual(order.slice(0, 2).sort(), ["6x7", "7x8"]);
});
