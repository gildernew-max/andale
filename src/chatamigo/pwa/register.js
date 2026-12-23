export function registerChatAmigoServiceWorker() {
  if (typeof window === "undefined" || !globalThis.navigator?.serviceWorker) return;
  const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
  const workerUrl = new URL("chatamigo-sw.js", baseUrl).toString();
  const pageScope = new URL("chatamigo.html", baseUrl).pathname;
  void globalThis.navigator.serviceWorker["register"](workerUrl, { scope: pageScope }).catch(() => undefined);
}
