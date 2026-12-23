import { useState } from "react";
import { ASSESSMENT_ITEMS, scoreAssessment } from "./assessment.js";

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
        <div><div className="chatamigo-eyebrow">Punto de partida</div><h1 className="chatamigo-doctor-title">Una estimación breve.</h1></div>
        {onClose && <button type="button" className="chatamigo-back" onClick={onClose}>Volver</button>}
      </div>
      <p className="chatamigo-lede">Nueve preguntas para orientar tus sesiones. No es un examen ni bloquea nada.</p>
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
              <input className="chatamigo-input" aria-label={item.prompt} value={answers[item.id] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Escribe una frase breve" />
            )}
          </fieldset>
        ))}
      </div>
      {!result && <button type="button" className="chatamigo-primary" data-testid="chatamigo-assessment-finish" onClick={finish} disabled={!complete}>Guardar estimación</button>}
      {result && <div className="chatamigo-result chatamigo-result--natural" data-testid="chatamigo-assessment-result">
        <div className="chatamigo-result-title">Resultado guardado · estimación</div>
        <div className="chatamigo-result-phrase">Estimación: {result.estimate}</div>
        <p className="chatamigo-result-copy">Tu perfil queda como una orientación para elegir práctica, no como una etiqueta fija.</p>
        <div className="chatamigo-assessment-summary" aria-label="Resumen por habilidad">{Object.entries(result.skillProfile).map(([skill, detail]) => <div key={skill}><span>{skill}</span><strong>{detail.correct}/{detail.total} · {detail.level}</strong></div>)}</div>
        <button type="button" className="chatamigo-primary" data-testid="chatamigo-assessment-start-today" onClick={startSession}>Empezar la sesión de hoy</button>
      </div>}
    </section>
  );
}
