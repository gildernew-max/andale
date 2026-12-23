import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Conversation from "./Conversation.jsx";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";

afterEach(() => cleanup());

function makeRepository() {
  return {
    startSession: vi.fn(() => Promise.resolve()),
    finishSession: vi.fn(() => Promise.resolve()),
    recordVocabEvidence: vi.fn(() => Promise.resolve()),
    recordMistake: vi.fn(() => Promise.resolve()),
  };
}

async function sendFive(user) {
  for (let index = 1; index <= 5; index += 1) {
    await user.type(screen.getByTestId("chatamigo-learner-input"), `Mi respuesta ${index}`);
    await user.click(screen.getByTestId("chatamigo-send"));
    await waitFor(() => expect(screen.getByText(`Respuesta del socio ${index}`)).toBeTruthy());
  }
}

describe("Conversación", () => {
  it("keeps corrections out of the five-turn exchange and shows capped cards afterward", async () => {
    const user = userEvent.setup();
    const repository = makeRepository();
    const client = {
      turn: vi.fn(async ({ turnNumber }) => ({ partnerText: `Respuesta del socio ${turnNumber}`, source: "gateway" })),
      evaluate: vi.fn(async () => ({
        source: "gateway",
        corrections: [
          { classification: "wrong", learnerForm: "hice una decisión", preferredForm: "tomé una decisión", register: "Neutro", why: "Spanish uses tomar with decisión." },
          { classification: "less-natural", learnerForm: "obtener un café", preferredForm: "pedir un café", register: "Cotidiano mexicano", why: "Pedir is more idiomatic at a café." },
          { classification: "good-regional", learnerForm: "a lo mejor", preferredForm: "a lo mejor", register: "Cotidiano mexicano", why: "This is a natural regional phrase." },
          { classification: "wrong", learnerForm: "extra card", preferredForm: "ignored", register: "Neutro", why: "This card must not render." },
        ],
        recallPrompt: "Cuéntamelo otra vez.",
      })),
    };
    render(<Conversation repository={repository} gatewayClient={client} />);

    expect(screen.queryByTestId("chatamigo-corrections")).toBeNull();
    await sendFive(user);
    expect(client.evaluate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByTestId("chatamigo-corrections")).toBeTruthy());
    expect(screen.getAllByTestId("chatamigo-correction-card")).toHaveLength(3);
    expect(screen.getByText(strings.conversation.lessNatural)).toBeTruthy();
    expect(screen.getAllByText("Registro:", { exact: false }).length).toBe(3);
    expect(screen.queryByText(/^Why:/)).toBeNull();
    expect(repository.recordVocabEvidence).toHaveBeenCalledTimes(3);
    expect(repository.recordMistake).toHaveBeenCalledTimes(2);
    expect(repository.finishSession).toHaveBeenCalledTimes(1);
  });

  it("clearly labels a scripted branch when the mocked gateway is offline", async () => {
    const user = userEvent.setup();
    const client = {
      turn: vi.fn(async ({ turnNumber }) => ({ partnerText: `Respuesta del socio ${turnNumber}`, source: "scripted-local", fallback: true })),
      evaluate: vi.fn(async () => ({ source: "scripted-local", fallback: true, corrections: [{ classification: "good-regional", learnerForm: "nada más", preferredForm: "nada más", register: "Cotidiano mexicano", why: "A useful local phrase." }], recallPrompt: "Repítelo." })),
    };
    render(<Conversation gatewayClient={client} />);
    await sendFive(user);
    await waitFor(() => expect(screen.getByTestId("chatamigo-offline")).toBeTruthy());
    expect(screen.getByText(strings.conversation.localMode)).toBeTruthy();
  });

  it("shows scripted cards as useful phrases and records recognition without mistakes", async () => {
    const user = userEvent.setup();
    const repository = makeRepository();
    const client = {
      turn: vi.fn(async ({ turnNumber }) => ({ partnerText: `Respuesta del socio ${turnNumber}`, source: "scripted-local", fallback: true })),
      evaluate: vi.fn(async () => ({ source: "scripted-local", fallback: true, corrections: [{ kind: "useful-phrase", phrase: "me gustaría saber", register: "Cortés", why: "Useful for a polite question." }], recallPrompt: "Repítelo." })),
    };
    render(<Conversation repository={repository} gatewayClient={client} />);
    await sendFive(user);
    await waitFor(() => expect(screen.getByTestId("chatamigo-useful-phrase-card")).toBeTruthy());
    expect(screen.getByText("Frases útiles para esta escena")).toBeTruthy();
    expect(screen.getByText("me gustaría saber")).toBeTruthy();
    expect(repository.recordVocabEvidence).toHaveBeenCalledWith(expect.objectContaining({ kind: "recognition", correct: true, context: "conversation-fallback" }));
    expect(repository.recordMistake).not.toHaveBeenCalled();
  });

  it("shows Spanish rationale first, reveals English on tap, and renders legacy why", async () => {
    const user = userEvent.setup();
    const client = {
      turn: vi.fn(async ({ turnNumber }) => ({ partnerText: `Respuesta del socio ${turnNumber}`, source: "gateway" })),
      evaluate: vi.fn(async () => ({
        source: "gateway",
        corrections: [
          { classification: "wrong", learnerForm: "hice una decisión", preferredForm: "tomé una decisión", register: "Neutro", whyEs: "En español se toman decisiones.", whyEn: "Spanish uses tomar with decisión." },
          { classification: "less-natural", learnerForm: "obtener café", preferredForm: "pedir café", register: "Cotidiano mexicano", why: "Pedir is more idiomatic here." },
        ],
        recallPrompt: "Vuelve a usarla.",
      })),
    };
    render(<Conversation gatewayClient={client} />);
    await sendFive(user);
    await waitFor(() => expect(screen.getByText("En español se toman decisiones.")).toBeTruthy());
    expect(screen.getByText("Pedir is more idiomatic here.")).toBeTruthy();
    const toggle = screen.getAllByRole("button", { name: "Ver en inglés" })[0];
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Spanish uses tomar with decisión.")).toBeTruthy();
  });
});
