import assert from "node:assert/strict";
import { indexedDB } from "fake-indexeddb";
import { createBrainRepository, openBrainDb } from "./db.js";
import { applyVocabEvidence } from "./vocab.js";

globalThis.indexedDB = indexedDB;
const db = await openBrainDb({ name: `chatamigo-vocab-test-${Date.now()}` });
const repository = createBrainRepository(db);
let evidence = applyVocabEvidence(null, { itemId: "a-lo-mejor", kind: "recognition", now: new Date("2026-12-22T12:00:00Z") });
evidence = applyVocabEvidence(evidence, { itemId: "a-lo-mejor", kind: "production", now: new Date("2026-12-22T12:01:00Z") });
await repository.put("vocabEvidence", evidence);
const stored = await repository.get("vocabEvidence", "vocab:a-lo-mejor");

assert.equal(stored.recognition, 1);
assert.equal(stored.production, 1);
assert.equal(stored.listening, 0);
assert.equal(stored.known, true, "active production crosses the known threshold");
assert.ok(stored.score > stored.recognition, "production contributes more than recognition");
assert.equal((await repository.getAll("vocabEvidence")).length, 1);

console.log("ok: vocabulary tracks recognition, production, and listening separately.");
