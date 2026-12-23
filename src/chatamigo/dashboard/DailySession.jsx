import { useState } from "react";
import Conversation from "../conversation/Conversation.jsx";
import PhraseDoctor from "../phraseDoctor/PhraseDoctor.jsx";
import { completeDailySession } from "./dailyPlan.js";

function ReviewPart({ items, repository, onNext }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const item = items[index];
  if (!item) return <div className="chatamigo-empty"><strong>No hay repasos vencidos.</strong><span>Usaremos este espacio para mantener fresco lo que aparezca después.</span><button type="button" className="chatamigo-primary" onClick={onNext}>Pasar a Phrase Doctor</button></div>;
  const next = async (grade) => {
    if (repository?.reviewFsrsCard && item.cardId) await repository.reviewFsrsCard(item.cardId, grade);
    if (index >= items.length - 1) onNext();
    else { setIndex((value) => value + 1); setAnswer(""); setChecked(false); }
  };
  const learnerForm = String(item.learnerForm || "").trim();
  const recallItem = String(item.preferredForm || item.itemId || item.prompt || "esta forma").trim();
  return <div className="chatamigo-review-part" data-testid="chatamigo-daily-review">
    <div className="chatamigo-eyebrow">Repaso · {index + 1} de {items.length}</div>
    {learnerForm ? <>
      <div className="chatamigo-phrase-label">La última vez dijiste:</div>
      <p className="chatamigo-phrase" data-testid="chatamigo-review-learner-form">{learnerForm}</p>
      <h2 className="chatamigo-section-title">¿Cómo lo dirías de forma más natural o correcta?</h2>
    </> : <>
      <div className="chatamigo-phrase-label">Forma para recordar</div>
      <p className="chatamigo-phrase" data-testid="chatamigo-review-item">{recallItem}</p>
      <h2 className="chatamigo-section-title">¿Cómo usarías esta forma en una frase?</h2>
    </>}
    <textarea className="chatamigo-input chatamigo-textarea" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Escribe o dicta una respuesta breve…" />
    {checked && <div className="chatamigo-result chatamigo-result--less-natural"><div className="chatamigo-result-title">Compara con la forma guardada</div><div className="chatamigo-result-phrase">{item.preferredForm || "Vuelve a mirar esta frase en el historial."}</div></div>}
    <div className="chatamigo-actions">{!checked ? <button type="button" className="chatamigo-primary" onClick={() => setChecked(true)}>Comparar</button> : <><button type="button" className="chatamigo-secondary" onClick={() => next("again")}>Todavía no</button><button type="button" className="chatamigo-primary" onClick={() => next("good")}>La puedo usar</button></>}</div>
  </div>;
}

export default function DailySession({ record, snapshot, repository, gatewayClient, onClose }) {
  const [partIndex, setPartIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const parts = record?.parts || [];
  const finish = async () => { await completeDailySession(repository, record.id, "Hoy practicaste repaso, Phrase Doctor y una conversación en México."); setFinished(true); };
  if (finished) return <section className="chatamigo-card" data-testid="chatamigo-session-summary"><div className="chatamigo-eyebrow">Sesión guardada</div><h1 className="chatamigo-doctor-title">Eso es suficiente por hoy.</h1><p className="chatamigo-lede">Repasaste lo pendiente, trabajaste una frase recurrente y dejaste una conversación nueva en tu Brain.</p><button type="button" className="chatamigo-primary" onClick={onClose}>Volver al inicio</button></section>;
  const part = parts[partIndex];
  return <section className="chatamigo-card chatamigo-daily-session" data-testid="chatamigo-daily-session">
    <div className="chatamigo-conversation-header"><div><div className="chatamigo-eyebrow">Sesión de hoy · 12 minutos</div><h1 className="chatamigo-conversation-title">Un camino corto y útil.</h1></div><button type="button" className="chatamigo-back" onClick={onClose}>Salir</button></div>
    <div className="chatamigo-session-progress" aria-label="Partes de la sesión">{parts.map((item, index) => <span className={index === partIndex ? "is-current" : index < partIndex ? "is-done" : ""} key={item.id}>{item.label}<small>{item.durationMinutes} min</small></span>)}</div>
    {part?.id === "review" && <ReviewPart items={record.reviewItems || []} repository={repository} onNext={() => setPartIndex(1)} />}
    {part?.id === "phrase-doctor" && <PhraseDoctor repository={repository} items={snapshot?.phraseItems} embedded onComplete={() => setPartIndex(2)} />}
    {part?.id === "conversation" && <Conversation repository={repository} gatewayClient={gatewayClient} sceneId={record.conversationSceneId} embedded onClose={finish} />}
    {!part && <button type="button" className="chatamigo-primary" onClick={finish}>Guardar la sesión</button>}
  </section>;
}
