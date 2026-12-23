import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createGatewayServer, createGatewayConfig } from "./server.js";

const responses = [
  JSON.stringify({ message: { content: JSON.stringify({ partnerText: "¿Y qué pasó después?" }) } }),
  JSON.stringify({ message: { content: JSON.stringify({ corrections: [{ classification: "less-natural", learnerForm: "renté un depa", preferredForm: "renté un departamento", register: "Conversational Mexican Spanish", why: "The longer form is clearer in this context." }], recallPrompt: "Cuéntame otra vez cómo resolviste el asunto." }) } }),
];
let calls;
let gateway;
let address;

before(async () => {
  calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const content = responses[calls.length - 1] || responses[0];
    return { ok: true, status: 200, json: async () => JSON.parse(content) };
  };
  gateway = createGatewayServer({ port: 0, host: "127.0.0.1", origins: ["http://test.local"], fetchImpl, timeoutMs: 100 });
  await new Promise((resolve) => gateway.server.listen(0, "127.0.0.1", resolve));
  address = gateway.server.address();
});

after(() => gateway.server.close());

async function request(path, body, origin = "http://test.local") {
  const response = await fetch(`http://127.0.0.1:${address.port}${path}`, { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json(), headers: response.headers };
}

describe("ChatAmigo gateway", () => {
  it("serves health and only allows configured CORS origins", async () => {
    const health = await fetch(`http://127.0.0.1:${address.port}/health`, { headers: { origin: "http://test.local" } });
    assert.equal(health.status, 200);
    assert.equal((await health.json()).ok, true);
    const blocked = await fetch(`http://127.0.0.1:${address.port}/health`, { headers: { origin: "http://evil.local" } });
    assert.equal(blocked.status, 403);
  });

  it("routes turn and evaluate to Ollama with the right models and validates JSON", async () => {
    const turn = await request("/v1/turn", { scene: { id: "lease-sma", description: "Rentas un departamento en San Miguel", partnerRole: "dueña", objective: "preguntar por el depósito" }, turnNumber: 1, learnerMessage: "Busco un lugar tranquilo.", recentTurns: [], brainPacket: { activeWeaknesses: ["pronouns"], ignored: "not included" } });
    assert.equal(turn.status, 200);
    assert.equal(turn.body.partnerText, "¿Y qué pasó después?");
    assert.equal(turn.body.source, "gateway");
    assert.equal(calls[0].body.model, "qwen3:8b");
    assert.equal(calls[0].body.think, false);
    assert.match(calls[0].body.messages[1].content, /activeWeaknesses/);
    assert.doesNotMatch(calls[0].body.messages[1].content, /ignored/);

    const evaluate = await request("/v1/evaluate", { scene: { id: "lease-sma", description: "Rentas un departamento en San Miguel" }, turns: Array.from({ length: 5 }, (_, index) => ({ text: `Turno ${index + 1}` })), brainPacket: {} });
    assert.equal(evaluate.status, 200);
    assert.equal(evaluate.body.corrections.length, 1);
    assert.equal(evaluate.body.corrections[0].classification, "less-natural");
    assert.equal(evaluate.body.corrections[0].register, "Cotidiano mexicano");
    assert.equal(calls[1].body.model, "qwen3:14b");
  });

  it("retries once when Ollama produces invalid schema", async () => {
    let attempts = 0;
    const retryGateway = createGatewayServer({ port: 0, host: "127.0.0.1", origins: [], fetchImpl: async () => {
      attempts += 1;
      const content = attempts === 1 ? JSON.stringify({ partnerText: "" }) : JSON.stringify({ partnerText: "Va, cuéntame más." });
      return { ok: true, status: 200, json: async () => ({ message: { content } }) };
    } });
    await new Promise((resolve) => retryGateway.server.listen(0, "127.0.0.1", resolve));
    const port = retryGateway.server.address().port;
    const result = await requestToPort(port, "/v1/turn", { scene: { id: "x", description: "x" }, turnNumber: 1, learnerMessage: "x" });
    await new Promise((resolve) => retryGateway.server.close(resolve));
    assert.equal(result.status, 200);
    assert.equal(attempts, 2);
  });

  it("refuses Andale ports", () => {
    assert.throws(() => createGatewayConfig({ CHATAMIGO_PORT: "3005" }), /refuses reserved/);
  });
});

async function requestToPort(port, path, body) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

function evaluateRequestBody() {
  return { scene: { id: "x", description: "x" }, turns: Array.from({ length: 5 }, (_, index) => ({ text: `Turno ${index + 1}` })) };
}

function evaluationCard(index, fields = {}) {
  return { classification: "less-natural", learnerForm: `forma ${index}`, preferredForm: `forma preferida ${index}`, register: "Neutro", ...fields };
}

async function startTestGateway(fetchImpl) {
  const testGateway = createGatewayServer({ port: 0, host: "127.0.0.1", origins: [], fetchImpl, timeoutMs: 100 });
  await new Promise((resolve) => testGateway.server.listen(0, "127.0.0.1", resolve));
  return testGateway;
}

describe("evaluation corrective retry", () => {
  it("retries and succeeds when whyEs and whyEn are missing", async () => {
    let attempts = 0;
    const requestBodies = [];
    const testGateway = await startTestGateway(async (_url, init) => {
      attempts += 1;
      requestBodies.push(JSON.parse(init.body));
      const card = evaluationCard(1, attempts === 1 ? {} : { whyEs: "Usa esta forma.", whyEn: "Use this form." });
      return { ok: true, status: 200, json: async () => ({ message: { content: JSON.stringify({ corrections: [card], recallPrompt: "Vuelve a usar la forma." }) } }) };
    });
    const result = await requestToPort(testGateway.server.address().port, "/v1/evaluate", evaluateRequestBody());
    await new Promise((resolve) => testGateway.server.close(resolve));
    assert.equal(result.status, 200);
    assert.equal(attempts, 2);
    assert.match(requestBodies[1].messages[1].content, /Your previous answer was invalid/);
    assert.equal(result.body.corrections[0].whyEn, "Use this form.");
  });

  it("retries and succeeds when more than three cards are returned", async () => {
    let attempts = 0;
    const testGateway = await startTestGateway(async () => {
      attempts += 1;
      const corrections = attempts === 1
        ? [1, 2, 3, 4].map((index) => evaluationCard(index, { whyEs: "Usa esta forma.", whyEn: "Use this form." }))
        : [evaluationCard(1, { whyEs: "Usa la forma preferida.", whyEn: "Use the preferred form." })];
      return { ok: true, status: 200, json: async () => ({ message: { content: JSON.stringify({ corrections, recallPrompt: "Vuelve a usar la forma." }) } }) };
    });
    const result = await requestToPort(testGateway.server.address().port, "/v1/evaluate", evaluateRequestBody());
    await new Promise((resolve) => testGateway.server.close(resolve));
    assert.equal(result.status, 200);
    assert.equal(attempts, 2);
    assert.equal(result.body.corrections.length, 1);
    assert.equal(result.body.corrections[0].whyEn, "Use the preferred form.");
  });

  it("uses fill and trim fallback when the corrective retry is invalid too", async () => {
    let attempts = 0;
    const testGateway = await startTestGateway(async () => {
      attempts += 1;
      const corrections = [1, 2, 3, 4].map((index) => evaluationCard(index));
      return { ok: true, status: 200, json: async () => ({ message: { content: JSON.stringify({ corrections }) } }) };
    });
    const result = await requestToPort(testGateway.server.address().port, "/v1/evaluate", evaluateRequestBody());
    await new Promise((resolve) => testGateway.server.close(resolve));
    assert.equal(result.status, 200);
    assert.equal(attempts, 2);
    assert.equal(result.body.corrections.length, 3);
    assert.ok(result.body.corrections.every((card) => card.whyEs && card.whyEn));
  });

  it("does not retry a valid evaluation response", async () => {
    let attempts = 0;
    const testGateway = await startTestGateway(async () => {
      attempts += 1;
      return { ok: true, status: 200, json: async () => ({ message: { content: JSON.stringify({ corrections: [evaluationCard(1, { whyEs: "Usa esta forma.", whyEn: "Use this form." })], recallPrompt: "Vuelve a usar la forma." }) } }) };
    });
    const result = await requestToPort(testGateway.server.address().port, "/v1/evaluate", evaluateRequestBody());
    await new Promise((resolve) => testGateway.server.close(resolve));
    assert.equal(result.status, 200);
    assert.equal(attempts, 1);
  });
});
