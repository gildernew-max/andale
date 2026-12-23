import { useEffect, useRef, useState } from "react";
import { defaultGatewayClient } from "../gateway/client.js";
import { getScene } from "./scenes.js";

const makeId = (prefix) => `${prefix}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

function learningPacket(packet = {}) {
  return {
    activeWeaknesses: packet.activeWeaknesses || [],
    recentPhrases: packet.recentPhrases || [],
    recognitionToProduce: packet.recognitionToProduce || [],
    topicConfidence: packet.topicConfidence || "new conversation",
    preferredRegister: packet.preferredRegister || "adult, conversational, Mexican, Bajío-aware",
    recentSummary: packet.recentSummary || "",
    doNotOverCorrect: packet.doNotOverCorrect || [],
  };
}

function cardItemId(scene, card, index) {
  return `conversation:${scene.id}:${card.id || card.preferredForm || card.phrase || index}`;
}

function SpeechButton({ inputRef, onTranscript, disabled }) {
  const recognitionRef = useRef(null);
  const available = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const start = () => {
    const Recognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!Recognition) {
      inputRef.current?.focus();
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "es-MX";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results || []).map((result) => result[0]?.transcript || "").join(" ").trim();
      if (transcript) onTranscript(transcript);
    };
    recognition.onend = () => { recognitionRef.current = null; };
    recognition.onerror = () => { recognitionRef.current = null; };
    recognitionRef.current = recognition;
    recognition.start();
  };
  return (
    <button
      type="button"
      className="chatamigo-mic"
      data-testid="chatamigo-mic"
      aria-label={available ? "Dictar en español" : "Abrir el teclado para dictar"}
      title={available ? "Dictar en español" : "Usa el dictado del teclado del iPhone"}
      onClick={start}
      disabled={disabled}
    >
      <span aria-hidden="true">●</span>
      <span className="chatamigo-mic-label">{available ? "Micrófono" : "Dictado del teclado"}</span>
    </button>
  );
}

export default function Conversation({ repository, gatewayClient = defaultGatewayClient, sceneId, brainPacket, onClose, embedded = false }) {
  const scene = getScene(sceneId);
  const sessionIdRef = useRef(makeId("conversation"));
  const inputRef = useRef(null);
  const [messages, setMessages] = useState([{ speaker: "partner", text: scene.opening }]);
  const [learnerTurns, setLearnerTurns] = useState([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState("exchange");
  const [busy, setBusy] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [recall, setRecall] = useState("");
  const [offline, setOffline] = useState(false);
  const [micHint, setMicHint] = useState(false);

  useEffect(() => {
    if (!repository?.startSession) return undefined;
    void repository.startSession({ id: sessionIdRef.current, scenarioId: scene.id, turns: [] });
    return undefined;
  }, [repository, scene.id]);

  const commitBrain = async (cards, turns, fallback = false) => {
    if (!repository) return;
    for (const [index, card] of cards.entries()) {
      const itemId = cardItemId(scene, card, index);
      const isUsefulPhrase = fallback || card.kind === "useful-phrase";
      if (repository.recordVocabEvidence) {
        await repository.recordVocabEvidence({ itemId, kind: isUsefulPhrase ? "recognition" : "production", correct: isUsefulPhrase || card.classification !== "wrong", context: isUsefulPhrase ? "conversation-fallback" : "conversation" });
      }
      if (!isUsefulPhrase && card.classification !== "good-regional" && repository.recordMistake) {
        await repository.recordMistake({
          learnerForm: card.learnerForm,
          preferredForm: card.preferredForm,
          category: card.classification,
          register: card.register,
          explanation: card.why,
          example: card.learnerForm,
        });
      }
    }
    if (repository.finishSession) await repository.finishSession(sessionIdRef.current, { scenarioId: scene.id, turns, summary: cards.map((card) => card.preferredForm), durationMinutes: 10 });
  };

  const sendTurn = async (event) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || busy || phase !== "exchange") return;
    const turnNumber = learnerTurns.length + 1;
    const nextLearnerTurns = [...learnerTurns, { speaker: "learner", text, turnNumber }];
    const nextMessages = [...messages, { speaker: "learner", text, turnNumber }];
    setInput("");
    setMessages(nextMessages);
    setLearnerTurns(nextLearnerTurns);
    setBusy(true);
    try {
      const partner = await gatewayClient.turn({
        scene,
        turnNumber,
        learnerMessage: text,
        recentTurns: nextMessages.slice(-4),
        brainPacket: learningPacket(brainPacket),
      });
      const afterPartner = [...nextMessages, { speaker: "partner", text: partner.partnerText, turnNumber }];
      setMessages(afterPartner);
      if (partner.fallback || partner.source === "scripted-local") setOffline(true);
      if (turnNumber === 5) {
        setEvaluating(true);
        const result = await gatewayClient.evaluate({ scene, turns: nextLearnerTurns, brainPacket: learningPacket(brainPacket) });
        const cappedResult = { ...result, fallback: result.fallback || result.source === "scripted-local", corrections: (result.corrections || []).slice(0, 3) };
        setEvaluation(cappedResult);
        if (cappedResult.fallback || cappedResult.source === "scripted-local") setOffline(true);
        await commitBrain(cappedResult.corrections, nextLearnerTurns, cappedResult.fallback || cappedResult.source === "scripted-local");
        setPhase("review");
        setEvaluating(false);
      }
    } catch {
      // The client contract normally converts failures to scripted responses. Keep the exchange usable if a custom client does not.
      setOffline(true);
      if (turnNumber === 5) {
        const result = await gatewayClient.evaluate({ scene, turns: nextLearnerTurns, brainPacket: learningPacket(brainPacket) });
        const cappedResult = { ...result, fallback: result.fallback || result.source === "scripted-local", corrections: (result.corrections || []).slice(0, 3) };
        setEvaluation(cappedResult);
        await commitBrain(cappedResult.corrections, nextLearnerTurns, cappedResult.fallback || cappedResult.source === "scripted-local");
        setPhase("review");
      }
    } finally { setEvaluating(false); setBusy(false); }
  };

  const finishRecall = async () => {
    if (recall.trim() && repository?.recordVocabEvidence) {
      await repository.recordVocabEvidence({ itemId: `conversation:${scene.id}:recall`, kind: "production", correct: true, context: recall.trim() });
    }
    if (onClose) onClose();
  };

  return (
    <section className="chatamigo-card chatamigo-conversation" data-testid="chatamigo-conversation">
      <div className="chatamigo-conversation-header">
        <div>
          <div className="chatamigo-eyebrow">Conversación · {scene.place}</div>
          <h1 className="chatamigo-conversation-title">Habla primero. Revisamos después.</h1>
        </div>
        {onClose && !embedded && <button type="button" className="chatamigo-back" onClick={onClose}>Salir</button>}
      </div>
      <p className="chatamigo-scene" data-testid="chatamigo-scene">{scene.scene}</p>
      {offline && <div className="chatamigo-offline" data-testid="chatamigo-offline">Modo local: intercambio guionizado. Tu sesión se guarda en este dispositivo.</div>}
      {evaluating && (
        <div className="chatamigo-progress" data-testid="chatamigo-evaluation-progress" role="status" aria-live="polite">
          <span className="chatamigo-progress-dot" aria-hidden="true" />
          <span>Revisando tu conversación… esto tarda alrededor de un minuto.</span>
        </div>
      )}

      <div className="chatamigo-transcript" aria-live="polite">
        {messages.map((message, index) => (
          <div className={`chatamigo-message chatamigo-message--${message.speaker}`} key={`${message.speaker}-${index}`}>
            <div className="chatamigo-message-label">{message.speaker === "partner" ? scene.partnerRole : "Tú"}</div>
            <div>{message.text}</div>
          </div>
        ))}
      </div>

      {phase === "exchange" && (
        <>
          <form className="chatamigo-composer" onSubmit={sendTurn}>
            <label className="chatamigo-phrase-label" htmlFor="chatamigo-learner-input">Tu turno · {learnerTurns.length + 1} de 5</label>
            <textarea
              id="chatamigo-learner-input"
              ref={inputRef}
              className="chatamigo-input chatamigo-textarea"
              data-testid="chatamigo-learner-input"
              rows="3"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Escribe lo que dirías…"
              disabled={busy}
              autoCapitalize="sentences"
              spellCheck="false"
            />
            <div className="chatamigo-composer-actions">
              <SpeechButton inputRef={inputRef} onTranscript={(text) => { setInput((current) => `${current}${current ? " " : ""}${text}`); }} disabled={busy} />
              <button type="submit" className="chatamigo-primary" data-testid="chatamigo-send" disabled={!input.trim() || busy}>{busy ? "Escuchando…" : "Enviar"}</button>
            </div>
          </form>
          <button type="button" className="chatamigo-help" data-testid="chatamigo-help" onClick={() => { setInput((current) => current || scene.help); setMicHint(false); }}>Ayúdame a decirlo</button>
          {micHint && <p className="chatamigo-muted">Puedes editar el texto antes de enviarlo. Si el micrófono del navegador no está disponible, usa el dictado del teclado.</p>}
          <button type="button" className="chatamigo-keyboard-note" onClick={() => { setMicHint(true); inputRef.current?.focus(); }}>Texto y dictado quedan bajo tu control.</button>
        </>
      )}

      {phase === "review" && evaluation && (
        <div className="chatamigo-after" data-testid="chatamigo-corrections">
          <div className="chatamigo-eyebrow">Después de la conversación</div>
          <h2 className="chatamigo-section-title">{evaluation.fallback ? "Frases útiles para esta escena" : "Tres cosas como máximo para llevarte."}</h2>
          <div className="chatamigo-correction-list">
            {evaluation.corrections.slice(0, 3).map((card, index) => (
              evaluation.fallback ? <article className="chatamigo-correction-card chatamigo-correction-card--useful" data-testid="chatamigo-useful-phrase-card" key={card.id || `${card.phrase || card.preferredForm || index}-${index}`}>
                <div className="chatamigo-correction-class">Frase útil</div>
                <div className="chatamigo-correction-arrow">{card.phrase || card.preferredForm || card.learnerForm || "Frase útil"}</div>
                <div className="chatamigo-meta"><strong>Registro:</strong> {card.register}</div>
                <div className="chatamigo-meta"><strong>Cuándo usarla:</strong> {card.why}</div>
              </article> : <article className={`chatamigo-correction-card chatamigo-correction-card--${card.classification}`} data-testid="chatamigo-correction-card" key={card.id || `${card.preferredForm}-${index}`}>
                <div className="chatamigo-correction-class">{card.classification === "wrong" ? "Necesita ajuste" : card.classification === "less-natural" ? "Correcta, menos natural" : "Buena frase regional"}</div>
                <div className="chatamigo-correction-learner">{card.learnerForm}</div>
                <div className="chatamigo-correction-arrow">→ {card.preferredForm}</div>
                <div className="chatamigo-meta"><strong>Registro:</strong> {card.register}</div>
                <div className="chatamigo-meta"><strong>Por qué:</strong> {card.why}</div>
              </article>
            ))}
          </div>
          <button type="button" className="chatamigo-primary" data-testid="chatamigo-start-recall" onClick={() => setPhase("recall")}>Pasar al recuerdo</button>
        </div>
      )}

      {phase === "recall" && evaluation && (
        <div className="chatamigo-after" data-testid="chatamigo-recall">
          <div className="chatamigo-eyebrow">Un último intento</div>
          <h2 className="chatamigo-section-title">{evaluation.recallPrompt}</h2>
          <textarea className="chatamigo-input chatamigo-textarea" data-testid="chatamigo-recall-input" rows="4" value={recall} onChange={(event) => setRecall(event.target.value)} placeholder="Escribe una respuesta breve…" />
          <button type="button" className="chatamigo-primary" data-testid="chatamigo-finish" onClick={finishRecall}>Guardar y terminar</button>
        </div>
      )}
    </section>
  );
}
