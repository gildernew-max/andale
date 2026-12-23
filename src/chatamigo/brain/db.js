import { applyVocabEvidence } from "./vocab.js";
import { upsertMistake } from "./mistakes.js";
import { newFsrsCard, scheduleFsrsCard } from "./fsrs.js";

export const BRAIN_DB_NAME = "chatamigo-brain";
export const BRAIN_DB_VERSION = 1;
export const BRAIN_STORES = ["profile", "sessions", "vocabEvidence", "mistakes", "fsrsCards"];
export const BRAIN_EXPORT_FORMAT = "chatamigo-brain-export";
export const BRAIN_EXPORT_VERSION = 1;

const forbiddenKey = /audio|blob|secret|token|password|credential|analytics|microphone|raw/i;
const safeKeys = {
  profile: ["id", "name", "levelRange", "regionPreference", "correctionTolerance", "interests", "assessmentEstimate", "skillProfile", "assessmentCompletedAt", "createdAt", "updatedAt"],
  sessions: ["id", "startedAt", "finishedAt", "scenarioId", "conversationSceneId", "turns", "summary", "durationMinutes", "completed", "parts", "reviewItems", "phraseItems"],
  vocabEvidence: ["id", "itemId", "recognition", "production", "listening", "score", "known", "history", "updatedAt"],
  mistakes: ["id", "fingerprint", "learnerForm", "preferredForm", "category", "register", "explanation", "count", "examples", "fsrsCardId", "dueAt", "firstSeenAt", "updatedAt"],
  fsrsCards: ["id", "algorithm", "due", "stability", "difficulty", "scheduled_days", "reps", "lapses", "learning_steps", "state", "last_review"],
};

const makeId = (prefix) => `${prefix}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

export function openBrainDb({ indexedDB: indexedDBApi = globalThis.indexedDB, name = BRAIN_DB_NAME } = {}) {
  if (!indexedDBApi) return Promise.reject(new Error("IndexedDB is unavailable"));
  return new Promise((resolve, reject) => {
    const request = indexedDBApi.open(name, BRAIN_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("profile")) db.createObjectStore("profile", { keyPath: "id" });
      if (!db.objectStoreNames.contains("sessions")) {
        const store = db.createObjectStore("sessions", { keyPath: "id" });
        store.createIndex("startedAt", "startedAt");
      }
      if (!db.objectStoreNames.contains("vocabEvidence")) {
        const store = db.createObjectStore("vocabEvidence", { keyPath: "id" });
        store.createIndex("itemId", "itemId", { unique: true });
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!db.objectStoreNames.contains("mistakes")) {
        const store = db.createObjectStore("mistakes", { keyPath: "id" });
        store.createIndex("fingerprint", "fingerprint", { unique: true });
        store.createIndex("dueAt", "dueAt");
      }
      if (!db.objectStoreNames.contains("fsrsCards")) {
        const store = db.createObjectStore("fsrsCards", { keyPath: "id" });
        store.createIndex("due", "due");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open ChatAmigo Brain"));
  });
}

function transaction(db, stores, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let value;
    try { value = operation(tx); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error || new Error("Brain transaction failed"));
    tx.onabort = () => reject(tx.error || new Error("Brain transaction aborted"));
  });
}

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestAll(request) { return requestValue(request); }

export function createBrainRepository(db) {
  const all = (store) => requestAll(db.transaction(store, "readonly").objectStore(store).getAll());
  const get = (store, id) => requestValue(db.transaction(store, "readonly").objectStore(store).get(id));
  const put = (store, value) => requestValue(db.transaction(store, "readwrite").objectStore(store).put(value)).then(() => value);
  return {
    db,
    get: (store, id) => get(store, id),
    getAll: (store) => all(store),
    put: (store, value) => put(store, value),
    async saveProfile(profile) {
      const existing = await get("profile", "primary");
      return put("profile", { ...existing, id: "primary", ...profile, updatedAt: new Date().toISOString() });
    },
    async getProfile() { return (await get("profile", "primary")) || null; },
    async startSession(session = {}) {
      const record = { id: session.id || makeId("session"), startedAt: session.startedAt || new Date().toISOString(), completed: false, ...session };
      await put("sessions", record);
      return record;
    },
    async finishSession(id, patch = {}) {
      const existing = await get("sessions", id);
      if (!existing) throw new Error(`Unknown session: ${id}`);
      return put("sessions", { ...existing, ...patch, finishedAt: patch.finishedAt || new Date().toISOString(), completed: true });
    },
    async recordVocabEvidence(event) {
      const existing = await get("vocabEvidence", `vocab:${event.itemId}`);
      const next = applyVocabEvidence(existing, event);
      await put("vocabEvidence", next);
      return next;
    },
    async recordMistake(input) {
      const fingerprint = input.fingerprint || `${String(input.learnerForm || "").trim().toLocaleLowerCase()}|${String(input.preferredForm || "").trim().toLocaleLowerCase()}|${String(input.category || "precision").trim().toLocaleLowerCase()}|${String(input.register || "neutral").trim().toLocaleLowerCase()}`;
      const mistakes = await all("mistakes");
      const existing = mistakes.find((item) => item.fingerprint === fingerprint);
      const now = input.now instanceof Date ? input.now : new Date(input.now || Date.now());
      const fsrsCardId = existing?.fsrsCardId || `mistake:${fingerprint}`;
      const oldCard = await get("fsrsCards", fsrsCardId);
      const card = oldCard ? scheduleFsrsCard(oldCard, "again", now) : newFsrsCard(fsrsCardId, now);
      await put("fsrsCards", card);
      const mistake = upsertMistake(existing, input, { now, fsrsCardId, dueAt: card.due });
      await put("mistakes", mistake);
      return mistake;
    },
    async reviewFsrsCard(cardId, grade = "good", now = new Date()) {
      const card = await get("fsrsCards", cardId);
      if (!card) return null;
      const next = scheduleFsrsCard(card, grade, now);
      await put("fsrsCards", next);
      const mistakes = await all("mistakes");
      const mistake = mistakes.find((item) => item.fsrsCardId === cardId);
      if (mistake) await put("mistakes", { ...mistake, dueAt: next.due, updatedAt: new Date(now).toISOString() });
      return next;
    },
    async exportData() {
      const records = {};
      for (const store of BRAIN_STORES) records[store] = await all(store);
      return serializeBrainData(records);
    },
    async importData(payload) {
      const records = parseBrainData(payload);
      await transaction(db, BRAIN_STORES, "readwrite", (tx) => {
        for (const store of BRAIN_STORES) {
          const objectStore = tx.objectStore(store);
          objectStore.clear();
          for (const record of records[store]) objectStore.put(record);
        }
      });
      return records;
    },
  };
}

export async function openBrainRepository(options = {}) { return createBrainRepository(await openBrainDb(options)); }

function safeRecord(store, record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const output = {};
  for (const key of safeKeys[store]) {
    if (forbiddenKey.test(key) || !(key in record)) continue;
    output[key] = safeValue(record[key]);
  }
  return output.id ? output : null;
}

function safeValue(value) {
  if (value == null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(safeValue).filter((item) => item !== undefined);
  if (typeof value === "object") {
    const output = {};
    for (const [key, nested] of Object.entries(value)) if (!forbiddenKey.test(key)) output[key] = safeValue(nested);
    return output;
  }
  return undefined;
}

export function serializeBrainData(records = {}, exportedAt = new Date()) {
  const output = { format: BRAIN_EXPORT_FORMAT, version: BRAIN_EXPORT_VERSION, exportedAt: new Date(exportedAt).toISOString() };
  for (const store of BRAIN_STORES) output[store] = (records[store] || []).map((record) => safeRecord(store, record)).filter(Boolean);
  return output;
}

export function parseBrainData(payload) {
  if (!payload || payload.format !== BRAIN_EXPORT_FORMAT || payload.version !== BRAIN_EXPORT_VERSION) throw new Error("Unsupported ChatAmigo Brain export");
  const records = {};
  for (const store of BRAIN_STORES) records[store] = Array.isArray(payload[store]) ? payload[store].map((record) => safeRecord(store, record)).filter(Boolean) : [];
  return records;
}
