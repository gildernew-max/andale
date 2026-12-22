import { useEffect, useRef, useState } from "react";
import { openBrainRepository } from "./brain/db.js";
import Conversation from "./conversation/Conversation.jsx";
import PhraseDoctor from "./phraseDoctor/PhraseDoctor.jsx";
import "./styles.css";

const DEFAULT_PROFILE = {
  id: "primary",
  name: "",
  levelRange: "B1–B2",
  regionPreference: "Español mexicano, con oído para el Bajío",
  correctionTolerance: "focused",
  interests: [],
};

function downloadExport(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `chatamigo-brain-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ChatAmigoApp({ repository: suppliedRepository } = {}) {
  const repositoryRef = useRef(suppliedRepository || null);
  const [repository, setRepository] = useState(suppliedRepository || null);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [screen, setScreen] = useState("today");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const ready = suppliedRepository ? Promise.resolve(suppliedRepository) : openBrainRepository();
    ready.then(async (nextRepository) => {
      if (!active) return;
      repositoryRef.current = nextRepository;
      setRepository(nextRepository);
      const savedProfile = await nextRepository.getProfile();
      if (savedProfile) setProfile({ ...DEFAULT_PROFILE, ...savedProfile });
      else await nextRepository.saveProfile(DEFAULT_PROFILE);
    }).catch(() => {
      // The shell remains available if a browser blocks IndexedDB. No learning data is fabricated.
    });
    return () => { active = false; };
  }, [suppliedRepository]);

  const exportData = async () => {
    if (!repository) return;
    setExporting(true);
    try { downloadExport(await repository.exportData()); } finally { setExporting(false); }
  };

  const importData = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !repository) return;
    const text = await file.text();
    await repository.importData(JSON.parse(text));
    const savedProfile = await repository.getProfile();
    if (savedProfile) setProfile({ ...DEFAULT_PROFILE, ...savedProfile });
    event.target.value = "";
  };

  return (
    <div className="chatamigo-app">
      <div className="chatamigo-shell">
        <header className="chatamigo-header">
          <div className="chatamigo-mark">ChatAmigo</div>
          <div className="chatamigo-kicker">Español que te acompaña</div>
        </header>
        <main className="chatamigo-main">
          {screen === "today" ? (
            <>
              <section className="chatamigo-card chatamigo-hero">
                <div className="chatamigo-eyebrow">Hoy · 10–15 minutos</div>
                <h1 className="chatamigo-title">Una conversación útil para tu día.</h1>
                <p className="chatamigo-lede">Practica español mexicano adulto, recibe una corrección breve y guarda lo que realmente quieres recordar.</p>
                <div className="chatamigo-actions">
                  <button type="button" className="chatamigo-primary" data-testid="chatamigo-start-today" onClick={() => setScreen("conversation")}>Empezar la práctica</button>
                  <button type="button" className="chatamigo-secondary" data-testid="chatamigo-phrase-doctor" onClick={() => setScreen("doctor")}>Abrir Phrase Doctor</button>
                </div>
              </section>
              <section className="chatamigo-card" aria-labelledby="chatamigo-signals-title">
                <h2 id="chatamigo-signals-title" className="chatamigo-section-title">Tu atención de hoy</h2>
                <div className="chatamigo-signals">
                  <div className="chatamigo-signal"><span className="chatamigo-signal-label">Repasos pendientes</span><span className="chatamigo-signal-value">Listos cuando tú estés</span></div>
                  <div className="chatamigo-signal"><span className="chatamigo-signal-label">Patrón para observar</span><span className="chatamigo-signal-value">Naturalidad y registro</span></div>
                  <div className="chatamigo-signal"><span className="chatamigo-signal-label">Perfil</span><span className="chatamigo-signal-value">{profile.levelRange}</span></div>
                </div>
              </section>
              <section className="chatamigo-card">
                <h2 className="chatamigo-section-title">Tu Brain, contigo</h2>
                <p className="chatamigo-muted">Tus frases, errores y repasos viven en este dispositivo. Puedes llevarte una copia en JSON cuando quieras.</p>
                <button type="button" className="chatamigo-secondary" data-testid="chatamigo-export" onClick={exportData} disabled={!repository || exporting}>{exporting ? "Preparando copia…" : "Exportar mis datos"}</button>
                <label className="chatamigo-secondary" data-testid="chatamigo-import">Importar una copia
                  <input type="file" accept="application/json,.json" hidden onChange={importData} />
                </label>
              </section>
            </>
          ) : screen === "doctor" ? (
            <PhraseDoctor repository={repositoryRef.current} onClose={() => setScreen("today")} />
          ) : (
            <Conversation repository={repositoryRef.current} onClose={() => setScreen("today")} />
          )}
        </main>
      </div>
    </div>
  );
}
