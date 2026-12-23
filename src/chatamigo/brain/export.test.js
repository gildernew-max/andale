import assert from "node:assert/strict";
import { parseBrainData, serializeBrainData, BRAIN_EXPORT_FORMAT, BRAIN_EXPORT_VERSION } from "./db.js";

const payload = serializeBrainData({
  profile: [{ id: "primary", name: "Dave", levelRange: "B1–B2", apiToken: "do-not-export" }],
  sessions: [{ id: "session:1", startedAt: "2026-12-22T12:00:00.000Z", turns: [{ text: "¿Qué tal?", audioBlob: "raw-audio" }] }],
  vocabEvidence: [{ id: "vocab:cafe", itemId: "cafe", recognition: 1, production: 2, listening: 1 }],
  mistakes: [{ id: "mistake:1", learnerForm: "hacer una decisión", preferredForm: "tomar una decisión", category: "collocation", register: "neutral", count: 2 }],
  fsrsCards: [{ id: "mistake:1", algorithm: "FSRS-6", due: "2026-12-23T12:00:00.000Z", stability: 2 }],
});

assert.equal(payload.format, BRAIN_EXPORT_FORMAT);
assert.equal(payload.version, BRAIN_EXPORT_VERSION);
assert.equal(payload.profile[0].apiToken, undefined, "credentials are excluded");
assert.equal(payload.sessions[0].turns[0].audioBlob, undefined, "audio is excluded");
assert.equal(payload.vocabEvidence[0].production, 2, "vocabulary evidence is included");
assert.equal(payload.mistakes[0].count, 2, "mistake evidence is included");
assert.equal(payload.fsrsCards[0].algorithm, "FSRS-6", "FSRS card is included");
assert.deepEqual(parseBrainData(payload).mistakes, payload.mistakes);
assert.throws(() => parseBrainData({ ...payload, version: 99 }), /Unsupported/);

console.log("ok: ChatAmigo export is versioned, allow-listed, and audio/credentials-free.");
