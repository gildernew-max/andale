import { useState } from "react";
import { ASSESSMENT_ITEMS, scoreAssessment } from "./assessment.js";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";

export default function Assessment({ profile, repository, onComplete, onClose }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [savedProfile, setSavedProfile] = useState(null);
  const complete = Object.keys(answers).length === ASSESSMENT_ITEMS.length;

  const finish = async () => {
    if (!complete) return;
    const next = scoreAssessment(answers);
    const nextProfile = { ...profile, assessmentEstimate: next.estimate, levelRange: next.estimate, skillProfile: next.skillProfile, assessmentCompletedAt: new Date().toISOString() };
    await repository?.saveProfile?.(nextProfile);
    setResult(next);
    setSavedProfile(nextProfile);
  };

  const startSession = () => onComplete?.(result, savedProfile);

  return (
    <section className="chatamigo-card chatamigo-assessment" data-testid="chatamigo-assessment">
      <div className="chatamigo-doctor-header">
        <div><div className="chatamigo-eyebrow">{strings.assessment.eyebrow}</div><h1 className="chatamigo-doctor-title">{strings.assessment.title}</h1></div>
        {onClose && <button type="button" className="chatamigo-back" onClick={onClose}>{strings.common.back}</button>}
      </div>
      <p className="chatamigo-lede">{strings.assessment.intro}</p>
      <div className="chatamigo-assessment-list">
        {ASSESSMENT_ITEMS.map((item, index) => (
          <fieldset className="chatamigo-assessment-item" key={item.id}>
            <legend><span>{index + 1}.</span> {item.prompt}</legend>
            {item.choices ? item.choices.map((choice, choiceIndex) => (
              <label className="chatamigo-choice" key={choice}>
                <input type="radio" name={item.id} checked={String(answers[item.id] ?? "") === String(choiceIndex)} onChange={() => setAnswers((current) => ({ ...current, [item.id]: choiceIndex }))} />
                <span>{choice}</span>
              </label>
            )) : (
              <input className="chatamigo-input" aria-label={item.prompt} value={answers[item.id] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [item.id]: event.target.value }))} placeholder={strings.assessment.placeholder} />
            )}
          </fieldset>
        ))}
      </div>
      {!result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-assessment-finish" onClick={finish} disabled={!complete}>{strings.assessment.save}</button>}
      {result && <div className="chatamigo-result chatamigo-result--natural" data-testid="chatamigo-assessment-result">
        <div className="chatamigo-result-title">{strings.assessment.resultTitle}</div>
        <div className="chatamigo-result-phrase">{strings.assessment.estimate(result.estimate)}</div>
        <p className="chatamigo-result-copy">{strings.assessment.resultCopy}</p>
        <div className="chatamigo-assessment-summary" aria-label={strings.assessment.summaryLabel}>{Object.entries(result.skillProfile).map(([skill, detail]) => <div key={skill}><span>{skill}</span><strong>{detail.correct}/{detail.total} · {detail.level}</strong></div>)}</div>
        <button type="button" className="chatamigo-primary" data-testid="chatamigo-assessment-start-today" onClick={startSession}>{strings.assessment.startToday}</button>
      </div>}
    </section>
  );
}
