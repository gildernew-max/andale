import { defaultGatewayClient } from "../gateway/client.js";
import OfflineBanner from "../offline/OfflineBanner.jsx";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";
import { useGatewayHealth } from "../gateway/useGatewayHealth.js";

export default function Dashboard({ profile, snapshot, repository, onStart, onDoctor, onConversation, onAssessment, onExport, onImport, gatewayClient = defaultGatewayClient }) {
  const estimate = profile?.assessmentEstimate || profile?.levelRange || "B1–B2";
  const health = useGatewayHealth(gatewayClient);
  const recurringSummaryItems = snapshot?.recurringMistakes?.map((mistake) => mistake.preferredForm || mistake.category || mistake.itemId || "esta forma") || [];
  return (
    <>
      <OfflineBanner health={health} />
      <section className="chatamigo-card chatamigo-hero" data-testid="chatamigo-dashboard">
        <div className="chatamigo-eyebrow">{strings.dashboard.eyebrow}</div>
        <h1 className="chatamigo-title">{strings.dashboard.title}</h1>
        <p className="chatamigo-lede">{strings.dashboard.lede}</p>
        <div className="chatamigo-actions">
          <button type="button" className="chatamigo-primary" data-testid="chatamigo-start-today" onClick={onStart}>{strings.dashboard.startToday}</button>
        </div>
      </section>
      <section className="chatamigo-card" aria-labelledby="chatamigo-plan-title">
        <h2 id="chatamigo-plan-title" className="chatamigo-section-title">{strings.dashboard.planTitle}</h2>
        <div className="chatamigo-plan" data-testid="chatamigo-daily-plan">
          <div><strong>{strings.dashboard.review}</strong><span>{strings.dashboard.minutes(snapshot?.dueCount || 0, 4)}</span></div>
          <div><strong>{strings.dashboard.phraseDoctor}</strong><span>{strings.dashboard.phraseMinutes(snapshot?.phraseItems?.length || 0)}</span></div>
          <div><strong>{strings.dashboard.conversation}</strong><span>{snapshot?.scene?.place || strings.dashboard.defaultPlace} · 4 min</span></div>
        </div>
      </section>
      <section className="chatamigo-card" aria-labelledby="chatamigo-signals-title">
        <h2 id="chatamigo-signals-title" className="chatamigo-section-title">{strings.dashboard.signalsTitle}</h2>
        <div className="chatamigo-signals">
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">{strings.dashboard.dueLabel}</span><span className="chatamigo-signal-value" data-testid="chatamigo-due-count">{snapshot?.dueCount || 0}</span></div>
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">{strings.dashboard.recurringLabel}</span><span className="chatamigo-signal-value" data-testid="chatamigo-mistake-summary">{snapshot?.recurringMistakes?.[0]?.category || strings.dashboard.observing}</span></div>
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">{strings.dashboard.profileEstimate}</span><span className="chatamigo-signal-value" data-testid="chatamigo-profile-estimate">{estimate}</span></div>
        </div>
        {snapshot?.recurringMistakes?.length ? <p className="chatamigo-muted">{strings.dashboard.recurringSummary(recurringSummaryItems)}</p> : <p className="chatamigo-muted">{strings.dashboard.noRecurringSummary}</p>}
      </section>
      <section className="chatamigo-card chatamigo-entry-card" aria-labelledby="chatamigo-practice-title">
        <h2 id="chatamigo-practice-title" className="chatamigo-section-title">{strings.dashboard.directPracticeTitle}</h2>
        <div className="chatamigo-actions">
          <button type="button" className="chatamigo-secondary" data-testid="chatamigo-conversation-entry" onClick={onConversation}>{strings.dashboard.conversation}</button>
          <button type="button" className="chatamigo-secondary" data-testid="chatamigo-phrase-doctor" onClick={onDoctor}>{strings.dashboard.phraseDoctor}</button>
        </div>
      </section>
      {!profile?.assessmentCompletedAt && <section className="chatamigo-card" data-testid="chatamigo-assessment-prompt"><h2 className="chatamigo-section-title">{strings.dashboard.assessmentPromptTitle}</h2><p className="chatamigo-muted">{strings.dashboard.assessmentPrompt}</p><button type="button" className="chatamigo-secondary" data-testid="chatamigo-start-assessment" onClick={onAssessment}>{strings.dashboard.startAssessment}</button></section>}
      {profile?.assessmentCompletedAt && <button type="button" className="chatamigo-secondary chatamigo-retake-assessment" data-testid="chatamigo-retake-assessment" onClick={onAssessment}>{strings.dashboard.retakeAssessment}</button>}
      <section className="chatamigo-card">
        <h2 className="chatamigo-section-title">{strings.dashboard.brainTitle}</h2>
        <p className="chatamigo-muted">{strings.dashboard.brainCopy}</p>
        <div className="chatamigo-actions"><button type="button" className="chatamigo-secondary" data-testid="chatamigo-export" onClick={onExport} disabled={!repository}>{strings.dashboard.export}</button><label className="chatamigo-secondary" data-testid="chatamigo-import">{strings.dashboard.import}<input type="file" accept="application/json,.json" hidden onChange={onImport} /></label></div>
      </section>
      {repository && <span className="chatamigo-sr-only">{strings.dashboard.localReady}</span>}
    </>
  );
}
