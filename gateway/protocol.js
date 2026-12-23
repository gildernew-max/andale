export const TURN_MAX = 5;
export const EVALUATION_MAX_CARDS = 3;
export const CARD_CLASSIFICATIONS = ["wrong", "less-natural", "good-regional"];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function parseJsonContent(content) {
  if (isObject(content)) return content;
  if (typeof content !== "string") throw new Error("Ollama returned non-text content");
  const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error("Ollama returned invalid JSON");
  }
}

export function validateTurnRequest(payload) {
  if (!isObject(payload)) throw new Error("Turn request must be an object");
  if (!isObject(payload.scene) || typeof payload.scene.id !== "string" || typeof payload.scene.description !== "string") {
    throw new Error("Turn request needs a scene id and description");
  }
  if (typeof payload.learnerMessage !== "string" || !payload.learnerMessage.trim()) throw new Error("Turn request needs learnerMessage");
  if (!Number.isInteger(payload.turnNumber) || payload.turnNumber < 1 || payload.turnNumber > TURN_MAX) throw new Error("turnNumber must be 1 through 5");
  if (payload.recentTurns !== undefined && (!Array.isArray(payload.recentTurns) || payload.recentTurns.length > 4)) throw new Error("recentTurns may contain at most four messages");
  return payload;
}

export function validateEvaluateRequest(payload) {
  if (!isObject(payload)) throw new Error("Evaluate request must be an object");
  if (!isObject(payload.scene) || typeof payload.scene.id !== "string") throw new Error("Evaluate request needs a scene id");
  if (!Array.isArray(payload.turns) || payload.turns.length !== TURN_MAX) throw new Error("Evaluate request needs exactly five learner turns");
  if (payload.brainPacket !== undefined && !isObject(payload.brainPacket)) throw new Error("brainPacket must be an object");
  return payload;
}

export function validateTurnResponse(payload) {
  if (!isObject(payload) || typeof payload.partnerText !== "string" || !payload.partnerText.trim()) throw new Error("Invalid turn response schema");
  if (payload.turnNumber !== undefined && (!Number.isInteger(payload.turnNumber) || payload.turnNumber < 1 || payload.turnNumber > TURN_MAX)) throw new Error("Invalid turn number in response");
  return payload;
}

export function validateEvaluationResponse(payload) {
  if (!isObject(payload) || !Array.isArray(payload.corrections) || payload.corrections.length > EVALUATION_MAX_CARDS || typeof payload.recallPrompt !== "string") {
    throw new Error("Invalid evaluation response schema");
  }
  payload.corrections.forEach((card, index) => {
    if (!isObject(card)) throw new Error(`Correction ${index + 1} is not an object`);
    if (!CARD_CLASSIFICATIONS.includes(card.classification)) throw new Error(`Correction ${index + 1} has an invalid classification`);
    for (const key of ["learnerForm", "preferredForm", "register"]) {
      if (typeof card[key] !== "string" || !card[key].trim()) throw new Error(`Correction ${index + 1} needs ${key}`);
    }
    if (![card.whyEs, card.whyEn, card.why].some((value) => typeof value === "string" && value.trim())) {
      throw new Error(`Correction ${index + 1} needs whyEs, whyEn, or legacy why`);
    }
  });
  return { ...payload, corrections: payload.corrections.map(normalizeCorrectionCard) };
}

export function normalizeCorrectionCard(card = {}) {
  const legacyEnglish = typeof card.why === "string" ? card.why.trim() : "";
  const whyEn = String(card.whyEn || legacyEnglish || card.whyEs || "").trim();
  const whyEs = String(card.whyEs || card.whyEn || legacyEnglish || "").trim();
  return { ...card, whyEs, whyEn, ...(legacyEnglish ? { why: legacyEnglish } : {}) };
}

function plainForm(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[¿?¡!.,;:()[\]{}'"“”‘’`´_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isAccentCasePunctuationOnly(card = {}) {
  const learner = plainForm(card.learnerForm);
  const preferred = plainForm(card.preferredForm);
  return Boolean(learner && preferred && learner === preferred && String(card.learnerForm || "") !== String(card.preferredForm || ""));
}

const FUTURE_FORMS = new Set(["llegare", "llegaras", "llegara", "llegaremos", "llegaran", "ire", "iras", "ira", "iremos", "iran", "vendre", "vendras", "vendra", "vendremos", "vendran", "hare", "haras", "hara", "haremos", "haran", "dire", "diras", "dira", "diremos", "diran", "podre", "podras", "podra", "podremos", "podran", "tendre", "tendras", "tendra", "tendremos", "tendran"]);
const PRESENT_FORMS = new Set(["llego", "llegas", "llega", "llegamos", "llegan", "voy", "vas", "va", "vamos", "van", "vengo", "vienes", "viene", "venimos", "vienen", "hago", "haces", "hace", "hacemos", "hacen", "digo", "dices", "dice", "decimos", "dicen", "puedo", "puedes", "puede", "podemos", "pueden", "tengo", "tienes", "tiene", "tenemos", "tienen"]);
const FUTURE_TIME = /\b(manana|el\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)|este\s+(fin de semana|lunes|martes|viernes|sabado)|la proxima|en\s+\w+\s+(dia|semana|mes)|a las)\b/;

export function isPresentFutureOvercorrection(card = {}) {
  const learner = plainForm(card.learnerForm);
  const preferred = plainForm(card.preferredForm);
  if (!learner || !preferred || learner === preferred || !FUTURE_TIME.test(learner)) return false;
  const learnerWords = learner.split(" ");
  const preferredWords = preferred.split(" ");
  if (learnerWords.length !== preferredWords.length) return false;
  const differences = learnerWords.map((word, index) => word === preferredWords[index] ? null : [word, preferredWords[index]]).filter(Boolean);
  return differences.length === 1 && PRESENT_FORMS.has(differences[0][0]) && FUTURE_FORMS.has(differences[0][1]);
}

function spanishRecallFallback(card) {
  if (card?.learnerForm && card?.preferredForm && plainForm(card.learnerForm) !== plainForm(card.preferredForm)) {
    return `¿Cómo dirías «${String(card.learnerForm).trim()}» usando «${String(card.preferredForm).trim()}»?`;
  }
  if (card?.preferredForm) return `Vuelve a usar «${String(card.preferredForm).trim()}» en una frase nueva.`;
  return "Vuelve a usar una frase importante de la conversación.";
}

function looksEnglish(value) {
  const text = String(value || "").trim().toLocaleLowerCase();
  return !text || /\b(how|what|why|use|say|tell|repeat|again|using|prompt|retrieve|recall|learner|corrected form)\b/.test(text) || /^[a-z\s?:,'"“”«».-]+$/.test(text) && !/[¿¡áéíóúñ]/i.test(text);
}

export function postProcessEvaluation(payload = {}) {
  const cards = Array.isArray(payload.corrections) ? payload.corrections.map(normalizeCorrectionCard) : [];
  const processed = cards.filter((card) => !isPresentFutureOvercorrection(card));
  const substantial = processed.filter((card) => !isAccentCasePunctuationOnly(card));
  const ordered = substantial.length ? substantial : processed;
  const topCard = ordered[0];
  return {
    ...payload,
    corrections: ordered.slice(0, EVALUATION_MAX_CARDS),
    recallPrompt: looksEnglish(payload.recallPrompt) ? spanishRecallFallback(topCard) : String(payload.recallPrompt).trim(),
  };
}

export function validateGatewayTurnResponse(payload) {
  return validateTurnResponse(payload);
}

export function validateGatewayEvaluationResponse(payload) {
  return validateEvaluationResponse(payload);
}
