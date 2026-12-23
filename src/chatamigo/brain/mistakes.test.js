import assert from "node:assert/strict";
import { indexedDB } from "fake-indexeddb";
import { createBrainRepository, openBrainDb } from "./db.js";

globalThis.indexedDB = indexedDB;
const db = await openBrainDb({ name: `chatamigo-mistake-test-${Date.now()}` });
const repository = createBrainRepository(db);
const first = await repository.recordMistake({
  learnerForm: "hacer una decisión",
  preferredForm: "tomar una decisión",
  category: "collocation",
  register: "neutral",
  explanation: "En español se toman decisiones.",
  example: "Necesito hacer una decisión.",
  now: new Date("2026-12-22T12:00:00Z"),
});
const second = await repository.recordMistake({
  learnerForm: "hacer una decisión",
  preferredForm: "tomar una decisión",
  category: "collocation",
  register: "neutral",
  example: "Ayer hice una decisión importante.",
  now: new Date("2026-12-23T12:00:00Z"),
});
const mistakes = await repository.getAll("mistakes");
const cards = await repository.getAll("fsrsCards");

assert.equal(first.count, 1);
assert.equal(second.count, 2);
assert.equal(mistakes.length, 1, "recurrence updates one mistake record");
assert.deepEqual(mistakes[0].examples, ["Necesito hacer una decisión.", "Ayer hice una decisión importante."]);
assert.equal(mistakes[0].category, "collocation");
assert.equal(mistakes[0].register, "neutral");
assert.equal(cards.length, 1);
assert.equal(mistakes[0].dueAt, cards[0].due);
assert.equal(cards[0].algorithm, "FSRS-6");

console.log("ok: recurring mistakes aggregate examples and receive an FSRS due date.");
