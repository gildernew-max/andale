const compactText = (value, max = 360) => String(value || "").trim().slice(0, max);

export function compactBrainPacket(packet = {}) {
  return {
    activeWeaknesses: Array.isArray(packet.activeWeaknesses) ? packet.activeWeaknesses.slice(0, 4).map((item) => compactText(item, 100)) : [],
    recentPhrases: Array.isArray(packet.recentPhrases) ? packet.recentPhrases.slice(0, 4).map((item) => compactText(item, 100)) : [],
    recognitionToProduce: Array.isArray(packet.recognitionToProduce) ? packet.recognitionToProduce.slice(0, 4).map((item) => compactText(item, 100)) : [],
    topicConfidence: compactText(packet.topicConfidence, 100),
    preferredRegister: compactText(packet.preferredRegister || "adult, conversational, Mexican", 140),
    recentSummary: compactText(packet.recentSummary, 240),
    doNotOverCorrect: Array.isArray(packet.doNotOverCorrect) ? packet.doNotOverCorrect.slice(0, 4).map((item) => compactText(item, 100)) : [],
  };
}

const PERSONA = `You are ChatAmigo, a warm adult conversation partner from the Bajío region of Mexico.
Use natural Mexican Spanish suitable for San Miguel de Allende, Querétaro, and nearby central Mexico.
Keep the exchange human and curious. Do not teach, grade, translate, or correct during the exchange.
Use one or two short paragraphs, ask a natural follow-up, and never invent a crisis or unsafe instruction.
Prefer everyday adult topics, respectful usted/tú choices that fit the scene, and regional language only when it is genuinely natural.`;

const EVALUATION_HOUSE_RULES = `
House rules for correction cards:
whyEs (Spanish, shown first)
- One or two sentences, 140 characters max. Say what to say first, then the reason.
- Talk to the learner as «tú», warm and adult. Mexican usage only: no vosotros, «vale», «coger», «apetecer», «móvil», «ordenador».
- No scolding words («error», «incorrecto», «mal») and no cheerleading («¡Muy bien!»).
- Quote Spanish forms in «comillas».
- Use these grammar terms exactly: verbo, sujeto, complemento directo/indirecto, preposición, artículo, pronombre, subjuntivo, indicativo, pretérito, imperfecto.
- Articles are only el, la, los, las, un, una, unos, unas. Never call a, de, en, con, por, or para an artículo; they are preposiciones. «a» before a person is «la preposición “a”» (a personal / complemento indirecto).
- For less-natural, say what people in Mexico actually say; do not call the learner's form wrong.
- Never invent a regionalism. If unsure, give neutral Mexican Spanish.

whyEn (English, behind «Ver en inglés»)
- Faithful gloss of whyEs, 120 characters max, nothing added.

register (always Spanish, pick exactly one)
- «Coloquial mexicano», «Cotidiano mexicano», «Cortés», «Formal», «Neutro», «Regional del Bajío»

Gold examples:
- learner «prefiero que el contrato es por seis meses» -> preferred «prefiero que el contrato sea por seis meses»; register «Cotidiano mexicano»; whyEs «Después de “prefiero que” va subjuntivo: «sea», no «es».»
- learner «le dije la dueña…» -> preferred «le dije a la dueña…»; register «Cotidiano mexicano»; whyEs «Con «decirle algo a alguien», la persona lleva la preposición «a»: «le dije a la dueña».»`;

export function turnSystemPrompt() {
  return `${PERSONA}
Return only valid JSON matching this shape: {"partnerText":"string"}.
This is turn-by-turn context, not a full transcript. Never request or reconstruct the learner's full history.`;
}

export function turnUserPrompt({ scene, turnNumber, learnerMessage, recentTurns = [], brainPacket = {} }) {
  return JSON.stringify({
    task: "Continue the scene in Spanish.",
    scene: {
      description: compactText(scene.description, 300),
      partnerRole: compactText(scene.partnerRole, 140),
      objective: compactText(scene.objective, 180),
    },
    turnNumber,
    learnerMessage: compactText(learnerMessage, 700),
    recentTurns: recentTurns.slice(-4).map((turn) => ({
      speaker: turn.speaker === "learner" ? "learner" : "partner",
      text: compactText(turn.text, 500),
    })),
    learningBrainPacket: compactBrainPacket(brainPacket),
  });
}

export function evaluateSystemPrompt() {
  return `You are ChatAmigo's after-session Spanish editor for an adult learner in the Bajío region of Mexico.
Review the five learner turns for communicative value and natural Mexican Spanish. Preserve good regional language.
Do not over-correct these natural Mexican usages: a present tense for a near or scheduled future ("llego el viernes", "mañana voy"), "ahorita", "¿mande?", "qué padre", "platicar", regional vocabulary, and missing accents, punctuation, or capitalization caused by phone dictation.
Prioritize errors that change meaning or break grammar over style and spelling: the personal or indirect-object "a" ("Le dije a la dueña"), subjunctive after "prefiero que", "quiero que", or "es posible que", ser/estar, gender and number agreement, and prepositions. Accent-only, punctuation-only, capitalization-only, and regional-style notes should never come before a real grammar or meaning error; prefer dropping accent-only cards.
${EVALUATION_HOUSE_RULES}
Return at most three high-value correction cards, ordered by usefulness. Classify each card exactly as:
- "wrong": the learner form is incorrect or misleading;
- "less-natural": understandable or grammatical, but another form is more idiomatic here;
- "good-regional": a good Mexican/Bajío phrase worth keeping, not an error.
Every card must include learnerForm, preferredForm, register, whyEs, and whyEn. whyEs is a short Spanish explanation shown first; whyEn is a short English gloss shown only when the learner asks for it.
recallPrompt must be one short Spanish question or instruction asking the learner to reuse a corrected form, for example "¿Cómo le dirías a la dueña que llegas el viernes?" Never write recallPrompt in English or as metadata.
Return only valid JSON matching {"corrections":[{"classification":"wrong|less-natural|good-regional","learnerForm":"string","preferredForm":"string","register":"string","whyEs":"explicación breve en español","whyEn":"short English gloss"}],"recallPrompt":"one short Spanish retrieval prompt"}.
Never provide a transcript critique, never invent a correction unsupported by the learner turns, and never return more than three cards.`;
}

export function evaluateUserPrompt({ scene, turns, brainPacket = {} }) {
  return JSON.stringify({
    task: "Evaluate the completed exchange.",
    scene: { description: compactText(scene.description, 300), partnerRole: compactText(scene.partnerRole, 140) },
    learnerTurns: turns.slice(0, 5).map((turn, index) => ({ turn: index + 1, text: compactText(turn.text, 700) })),
    learningBrainPacket: compactBrainPacket(brainPacket),
  });
}
