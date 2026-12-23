import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createGatewayClient } from "./client.js";

const input = {
  scene: { id: "sma-renta", description: "Buscas renta en San Miguel", partnerRole: "dueña", objective: "preguntar por el depósito" },
  turnNumber: 1,
  learnerMessage: "Busco un departamento.",
};

describe("ChatAmigo gateway client", () => {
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

  it("rejects malformed gateway JSON and uses scripted evaluation", async () => {
    const client = createGatewayClient({ fetchImpl: async () => ({ ok: true, json: async () => ({ corrections: [{ classification: "unknown" }], recallPrompt: "" }) }) });
    const result = await client.evaluate({ scene: input.scene, turns: Array.from({ length: 5 }, () => ({ text: "x" })) });
    assert.equal(result.fallback, true);
    assert.equal(result.corrections.length, 2);
    assert.equal(result.corrections[0].kind, "useful-phrase");
    assert.equal(result.corrections[0].phrase, "me gustaría saber");
  });
});
