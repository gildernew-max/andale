import { validateGatewayEvaluationResponse, validateGatewayTurnResponse } from "../../../gateway/protocol.js";
import { scriptedEvaluation, scriptedTurn } from "./fallback.js";

export const DEFAULT_GATEWAY_URL = "http://127.0.0.1:8787";
export const DEFAULT_GATEWAY_TIMEOUT_MS = 12_000;
export const SETTINGS_KEY = "chatamigo-settings";

function readStoredSettings() {
  try {
    const raw = globalThis.localStorage?.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export function getGatewaySettings(settings = {}) {
  const stored = readStoredSettings();
  return { ...stored, ...settings };
}

export function gatewayUrlFromSettings(settings = {}) {
  const configured = getGatewaySettings(settings).gatewayUrl || globalThis.__CHATAMIGO_GATEWAY_URL;
  return String(configured || DEFAULT_GATEWAY_URL).replace(/\/$/, "");
}

async function fetchWithTimeout(url, init, timeoutMs, fetchImpl) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error("ChatAmigo gateway timed out"), { code: "GATEWAY_TIMEOUT" }));
    }, timeoutMs);
  });
  try {
    const response = await Promise.race([fetchImpl(url, { ...init, signal: controller.signal }), timeout]);
    if (!response.ok) throw new Error(`Gateway returned HTTP ${response.status}`);
    return response;
  } catch (error) {
    if (error?.name === "AbortError") throw Object.assign(new Error("ChatAmigo gateway timed out"), { code: "GATEWAY_TIMEOUT" });
    throw error;
  } finally { clearTimeout(timer); }
}

export function createGatewayClient({ settings = {}, timeoutMs = DEFAULT_GATEWAY_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const baseUrl = gatewayUrlFromSettings(settings);
  async function request(path, payload, validate, fallback) {
    try {
      if (typeof fetchImpl !== "function") throw new Error("fetch is unavailable");
      const response = await fetchWithTimeout(`${baseUrl}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }, timeoutMs, fetchImpl);
      const body = await response.json();
      return { ...validate(body), source: body.source || "gateway", fallback: false };
    } catch (error) {
      return { ...fallback(payload), offlineReason: error?.message || "Gateway unavailable" };
    }
  }
  return {
    gatewayUrl: baseUrl,
    timeoutMs,
    turn(payload) { return request("/v1/turn", payload, validateGatewayTurnResponse, scriptedTurn); },
    evaluate(payload) { return request("/v1/evaluate", payload, validateGatewayEvaluationResponse, scriptedEvaluation); },
  };
}

export const defaultGatewayClient = createGatewayClient();

export async function requestTurn(payload, options) { return createGatewayClient(options).turn(payload); }
export async function evaluateExchange(payload, options) { return createGatewayClient(options).evaluate(payload); }
