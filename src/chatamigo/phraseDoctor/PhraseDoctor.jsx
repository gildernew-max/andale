import { useMemo, useState } from "react";
import { trimDoctoraBeats } from "../../doctoraWin.js";
import { CHATAMIGO_PHRASE_DOCTOR } from "../content/phraseDoctor.js";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";
import { gradePhraseDoctorAnswer, PHRASE_GRADES } from "./grader.js";

function resultCopy(result, item) {
  if (result.grade === PHRASE_GRADES.WRONG) return strings.phraseDoctor.resultWrong;
  if (result.grade === PHRASE_GRADES.LESS_NATURAL) return strings.phraseDoctor.resultLessNatural;
  return strings.phraseDoctor.resultNatural;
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
          <div className="chatamigo-eyebrow">{strings.phraseDoctor.eyebrow}</div>
          <h1 className="chatamigo-doctor-title">{strings.phraseDoctor.title}</h1>
        </div>
        {onClose && !embedded && <button type="button" className="chatamigo-back" onClick={onClose}>{strings.common.back}</button>}
      </div>
      {embedded && <div className="chatamigo-phrase-progress" data-testid="chatamigo-phrase-progress">{strings.phraseDoctor.progress(Math.min(index + 1, deck.length), deck.length)}</div>}
      <div className="chatamigo-phrase-label">{strings.phraseDoctor.rigid}</div>
      <p className="chatamigo-phrase">{item.awkward}</p>
      <label className="chatamigo-phrase-label" htmlFor="chatamigo-phrase-answer">{strings.phraseDoctor.yourVersion}</label>
      <input
        id="chatamigo-phrase-answer"
        className="chatamigo-input"
        data-testid="chatamigo-phrase-answer"
        value={answer}
        onChange={(event) => { setAnswer(event.target.value); if (result) setResult(null); }}
        placeholder={strings.phraseDoctor.placeholder}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
      />
      {result && (
        <div className={`chatamigo-result chatamigo-result--${result.grade === PHRASE_GRADES.LESS_NATURAL ? "less-natural" : result.grade}`} data-testid={`chatamigo-result-${result.grade}`}>
          <div className="chatamigo-result-title">{result.grade === PHRASE_GRADES.WRONG ? strings.phraseDoctor.needsAdjustment : result.grade === PHRASE_GRADES.LESS_NATURAL ? strings.phraseDoctor.lessNatural : strings.phraseDoctor.natural}</div>
          <div className="chatamigo-result-phrase">{item.natural}</div>
          <p className="chatamigo-result-copy">{resultCopy(result, item)}</p>
          <div className="chatamigo-meta"><strong>{strings.common.register}</strong> {item.register}</div>
          <div className="chatamigo-meta"><strong>{strings.common.why}</strong> {item.diagnosis}</div>
        </div>
      )}
      <div className="chatamigo-doctor-actions">
        {!result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-check-phrase" onClick={checkAnswer}>{strings.phraseDoctor.check}</button>}
        {result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-next-phrase" onClick={nextPhrase}>{embedded && isLastItem ? strings.phraseDoctor.nextToConversation : strings.phraseDoctor.next}</button>}
      </div>
      <p className="chatamigo-muted">{strings.phraseDoctor.explanation}</p>
    </section>
  );
}
