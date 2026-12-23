import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WHY_EN_MAX_LENGTH, WHY_ES_MAX_LENGTH, isAccentCasePunctuationOnly, isPresentFutureOvercorrection, postProcessEvaluation, validateEvaluationResponse } from "./protocol.js";

describe("evaluation guardrails", () => {
  it("accepts bilingual rationale and normalizes legacy why as the English gloss", () => {
    const result = validateEvaluationResponse({
      corrections: [
        { classification: "wrong", learnerForm: "hice una decisión", preferredForm: "tomé una decisión", register: "Neutro", whyEs: "En español se toman decisiones.", whyEn: "Spanish uses tomar with decisión." },
        { classification: "less-natural", learnerForm: "obtener café", preferredForm: "pedir café", register: "Neutro", why: "Pedir is more idiomatic here." },
      ],
      recallPrompt: "Vuelve a usar la forma.",
    });
    assert.equal(result.corrections[0].whyEs, "En español se toman decisiones.");
    assert.equal(result.corrections[0].whyEn, "Spanish uses tomar with decisión.");
    assert.equal(result.corrections[1].whyEs, "Pedir is more idiomatic here.");
    assert.equal(result.corrections[1].whyEn, "Pedir is more idiomatic here.");
  });

  it("recognizes accent/case/punctuation-only changes", () => {
    assert.equal(isAccentCasePunctuationOnly({ learnerForm: "cuanto", preferredForm: "¿Cuánto?" }), true);
    assert.equal(isAccentCasePunctuationOnly({ learnerForm: "Le dije la dueña", preferredForm: "Le dije a la dueña" }), false);
  });

  it("drops a scheduled-future present-tense overcorrection", () => {
    assert.equal(isPresentFutureOvercorrection({ learnerForm: "llego el viernes", preferredForm: "llegaré el viernes" }), true);
    assert.equal(isPresentFutureOvercorrection({ learnerForm: "llego ayer", preferredForm: "llegué ayer" }), false);
  });

  it("keeps real grammar first, drops accent-only noise, and repairs English recall", () => {
    const result = postProcessEvaluation({
      corrections: [
        { classification: "less-natural", learnerForm: "cuanto", preferredForm: "cuánto", register: "neutral", why: "Accent" },
        { classification: "wrong", learnerForm: "Le dije la dueña", preferredForm: "Le dije a la dueña", register: "neutral", why: "The personal a is required." },
        { classification: "less-natural", learnerForm: "llego el viernes", preferredForm: "llegaré el viernes", register: "neutral", why: "Future" },
      ],
      recallPrompt: "Use the corrected form in a retrieval prompt.",
    });
    assert.equal(result.corrections.length, 1);
    assert.equal(result.corrections[0].preferredForm, "Le dije a la dueña");
    assert.match(result.recallPrompt, /^¿Cómo dirías/);
  });

  it("trims explanations at a sentence or word boundary", () => {
    const result = postProcessEvaluation({
      corrections: [{
        classification: "wrong",
        learnerForm: "el artículo a",
        preferredForm: "la preposición a",
        register: "Conversational Mexican Spanish",
        whyEs: `${"Después de «prefiero que» va subjuntivo: «sea». ".repeat(20)}Esta cola no debe conservarse.`,
        whyEn: `${"Use the subjunctive after this phrase. ".repeat(20)}This extra gloss must not remain.`,
      }],
      recallPrompt: "Vuelve a usar la forma.",
    });
    assert.ok(result.corrections[0].whyEs.length <= WHY_ES_MAX_LENGTH);
    assert.ok(result.corrections[0].whyEn.length <= WHY_EN_MAX_LENGTH);
    assert.equal(result.corrections[0].whyEs.endsWith("."), true);
    assert.equal(result.corrections[0].register, "Cotidiano mexicano");
  });

  it("normalizes mapped and unknown registers to the six Spanish values", () => {
    const result = validateEvaluationResponse({
      corrections: [
        { classification: "good-regional", learnerForm: "te late", preferredForm: "te late", register: "Colloquial Mexican Spanish", whyEs: "Una frase natural." },
        { classification: "less-natural", learnerForm: "x", preferredForm: "y", register: "old English register text", whyEs: "Una explicación." },
      ],
    });
    assert.equal(result.corrections[0].register, "Coloquial mexicano");
    assert.equal(result.corrections[1].register, "Cotidiano mexicano");
  });

  it("repairs artículo when the explanation is about «a» and keeps missing optional fields usable", () => {
    const result = validateEvaluationResponse({
      corrections: [{ classification: "wrong", learnerForm: "Le dije la dueña", preferredForm: "Le dije a la dueña", whyEs: "El artículo \"a\" marca la persona." }],
    });
    assert.match(result.corrections[0].whyEs, /preposición/);
    assert.doesNotMatch(result.corrections[0].whyEs, /artículo/);
    assert.equal(result.corrections[0].register, "Cotidiano mexicano");
    assert.equal(result.recallPrompt, "");
  });
});
