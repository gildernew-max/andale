import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createGatewayClient } from "./client.js";

const input = {
  scene: { id: "sma-renta", description: "Buscas renta en San Miguel", partnerRole: "dueña", objective: "preguntar por el depósito" },
  turnNumber: 1,
  learnerMessage: "Busco un departamento.",
};

describe("ChatAmigo gateway client", () => {
  it("checks gateway health with GET and reports recovery", async () => {
    let calls = 0;
    const client = createGatewayClient({ settings: { gatewayUrl: "http://gateway.test" }, fetchImpl: async (url, init) => {
      calls += 1;
      assert.equal(url, "http://gateway.test/health");
      assert.equal(init.method, "GET");
      if (calls === 1) throw new Error("offline");
      return { ok: true, status: 200 };
    } });
    const failed = await client.health();
    assert.equal(failed.reachable, false);
    assert.equal(failed.configured, true);
    const recovered = await client.health();
    assert.equal(recovered.reachable, true);
    assert.equal(calls, 2);
  });

  it("uses the short health timeout", async () => {
    const client = createGatewayClient({ healthTimeoutMs: 5, fetchImpl: async () => new Promise(() => {}) });
    const result = await client.health();
    assert.equal(result.reachable, false);
    assert.match(result.error, /timed out/);
  });

  it("uses a deterministic scripted turn when the gateway rejects", async () => {
    const client = createGatewayClient({ fetchImpl: async () => { throw new Error("offline"); } });
    const result = await client.turn(input);
    assert.equal(result.fallback, true);
    assert.equal(result.source, "scripted-local");
    assert.match(result.partnerText, /¿Para cuándo/);
    assert.match(result.offlineReason, /offline/);
  });

  it("falls back after a real client-side timeout", async () => {
    const client = createGatewayClient({ timeoutMs: 5, fetchImpl: async () => new Promise(() => {}) });
    const result = await client.turn(input);
    assert.equal(result.fallback, true);
    assert.match(result.offlineReason, /timed out/);
  });

  it("uses 12 seconds for turns and 90 seconds for evaluation by default", () => {
    const client = createGatewayClient();
    assert.equal(client.timeoutMs, 12_000);
    assert.equal(client.evaluateTimeoutMs, 90_000);
  });

  it("allows the evaluation timeout to be overridden without changing turn timeout", async () => {
    const client = createGatewayClient({ timeoutMs: 12_000, evaluateTimeoutMs: 5, fetchImpl: async () => new Promise(() => {}) });
    const result = await client.evaluate({ scene: input.scene, turns: [] });
    assert.equal(client.timeoutMs, 12_000);
    assert.equal(client.evaluateTimeoutMs, 5);
    assert.equal(result.fallback, true);
    assert.match(result.offlineReason, /timed out/);
  });

  it("rejects malformed gateway JSON and uses scripted evaluation", async () => {
    const client = createGatewayClient({ fetchImpl: async () => ({ ok: true, json: async () => ({ corrections: [{ classification: "unknown" }], recallPrompt: "" }) }) });
    const result = await client.evaluate({ scene: input.scene, turns: Array.from({ length: 5 }, () => ({ text: "x" })) });
    assert.equal(result.fallback, true);
    assert.equal(result.corrections.length, 2);
    assert.equal(result.corrections[0].kind, "useful-phrase");
    assert.equal(result.corrections[0].phrase, "me gustaría saber");
  });
});
