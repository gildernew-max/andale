import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DailySession from "./DailySession.jsx";
import { createGatewayClient } from "../gateway/client.js";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";

afterEach(() => cleanup());

function makeRecord(reviewItems = [], phraseItems = []) {
  return {
    id: "daily:test",
    conversationSceneId: "sma-renta",
    parts: [
      { id: "review", label: "Repaso", durationMinutes: 4 },
      { id: "phrase-doctor", label: strings.dashboard.phraseDoctor, durationMinutes: 4 },
      { id: "conversation", label: "Conversación", durationMinutes: 4 },
    ],
    reviewItems,
    phraseItems,
  };
}

describe("DailySession", () => {
  it("labels the previous learner form and reveals the preferred form on comparison", async () => {
    const user = userEvent.setup();
    render(<DailySession record={makeRecord([{ id: "mistake:subjunctive", learnerForm: "prefiero que el contrato es por seis meses", preferredForm: "prefiero que el contrato sea por seis meses", cardId: "card:subjunctive" }])} snapshot={{ phraseItems: [] }} repository={{ reviewFsrsCard: vi.fn(() => Promise.resolve()) }} gatewayClient={{}} onClose={vi.fn()} />);

    expect(screen.getByText("La última vez dijiste:")).toBeTruthy();
    expect(screen.getByText("prefiero que el contrato es por seis meses")).toBeTruthy();
    expect(screen.getByText(strings.review.naturalPrompt)).toBeTruthy();
    expect(screen.queryByText("¿Cómo dirías esto en español?")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Comparar" }));
    expect(screen.getByText("prefiero que el contrato sea por seis meses")).toBeTruthy();
  });

  it("moves from the last embedded Phrase Doctor item into the conversation", async () => {
    const user = userEvent.setup();
    const phraseItems = [
      { itemId: "phrase:one", awkward: "Quiero un café.", natural: "¿Me da un café, por favor?", diagnosis: "Suena más natural.", register: "Conversacional" },
      { itemId: "phrase:two", awkward: "Tengo ganas verte.", natural: "Tengo ganas de verte.", diagnosis: "Falta la preposición.", register: "Conversacional" },
    ];
    const repository = { recordVocabEvidence: vi.fn(() => Promise.resolve()), recordMistake: vi.fn(() => Promise.resolve()), startSession: vi.fn(() => Promise.resolve()) };
    render(<DailySession record={makeRecord([], phraseItems)} snapshot={{ phraseItems }} repository={repository} gatewayClient={{}} onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: strings.review.next }));
    expect(screen.getByText("Frase 1 de 2")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Revisar" }));
    await user.click(screen.getByRole("button", { name: "Otra frase" }));
    expect(screen.getByText("Frase 2 de 2")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Revisar" }));
    await user.click(screen.getByRole("button", { name: strings.phraseDoctor.nextToConversation }));
    expect(await screen.findByTestId("chatamigo-conversation")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Salir" })).toHaveLength(1);
  });

  it("completes the full daily session offline", async () => {
    const user = userEvent.setup();
    const repository = {
      startSession: vi.fn(() => Promise.resolve()),
      finishSession: vi.fn(() => Promise.resolve()),
      recordVocabEvidence: vi.fn(() => Promise.resolve()),
      recordMistake: vi.fn(() => Promise.resolve()),
    };
    const gatewayClient = createGatewayClient({
      settings: { gatewayUrl: "http://gateway.test" },
      fetchImpl: async () => { throw new Error("offline"); },
      healthTimeoutMs: 5,
    });
    const phraseItems = [{ itemId: "phrase:one", awkward: "Tengo ganas verte.", natural: "Tengo ganas de verte.", diagnosis: "Falta la preposición.", register: "Conversacional" }];
    render(<DailySession record={makeRecord([], phraseItems)} snapshot={{ phraseItems }} repository={repository} gatewayClient={gatewayClient} onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: strings.review.next }));
    await user.click(screen.getByRole("button", { name: "Revisar" }));
    await user.click(screen.getByRole("button", { name: strings.phraseDoctor.nextToConversation }));
    for (let index = 1; index <= 5; index += 1) {
      await user.type(screen.getByTestId("chatamigo-learner-input"), `Mi respuesta ${index}`);
      await user.click(screen.getByRole("button", { name: "Enviar" }));
      if (index < 5) await waitFor(() => expect(screen.getByText(`Tu turno · ${index + 1} de 5`)).toBeTruthy());
    }
    expect(await screen.findByTestId("chatamigo-corrections")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: strings.conversation.startRecall }));
    await user.type(screen.getByTestId("chatamigo-recall-input"), "Lo vuelvo a usar.");
    await user.click(screen.getByRole("button", { name: "Guardar y terminar" }));
    expect(await screen.findByTestId("chatamigo-session-summary")).toBeTruthy();
    expect(repository.finishSession).toHaveBeenCalled();
  });
});
