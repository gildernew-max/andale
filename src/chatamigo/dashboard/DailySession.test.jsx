import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DailySession from "./DailySession.jsx";

afterEach(() => cleanup());

function makeRecord(reviewItems = [], phraseItems = []) {
  return {
    id: "daily:test",
    conversationSceneId: "sma-renta",
    parts: [
      { id: "review", label: "Repaso", durationMinutes: 4 },
      { id: "phrase-doctor", label: "Phrase Doctor", durationMinutes: 4 },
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
    expect(screen.getByText("¿Cómo lo dirías de forma más natural o correcta?")).toBeTruthy();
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

    await user.click(screen.getByRole("button", { name: "Pasar a Phrase Doctor" }));
    expect(screen.getByText("Frase 1 de 2")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Revisar" }));
    await user.click(screen.getByRole("button", { name: "Otra frase" }));
    expect(screen.getByText("Frase 2 de 2")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Revisar" }));
    await user.click(screen.getByRole("button", { name: "Pasar a la conversación" }));
    expect(await screen.findByTestId("chatamigo-conversation")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Salir" })).toHaveLength(1);
  });
});
