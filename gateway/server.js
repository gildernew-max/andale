/* global Buffer, process */

import http from "node:http";
import { evaluateSystemPrompt, evaluateUserPrompt, turnSystemPrompt, turnUserPrompt } from "./prompts.js";
import { evaluationNeedsCorrectionRetry, parseJsonContent, postProcessEvaluation, validateEvaluationResponse, validateEvaluateRequest, validateGatewayEvaluationResponse, validateGatewayTurnResponse, validateTurnRequest, validateTurnResponse } from "./protocol.js";

export const DEFAULT_PORT = 8787;
export const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
export const FORBIDDEN_PORTS = new Set([3004, 3005, 3006]);

function numberFrom(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

export function createGatewayConfig(env = process.env) {
  const port = numberFrom(env.CHATAMIGO_PORT || env.PORT, DEFAULT_PORT);
  if (FORBIDDEN_PORTS.has(port)) throw new Error(`ChatAmigo gateway refuses reserved Andale port ${port}`);
  const host = env.CHATAMIGO_TAILSCALE_IP || env.CHATAMIGO_BIND || env.CHATAMIGO_HOST || "127.0.0.1";
  const origins = String(env.CHATAMIGO_CORS_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean);
  return {
    port,
    host,
    origins,
    ollamaUrl: String(env.CHATAMIGO_OLLAMA_URL || DEFAULT_OLLAMA_URL).replace(/\/$/, ""),
    turnModel: env.CHATAMIGO_TURN_MODEL || "qwen3:8b",
    evaluateModel: env.CHATAMIGO_EVALUATE_MODEL || "qwen3:14b",
    timeoutMs: numberFrom(env.CHATAMIGO_TIMEOUT_MS, 45000),
  };
}

function jsonHeaders(origin, allowed) {
  const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  if (allowed) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "GET,POST,OPTIONS";
    headers["access-control-allow-headers"] = "content-type";
    headers.vary = "Origin";
  }
  return headers;
}

function sendJson(response, status, payload, origin, allowed) {
  response.writeHead(status, jsonHeaders(origin, allowed));
  response.end(JSON.stringify(payload));
}

async function readJson(request, maxBytes = 200_000) {
  const contentLength = Number(request.headers["content-length"] || 0);
  if (contentLength > maxBytes) throw Object.assign(new Error("Request body is too large"), { statusCode: 413 });
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Request body is too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw Object.assign(new Error("Request body must be valid JSON"), { statusCode: 400 }); }
}

function modelMessage(result) {
  return result?.message?.content ?? result?.response ?? result;
}

const EVALUATION_CORRECTION_NOTE = "Your previous answer was invalid: every card needs whyEs and whyEn, and at most three cards. Return corrected JSON only.";

export async function callOllama({ ollamaUrl, model, messages, timeoutMs, fetchImpl = globalThis.fetch, think = undefined }) {
  if (typeof fetchImpl !== "function") throw new Error("Fetch is unavailable in this Node runtime");
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error("Ollama request timed out"), { code: "OLLAMA_TIMEOUT" }));
    }, timeoutMs);
  });
  try {
    const body = { model, messages, stream: false, format: "json" };
    if (think !== undefined) body.think = think;
    const response = await Promise.race([fetchImpl(`${ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    }), timeout]);
    if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}`);
    const result = await response.json();
    return parseJsonContent(modelMessage(result));
  } catch (error) {
    if (error?.name === "AbortError") throw Object.assign(new Error("Ollama request timed out"), { code: "OLLAMA_TIMEOUT" });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function callWithOneRetry({ call, validate }) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const output = await call(attempt);
      return validate(output);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export function createGatewayServer(options = {}) {
  const config = { ...createGatewayConfig(), ...options };
  if (FORBIDDEN_PORTS.has(Number(config.port))) throw new Error(`ChatAmigo gateway refuses reserved Andale port ${config.port}`);
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const ollama = (request) => callOllama({ ...request, fetchImpl, timeoutMs: request.timeoutMs || config.timeoutMs, ollamaUrl: config.ollamaUrl });

  async function handle(request, response) {
    const origin = request.headers.origin || "";
    const allowed = Boolean(origin && config.origins.includes(origin));
    const path = new URL(request.url || "/", `http://${config.host}`).pathname;
    if (request.method === "OPTIONS") {
      if (!allowed) return sendJson(response, 403, { error: "Origin is not allowed" }, origin, false);
      response.writeHead(204, jsonHeaders(origin, true));
      return response.end();
    }
    if (origin && !allowed) return sendJson(response, 403, { error: "Origin is not allowed" }, origin, false);
    if (request.method === "GET" && path === "/health") {
      return sendJson(response, 200, { ok: true, service: "chatamigo-gateway", ollama: config.ollamaUrl, models: { turn: config.turnModel, evaluate: config.evaluateModel } }, origin, allowed);
    }
    if (request.method !== "POST" || !["/v1/turn", "/v1/evaluate"].includes(path)) return sendJson(response, 404, { error: "Not found" }, origin, allowed);
    try {
      const body = await readJson(request);
      if (path === "/v1/turn") {
        const input = validateTurnRequest(body);
        const responseBody = await callWithOneRetry({
          call: () => ollama({
            model: config.turnModel,
            messages: [{ role: "system", content: turnSystemPrompt() }, { role: "user", content: turnUserPrompt(input) }],
            think: false,
          }),
          validate: validateTurnResponse,
        });
        return sendJson(response, 200, { ...responseBody, turnNumber: input.turnNumber, source: "gateway" }, origin, allowed);
      }
      const input = validateEvaluateRequest(body);
      const baseMessages = [{ role: "system", content: evaluateSystemPrompt() }, { role: "user", content: evaluateUserPrompt(input) }];
      const requestEvaluation = async (messages) => {
        const value = await ollama({ model: config.evaluateModel, messages });
        return { raw: value, normalized: validateEvaluationResponse(value) };
      };
      let evaluation = await callWithOneRetry({
        call: () => ollama({ model: config.evaluateModel, messages: baseMessages }),
        validate: (value) => ({ raw: value, normalized: validateEvaluationResponse(value) }),
      });
      if (evaluationNeedsCorrectionRetry(evaluation.raw)) {
        try {
          evaluation = await requestEvaluation([{ ...baseMessages[0] }, { ...baseMessages[1], content: `${baseMessages[1].content}\n\n${EVALUATION_CORRECTION_NOTE}` }]);
        } catch {
          // Keep the original response so the existing fill/trim fallback remains available.
        }
      }
      const responseBody = postProcessEvaluation(evaluation.normalized);
      return sendJson(response, 200, { ...responseBody, source: "gateway" }, origin, allowed);
    } catch (error) {
      const status = error?.statusCode || (error?.code === "OLLAMA_TIMEOUT" ? 504 : 502);
      return sendJson(response, status, { error: error.message || "Gateway request failed", retryable: status >= 500 }, origin, allowed);
    }
  }

  const server = http.createServer((request, response) => {
    void handle(request, response);
  });
  return { server, config, handle, validateGatewayTurnResponse, validateGatewayEvaluationResponse };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = createGatewayConfig();
  const { server } = createGatewayServer(config);
  server.listen(config.port, config.host, () => {
    console.log(`ChatAmigo gateway listening on http://${config.host}:${config.port}`);
  });
}
