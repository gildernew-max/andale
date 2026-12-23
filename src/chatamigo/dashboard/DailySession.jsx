import { useState } from "react";
import Conversation from "../conversation/Conversation.jsx";
import PhraseDoctor from "../phraseDoctor/PhraseDoctor.jsx";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";
import { completeDailySession } from "./dailyPlan.js";

function ReviewPart({ items, repository, onNext }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const item = items[index];
  if (!item) return <div className="chatamigo-empty"><strong>{strings.review.emptyTitle}</strong><span>{strings.review.emptyCopy}</span><button type="button" className="chatamigo-primary" onClick={onNext}>{strings.review.next}</button></div>;
  const next = async (grade) => {
    if (repository?.reviewFsrsCard && item.cardId) await repository.reviewFsrsCard(item.cardId, grade);
    if (index >= items.length - 1) onNext();
    else { setIndex((value) => value + 1); setAnswer(""); setChecked(false); }
  };
  const learnerForm = String(item.learnerForm || "").trim();
  const recallItem = String(item.preferredForm || item.itemId || item.prompt || strings.review.recallFallback).trim();
  return <div className="chatamigo-review-part" data-testid="chatamigo-daily-review">
    <div className="chatamigo-eyebrow">{strings.review.eyebrow(index + 1, items.length)}</div>
    {learnerForm ? <>
      <div className="chatamigo-phrase-label">{strings.review.lastTime}</div>
      <p className="chatamigo-phrase" data-testid="chatamigo-review-learner-form">{learnerForm}</p>
      <h2 className="chatamigo-section-title">{strings.review.naturalPrompt}</h2>
    </> : <>
      <div className="chatamigo-phrase-label">{strings.review.rememberLabel}</div>
      <p className="chatamigo-phrase" data-testid="chatamigo-review-item">{recallItem}</p>
      <h2 className="chatamigo-section-title">{strings.review.usePrompt}</h2>
    </>}
    <textarea className="chatamigo-input chatamigo-textarea" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={strings.review.placeholder} />
    {checked && <div className="chatamigo-result chatamigo-result--less-natural"><div className="chatamigo-result-title">{strings.review.compareSaved}</div><div className="chatamigo-result-phrase">{item.preferredForm || strings.review.historyFallback}</div></div>}
    <div className="chatamigo-actions">{!checked ? <button type="button" className="chatamigo-primary" onClick={() => setChecked(true)}>{strings.review.compare}</button> : <><button type="button" className="chatamigo-secondary" onClick={() => next("again")}>{strings.review.notYet}</button><button type="button" className="chatamigo-primary" onClick={() => next("good")}>{strings.review.canUse}</button></>}</div>
  </div>;
}

export default function DailySession({ record, snapshot, repository, gatewayClient, onClose }) {
  const [partIndex, setPartIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const parts = record?.parts || [];
  const finish = async () => { await completeDailySession(repository, record.id, strings.dailySession.completedSummary); setFinished(true); };
  if (finished) return <section className="chatamigo-card" data-testid="chatamigo-session-summary"><div className="chatamigo-eyebrow">{strings.dailySession.saved}</div><h1 className="chatamigo-doctor-title">{strings.dailySession.enough}</h1><p className="chatamigo-lede">{strings.dailySession.summary}</p><button type="button" className="chatamigo-primary" onClick={onClose}>{strings.common.backHome}</button></section>;
  const part = parts[partIndex];
  return <section className="chatamigo-card chatamigo-daily-session" data-testid="chatamigo-daily-session">
    <div className="chatamigo-conversation-header"><div><div className="chatamigo-eyebrow">{strings.dailySession.sessionEyebrow}</div><h1 className="chatamigo-conversation-title">{strings.dailySession.title}</h1></div><button type="button" className="chatamigo-back" onClick={onClose}>{strings.common.exit}</button></div>
    <div className="chatamigo-session-progress" aria-label={strings.dailySession.progressLabel}>{parts.map((item, index) => <span className={index === partIndex ? "is-current" : index < partIndex ? "is-done" : ""} key={item.id}>{item.label}<small>{item.durationMinutes} min</small></span>)}</div>
    {part?.id === "review" && <ReviewPart items={record.reviewItems || []} repository={repository} onNext={() => setPartIndex(1)} />}
    {part?.id === "phrase-doctor" && <PhraseDoctor repository={repository} items={snapshot?.phraseItems} embedded onComplete={() => setPartIndex(2)} />}
    {part?.id === "conversation" && <Conversation repository={repository} gatewayClient={gatewayClient} sceneId={record.conversationSceneId} embedded onClose={finish} />}
    {!part && <button type="button" className="chatamigo-primary" onClick={finish}>{strings.dailySession.save}</button>}
  </section>;
}
