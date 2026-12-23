import { CONVERSATION_SCENES } from "../conversation/scenes.js";
import { CHATAMIGO_PHRASE_DOCTOR } from "../content/phraseDoctor.js";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";

const makeId = (prefix) => `${prefix}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

async function records(repository, store) {
  if (!repository?.getAll) return [];
  try { return await repository.getAll(store); } catch { return []; }
}

function isDue(value, now) {
  return value && new Date(value).getTime() <= now.getTime();
}

export function chooseScene(sessions = [], preferredId) {
  const last = sessions[0]?.conversationSceneId || sessions[0]?.scenarioId || preferredId;
  return CONVERSATION_SCENES.find((scene) => scene.id !== last) || CONVERSATION_SCENES[0];
}

export function makePhraseDoctorItems(mistakes = []) {
  const targeted = mistakes
    .filter((mistake) => mistake.learnerForm && mistake.preferredForm)
    .sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0))
    .slice(0, 3)
    .map((mistake) => ({
      id: `mistake:${mistake.id}`,
      itemId: `mistake:${mistake.id}`,
      awkward: mistake.learnerForm,
      natural: mistake.preferredForm,
      text: mistake.preferredForm,
      diagnosis: mistake.explanation || "Vuelve a usar esta forma en un contexto nuevo.",
      skill: mistake.category || "Precisión",
      register: mistake.register || "Conversacional",
    }));
  return targeted.length ? targeted : CHATAMIGO_PHRASE_DOCTOR.slice(0, 3);
}

export async function readDashboardSnapshot(repository, now = new Date()) {
  const [profile, mistakes, cards, sessions] = await Promise.all([
    repository?.getProfile?.() || null,
    records(repository, "mistakes"),
    records(repository, "fsrsCards"),
    records(repository, "sessions"),
  ]);
  const dueCards = cards.filter((card) => isDue(card.due, now));
  const dueMistakes = mistakes.filter((mistake) => isDue(mistake.dueAt, now));
  const dueIds = new Set(dueCards.map((card) => card.id));
  const dueReviewItems = [...dueCards.map((card) => {
    const mistake = mistakes.find((item) => item.fsrsCardId === card.id);
    return mistake ? { ...mistake, cardId: card.id, kind: "mistake" } : { ...card, cardId: card.id, kind: "review" };
  }), ...dueMistakes.filter((mistake) => !dueIds.has(mistake.fsrsCardId)).map((mistake) => ({ ...mistake, cardId: mistake.fsrsCardId, kind: "mistake" }))].slice(0, 8);
  const recurringMistakes = [...mistakes].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0)).filter((mistake) => Number(mistake.count) > 1).slice(0, 2);
  const scene = chooseScene([...sessions].sort((a, b) => String(b.startedAt || "").localeCompare(String(a.startedAt || ""))));
  return {
    profile: profile || null,
    mistakes,
    sessions,
    dueReviewItems,
    dueCount: dueReviewItems.length,
    recurringMistakes,
    scene,
    phraseItems: makePhraseDoctorItems(mistakes),
  };
}

export async function createDailySession(repository, options = {}) {
  const snapshot = options.snapshot || await readDashboardSnapshot(repository, options.now || new Date());
  const scene = options.scene || snapshot.scene;
  const parts = [
    { id: "review", label: strings.dashboard.review, durationMinutes: 4, itemCount: Math.max(1, Math.min(snapshot.dueReviewItems.length, 4)) },
    { id: "phrase-doctor", label: strings.dashboard.phraseDoctor, durationMinutes: 4, itemCount: Math.min(snapshot.phraseItems.length, 3) },
    { id: "conversation", label: strings.dashboard.conversation, durationMinutes: 4, itemCount: 1, sceneId: scene.id },
  ];
  const record = {
    id: makeId("daily"),
    startedAt: new Date(options.now || Date.now()).toISOString(),
    completed: false,
    scenarioId: scene.id,
    conversationSceneId: scene.id,
    turns: [],
    summary: "Repaso de lo pendiente, una frase recurrente y una conversación breve.",
    durationMinutes: 12,
    parts,
    reviewItems: snapshot.dueReviewItems.map((item) => ({
      id: item.id,
      cardId: item.cardId,
      kind: item.kind,
      itemId: item.itemId || "",
      learnerForm: item.learnerForm || "",
      prompt: item.learnerForm || item.itemId || "Recuerda esta forma",
      preferredForm: item.preferredForm || "",
    })),
    phraseItems: snapshot.phraseItems.map((item) => ({ itemId: item.itemId, awkward: item.awkward, natural: item.natural, diagnosis: item.diagnosis })),
  };
  if (repository?.startSession) await repository.startSession(record);
  return { record, snapshot };
}

export async function completeDailySession(repository, sessionId, summary) {
  if (!repository?.finishSession) return null;
  return repository.finishSession(sessionId, { summary: summary || "Hoy practicaste repaso, naturalidad y conversación." });
}
