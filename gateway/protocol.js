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
    for (const key of ["learnerForm", "preferredForm", "register", "why"]) {
      if (typeof card[key] !== "string" || !card[key].trim()) throw new Error(`Correction ${index + 1} needs ${key}`);
    }
  });
  return payload;
}

export function validateGatewayTurnResponse(payload) {
  return validateTurnResponse(payload);
}

export function validateGatewayEvaluationResponse(payload) {
  return validateEvaluationResponse(payload);
}
