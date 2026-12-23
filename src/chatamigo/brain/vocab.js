export const VOCAB_EVIDENCE_KINDS = ["recognition", "production", "listening"];

const WEIGHTS = { recognition: 1, production: 3, listening: 1.5 };

export function createVocabEvidence(itemId, now = new Date()) {
  return {
    id: `vocab:${itemId}`,
    itemId,
    recognition: 0,
    production: 0,
    listening: 0,
    score: 0,
    known: false,
    history: [],
    updatedAt: now.toISOString(),
  };
}

export function applyVocabEvidence(previous, { itemId, kind, correct = true, context = null, now = new Date() } = {}) {
  if (!itemId || !VOCAB_EVIDENCE_KINDS.includes(kind)) throw new Error(`Unknown vocabulary evidence kind: ${kind}`);
  const next = previous ? { ...previous, history: [...(previous.history || [])] } : createVocabEvidence(itemId, now);
  next[kind] = (Number(next[kind]) || 0) + (correct ? 1 : 0);
  next.score = VOCAB_EVIDENCE_KINDS.reduce((sum, key) => sum + (Number(next[key]) || 0) * WEIGHTS[key], 0);
  next.known = next.production > 0 && next.score >= 3;
  next.history.push({ kind, correct: Boolean(correct), context, at: now.toISOString() });
  next.updatedAt = now.toISOString();
  return next;
}

export function evidenceWeight(kind) { return WEIGHTS[kind] || 0; }
