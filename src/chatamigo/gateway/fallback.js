import { getScene } from "../conversation/scenes.js";

export const FALLBACK_SOURCE = "scripted-local";

export function scriptedTurn(input = {}) {
  const scene = getScene(input.scene?.id);
  const index = Math.max(0, Math.min(scene.fallbackTurns.length - 1, Number(input.turnNumber || 1) - 1));
  return { partnerText: scene.fallbackTurns[index], turnNumber: Number(input.turnNumber || 1), source: FALLBACK_SOURCE, fallback: true };
}

export function scriptedEvaluation(input = {}) {
  const scene = getScene(input.scene?.id);
  return {
    corrections: scene.fallbackCards.slice(0, 3).map((card, index) => ({ ...card, id: `${scene.id}:fallback:${index + 1}` })),
    recallPrompt: `Vuelve a contar la situación de ${scene.place} usando una de las frases que quieres conservar.`,
    source: FALLBACK_SOURCE,
    fallback: true,
  };
}
