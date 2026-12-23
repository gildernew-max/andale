import { useMemo, useState } from "react";
import { trimDoctoraBeats } from "../../doctoraWin.js";
import { CHATAMIGO_PHRASE_DOCTOR } from "../content/phraseDoctor.js";
import { gradePhraseDoctorAnswer, PHRASE_GRADES } from "./grader.js";

function resultCopy(result, item) {
  if (result.grade === PHRASE_GRADES.WRONG) return "Esa forma necesita otra pasada. Mira la versión preferida y vuelve a intentarlo en otro contexto.";
  if (result.grade === PHRASE_GRADES.LESS_NATURAL) return "Se entiende y está en la lista, pero la versión preferida suena más humana aquí.";
  return "Sí. Esa es la forma natural para esta situación.";
}

export default function PhraseDoctor({ repository, items = CHATAMIGO_PHRASE_DOCTOR, onClose, embedded = false, onComplete }) {
  const deck = useMemo(() => trimDoctoraBeats(items, { firstDoctora: false }), [items]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const item = deck[index % Math.max(deck.length, 1)] || items[0];
  const isLastItem = index >= deck.length - 1;

  const checkAnswer = () => {
    const next = gradePhraseDoctorAnswer(answer, item);
    setResult(next);
    void repository?.recordVocabEvidence({ itemId: item.itemId, kind: "production", correct: next.grade !== PHRASE_GRADES.WRONG, context: "phrase-doctor" });
    if (next.grade !== PHRASE_GRADES.NATURAL) {
      void repository?.recordMistake({
        learnerForm: answer || "(sin respuesta)",
        preferredForm: item.natural,
        category: next.grade === PHRASE_GRADES.WRONG ? item.skill : "naturalidad",
        register: item.register,
        example: item.awkward,
        explanation: item.diagnosis,
      });
    }
  };

  const nextPhrase = () => {
    if (embedded && isLastItem) {
      onComplete?.();
      return;
    }
    setIndex((value) => (value + 1) % Math.max(deck.length, 1));
    setAnswer("");
    setResult(null);
  };

  return (
    <section className="chatamigo-card" data-testid="chatamigo-phrase-doctor">
      <div className="chatamigo-doctor-header">
        <div>
          <div className="chatamigo-eyebrow">Phrase Doctor</div>
          <h1 className="chatamigo-doctor-title">Que suene humano.</h1>
        </div>
        {onClose && !embedded && <button type="button" className="chatamigo-back" onClick={onClose}>Volver</button>}
      </div>
      {embedded && <div className="chatamigo-phrase-progress" data-testid="chatamigo-phrase-progress">Frase {Math.min(index + 1, deck.length)} de {deck.length}</div>}
      <div className="chatamigo-phrase-label">Versión rígida</div>
      <p className="chatamigo-phrase">{item.awkward}</p>
      <label className="chatamigo-phrase-label" htmlFor="chatamigo-phrase-answer">Tu versión</label>
      <input
        id="chatamigo-phrase-answer"
        className="chatamigo-input"
        data-testid="chatamigo-phrase-answer"
        value={answer}
        onChange={(event) => { setAnswer(event.target.value); if (result) setResult(null); }}
        placeholder="Escribe cómo lo dirías"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
      />
      {result && (
        <div className={`chatamigo-result chatamigo-result--${result.grade === PHRASE_GRADES.LESS_NATURAL ? "less-natural" : result.grade}`} data-testid={`chatamigo-result-${result.grade}`}>
          <div className="chatamigo-result-title">{result.grade === PHRASE_GRADES.WRONG ? "Necesita ajuste" : result.grade === PHRASE_GRADES.LESS_NATURAL ? "Correcta, menos natural" : "Natural"}</div>
          <div className="chatamigo-result-phrase">{item.natural}</div>
          <p className="chatamigo-result-copy">{resultCopy(result, item)}</p>
          <div className="chatamigo-meta"><strong>Registro:</strong> {item.register}</div>
          <div className="chatamigo-meta"><strong>Por qué:</strong> {item.diagnosis}</div>
        </div>
      )}
      <div className="chatamigo-doctor-actions">
        {!result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-check-phrase" onClick={checkAnswer}>Revisar</button>}
        {result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-next-phrase" onClick={nextPhrase}>{embedded && isLastItem ? "Pasar a la conversación" : "Otra frase"}</button>}
      </div>
      <p className="chatamigo-muted">Aprendes la diferencia entre una frase incorrecta, una frase posible y una frase que suena natural en México.</p>
    </section>
  );
}
