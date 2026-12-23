import { createEmptyCard, FSRS, Rating } from "ts-fsrs";

const scheduler = new FSRS();
export const FSRS_VERSION = "FSRS-6";

export function newFsrsCard(id, now = new Date()) {
  const card = createEmptyCard(now);
  return { id, algorithm: FSRS_VERSION, ...card, due: card.due.toISOString() };
}

export function scheduleFsrsCard(cardRecord, grade = "again", now = new Date()) {
  const rating = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy }[grade] ?? Rating.Again;
  const card = {
    ...cardRecord,
    due: new Date(cardRecord.due),
    ...(cardRecord.last_review ? { last_review: new Date(cardRecord.last_review) } : {}),
  };
  const result = scheduler.next(card, now, rating).card;
  return { ...cardRecord, algorithm: FSRS_VERSION, ...result, due: result.due.toISOString(), ...(result.last_review ? { last_review: result.last_review.toISOString() } : {}) };
}
