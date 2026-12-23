import { CHATAMIGO_STRINGS as strings } from "../strings.js";

export default function OfflineBanner({ health, fallback = false }) {
  if (health?.supported && health.status === "offline") {
    return (
      <div className="chatamigo-offline" data-testid="chatamigo-offline" role="status" aria-live="polite">
        <span>{health.configured ? strings.offline.unavailable : strings.offline.notConfigured}</span>
        <button type="button" className="chatamigo-offline-retry" onClick={() => void health.retry()}>{strings.offline.retry}</button>
      </div>
    );
  }
  if (health?.supported && health.status !== "offline") return null;
  if (!fallback) return null;
  return <div className="chatamigo-offline" data-testid="chatamigo-offline" role="status" aria-live="polite">{strings.conversation.localMode}</div>;
}
