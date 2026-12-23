import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChatAmigoApp from "./App.jsx";
import { CHATAMIGO_STRINGS as strings } from "./strings.js";

afterEach(() => cleanup());

describe("ChatAmigo shell", () => {
  it("downloads a versioned Brain export from the shell", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const oldCreate = URL.createObjectURL;
    const oldRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:chatamigo");
    URL.revokeObjectURL = vi.fn();
    const repository = {
      getProfile: vi.fn(() => Promise.resolve({ id: "primary", levelRange: "B1–B2" })),
      saveProfile: vi.fn(() => Promise.resolve()),
      exportData: vi.fn(() => Promise.resolve({ format: "chatamigo-brain-export", version: 1, profile: [], sessions: [], vocabEvidence: [], mistakes: [], fsrsCards: [] })),
    };
    render(<ChatAmigoApp repository={repository} />);
    await waitFor(() => expect(screen.getByTestId("chatamigo-export").disabled).toBe(false));
    await user.click(screen.getByTestId("chatamigo-export"));
    await waitFor(() => expect(repository.exportData).toHaveBeenCalledTimes(1));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
    URL.createObjectURL = oldCreate;
    URL.revokeObjectURL = oldRevoke;
  });

  it("renders a Brain-backed dashboard with due reviews and recurring mistakes", async () => {
    const repository = {
      getProfile: vi.fn(() => Promise.resolve({ id: "primary", levelRange: "B2", assessmentCompletedAt: "2026-12-20T12:00:00Z" })),
      getAll: vi.fn((store) => Promise.resolve(store === "mistakes" ? [{ id: "mistake:pronoun", learnerForm: "Le dije la dueña", preferredForm: "Le dije a la dueña", category: "Pronombres", count: 3, dueAt: "2020-01-01T00:00:00Z", fsrsCardId: "card:pronoun" }] : store === "fsrsCards" ? [{ id: "card:pronoun", due: "2020-01-01T00:00:00Z" }] : [])),
      saveProfile: vi.fn(() => Promise.resolve()),
    };
    render(<ChatAmigoApp repository={repository} />);
    expect(await screen.findByTestId("chatamigo-dashboard")).toBeTruthy();
    expect(screen.getByTestId("chatamigo-due-count").textContent).toBe("1");
    expect(screen.getByTestId("chatamigo-mistake-summary").textContent).toBe("Pronombres");
    expect(screen.getByText("Empezar la sesión de hoy")).toBeTruthy();
    expect(screen.getByTestId("chatamigo-conversation-entry")).toBeTruthy();
    expect(screen.getByTestId("chatamigo-phrase-doctor")).toBeTruthy();
  });

  it("creates one 12-minute daily session with due review, targeted practice, and conversation", async () => {
    const user = userEvent.setup();
    const repository = {
      getProfile: vi.fn(() => Promise.resolve({ id: "primary", levelRange: "B1–B2" })),
      getAll: vi.fn((store) => Promise.resolve(store === "mistakes" ? [{ id: "mistake:por", learnerForm: "para dos horas", preferredForm: "por dos horas", category: "Por y para", count: 2, dueAt: "2020-01-01T00:00:00Z", fsrsCardId: "card:por", explanation: "Duración uses por." }] : store === "fsrsCards" ? [{ id: "card:por", due: "2020-01-01T00:00:00Z" }] : [])),
      saveProfile: vi.fn(() => Promise.resolve()),
      startSession: vi.fn(async (session) => session),
    };
    render(<ChatAmigoApp repository={repository} />);
    await user.click(await screen.findByTestId("chatamigo-start-today"));
    expect(await screen.findByTestId("chatamigo-daily-session")).toBeTruthy();
    const session = repository.startSession.mock.calls[0][0];
    expect(session.durationMinutes).toBe(12);
    expect(session.parts.map((part) => part.id)).toEqual(["review", "phrase-doctor", "conversation"]);
    expect(session.reviewItems[0].preferredForm).toBe("por dos horas");
    expect(session.phraseItems[0].natural).toBe("por dos horas");
    expect(screen.getByText("Repaso")).toBeTruthy();
    expect(screen.getByText(strings.dashboard.phraseDoctor)).toBeTruthy();
    expect(screen.getByText("Conversación")).toBeTruthy();
  });

  it("persists an assessment estimate, shows the result, and starts the daily session from it", async () => {
    const user = userEvent.setup();
    const repository = {
      getProfile: vi.fn(() => Promise.resolve({ id: "primary", levelRange: "B1–B2" })),
      getAll: vi.fn(() => Promise.resolve([])),
      saveProfile: vi.fn(() => Promise.resolve()),
      startSession: vi.fn(async (session) => session),
    };
    render(<ChatAmigoApp repository={repository} />);
    await user.click(await screen.findByTestId("chatamigo-start-assessment"));
    const radios = screen.getAllByRole("radio");
    for (const radio of radios) await user.click(radio);
    await user.type(screen.getByLabelText(/Escribe una frase breve/), "Quiero que vengas mañana.");
    await user.click(screen.getByTestId("chatamigo-assessment-finish"));
    expect(await screen.findByTestId("chatamigo-assessment-result")).toBeTruthy();
    expect(screen.getByText(strings.assessment.estimate("B1"))).toBeTruthy();
    expect(screen.getByText(/Pasado narrativo/)).toBeTruthy();
    expect(screen.queryByTestId("chatamigo-daily-session")).toBeNull();
    expect(repository.startSession).not.toHaveBeenCalled();
    await user.click(screen.getByTestId("chatamigo-assessment-start-today"));
    expect(await screen.findByTestId("chatamigo-daily-session")).toBeTruthy();
    const saved = repository.saveProfile.mock.calls.at(-1)[0];
    expect(["B1", "B1–B2", "B2"]).toContain(saved.assessmentEstimate);
    expect(saved.skillProfile).toBeTruthy();
    expect(repository.startSession).toHaveBeenCalledTimes(1);
  });
});
