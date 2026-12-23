import { useEffect, useRef, useState } from "react";
import { openBrainRepository } from "./brain/db.js";
import Assessment from "./assessment/Assessment.jsx";
import Conversation from "./conversation/Conversation.jsx";
import { defaultGatewayClient } from "./gateway/client.js";
import Dashboard from "./dashboard/Dashboard.jsx";
import DailySession from "./dashboard/DailySession.jsx";
import { createDailySession, readDashboardSnapshot } from "./dashboard/dailyPlan.js";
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

export default function ChatAmigoApp({ repository: suppliedRepository, gatewayClient = defaultGatewayClient } = {}) {
  const repositoryRef = useRef(suppliedRepository || null);
  const [repository, setRepository] = useState(suppliedRepository || null);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [snapshot, setSnapshot] = useState({ dueCount: 0, recurringMistakes: [], phraseItems: [], scene: null });
  const [screen, setScreen] = useState("today");
  const [dailySession, setDailySession] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = async (nextRepository = repositoryRef.current) => {
    if (!nextRepository) { setLoading(false); return; }
    const savedProfile = await nextRepository.getProfile?.();
    if (savedProfile) setProfile({ ...DEFAULT_PROFILE, ...savedProfile });
    const nextSnapshot = await readDashboardSnapshot(nextRepository);
    setSnapshot(nextSnapshot);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const ready = suppliedRepository ? Promise.resolve(suppliedRepository) : openBrainRepository();
    ready.then(async (nextRepository) => {
      if (!active) return;
      repositoryRef.current = nextRepository;
      setRepository(nextRepository);
      const savedProfile = await nextRepository.getProfile?.();
      if (savedProfile) setProfile({ ...DEFAULT_PROFILE, ...savedProfile });
      else await nextRepository.saveProfile?.(DEFAULT_PROFILE);
      if (active) {
        const nextSnapshot = await readDashboardSnapshot(nextRepository);
        setSnapshot(nextSnapshot);
        setLoading(false);
      }
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [suppliedRepository]);

  const startDailySession = async (snapshotOverride) => {
    const result = await createDailySession(repositoryRef.current, { snapshot: snapshotOverride });
    setDailySession(result);
    setScreen("daily");
  };

  const exportData = async () => {
    if (!repository) return;
    setExporting(true);
    try { downloadExport(await repository.exportData()); } finally { setExporting(false); }
  };

  const importData = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !repository) return;
    try {
      await repository.importData(JSON.parse(await file.text()));
      await refresh(repository);
    } finally { event.target.value = ""; }
  };

  const finishAssessment = async (result, nextProfile) => {
    setProfile({ ...DEFAULT_PROFILE, ...nextProfile });
    const nextSnapshot = await readDashboardSnapshot(repositoryRef.current);
    setSnapshot(nextSnapshot);
    await startDailySession(nextSnapshot);
  };

  if (loading) return <div className="chatamigo-app"><div className="chatamigo-shell"><div className="chatamigo-card chatamigo-loading" role="status" aria-live="polite">Abriendo tu espacio de práctica…</div></div></div>;

  return (
    <div className="chatamigo-app">
      <div className="chatamigo-shell">
        <header className="chatamigo-header">
          <button type="button" className="chatamigo-brand-button" onClick={() => setScreen("today")} aria-label="Volver al inicio de ChatAmigo"><span className="chatamigo-mark">ChatAmigo</span></button>
          <div className="chatamigo-kicker">Español que te acompaña</div>
        </header>
        <main className="chatamigo-main">
          {screen === "today" && <Dashboard profile={profile} snapshot={snapshot} repository={repository} onStart={() => startDailySession()} onDoctor={() => setScreen("doctor")} onConversation={() => setScreen("conversation")} onAssessment={() => setScreen("assessment")} onExport={exportData} onImport={importData} exporting={exporting} />}
          {screen === "doctor" && <PhraseDoctor repository={repositoryRef.current} onClose={() => { setScreen("today"); void refresh(); }} />}
          {screen === "conversation" && <Conversation repository={repositoryRef.current} gatewayClient={gatewayClient} onClose={() => { setScreen("today"); void refresh(); }} />}
          {screen === "assessment" && <Assessment profile={profile} repository={repositoryRef.current} onComplete={finishAssessment} onClose={() => setScreen("today")} />}
          {screen === "daily" && dailySession && <DailySession record={dailySession.record} snapshot={dailySession.snapshot} repository={repositoryRef.current} gatewayClient={gatewayClient} onClose={() => { setScreen("today"); void refresh(); }} />}
        </main>
      </div>
    </div>
  );
}
