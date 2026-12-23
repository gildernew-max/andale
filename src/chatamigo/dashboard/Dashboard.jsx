export default function Dashboard({ profile, snapshot, repository, onStart, onDoctor, onConversation, onAssessment, onExport, onImport }) {
  const estimate = profile?.assessmentEstimate || profile?.levelRange || "B1–B2";
  return (
    <>
      <section className="chatamigo-card chatamigo-hero" data-testid="chatamigo-dashboard">
        <div className="chatamigo-eyebrow">Hoy · 10–15 minutos</div>
        <h1 className="chatamigo-title">Una conversación útil para tu día.</h1>
        <p className="chatamigo-lede">Repasa lo que ya apareció, afina una frase recurrente y habla en una escena adulta de México.</p>
        <div className="chatamigo-actions">
          <button type="button" className="chatamigo-primary" data-testid="chatamigo-start-today" onClick={onStart}>Empezar la sesión de hoy</button>
        </div>
      </section>
      <section className="chatamigo-card" aria-labelledby="chatamigo-plan-title">
        <h2 id="chatamigo-plan-title" className="chatamigo-section-title">Tu plan de hoy</h2>
        <div className="chatamigo-plan" data-testid="chatamigo-daily-plan">
          <div><strong>Repaso</strong><span>{snapshot?.dueCount || 0} pendientes · 4 min</span></div>
          <div><strong>Phrase Doctor</strong><span>{snapshot?.phraseItems?.length || 0} frases · 4 min</span></div>
          <div><strong>Conversación</strong><span>{snapshot?.scene?.place || "México"} · 4 min</span></div>
        </div>
      </section>
      <section className="chatamigo-card" aria-labelledby="chatamigo-signals-title">
        <h2 id="chatamigo-signals-title" className="chatamigo-section-title">Señales que importan</h2>
        <div className="chatamigo-signals">
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">Repasos pendientes</span><span className="chatamigo-signal-value" data-testid="chatamigo-due-count">{snapshot?.dueCount || 0}</span></div>
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">Patrón recurrente</span><span className="chatamigo-signal-value" data-testid="chatamigo-mistake-summary">{snapshot?.recurringMistakes?.[0]?.category || "Todavía observando"}</span></div>
          <div className="chatamigo-signal"><span className="chatamigo-signal-label">Perfil · estimación</span><span className="chatamigo-signal-value" data-testid="chatamigo-profile-estimate">{estimate}</span></div>
        </div>
        {snapshot?.recurringMistakes?.length ? <p className="chatamigo-muted">Lo que más vuelve: {snapshot.recurringMistakes.map((mistake) => mistake.learnerForm).join(" · ")}.</p> : <p className="chatamigo-muted">Tus patrones aparecerán aquí después de unas conversaciones.</p>}
      </section>
      <section className="chatamigo-card chatamigo-entry-card" aria-labelledby="chatamigo-practice-title">
        <h2 id="chatamigo-practice-title" className="chatamigo-section-title">Entrar directamente</h2>
        <div className="chatamigo-actions">
          <button type="button" className="chatamigo-secondary" data-testid="chatamigo-conversation-entry" onClick={onConversation}>Conversación</button>
          <button type="button" className="chatamigo-secondary" data-testid="chatamigo-phrase-doctor" onClick={onDoctor}>Phrase Doctor</button>
        </div>
      </section>
      {!profile?.assessmentCompletedAt && <section className="chatamigo-card" data-testid="chatamigo-assessment-prompt"><h2 className="chatamigo-section-title">¿Quieres afinar el punto de partida?</h2><p className="chatamigo-muted">Haz la estimación B1–B2 cuando te apetezca. Puedes retomarla o repetirla desde aquí.</p><button type="button" className="chatamigo-secondary" data-testid="chatamigo-start-assessment" onClick={onAssessment}>Hacer la estimación</button></section>}
      {profile?.assessmentCompletedAt && <button type="button" className="chatamigo-secondary chatamigo-retake-assessment" data-testid="chatamigo-retake-assessment" onClick={onAssessment}>Repetir la estimación</button>}
      <section className="chatamigo-card">
        <h2 className="chatamigo-section-title">Tu Brain, contigo</h2>
        <p className="chatamigo-muted">Tus frases, errores y repasos viven en este dispositivo. Puedes llevarte una copia en JSON cuando quieras.</p>
        <div className="chatamigo-actions"><button type="button" className="chatamigo-secondary" data-testid="chatamigo-export" onClick={onExport} disabled={!repository}>Exportar mis datos</button><label className="chatamigo-secondary" data-testid="chatamigo-import">Importar una copia<input type="file" accept="application/json,.json" hidden onChange={onImport} /></label></div>
      </section>
      {repository && <span className="chatamigo-sr-only">Datos locales listos</span>}
    </>
  );
}
