import { describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhraseDoctor from "./PhraseDoctor.jsx";
import { CHATAMIGO_PHRASE_DOCTOR } from "../content/phraseDoctor.js";
import { CHATAMIGO_STRINGS as strings } from "../strings.js";

describe("ChatAmigo Phrase Doctor", () => {
  it("distinguishes a wrong answer from a correct-but-less-natural answer", async () => {
    const user = userEvent.setup();
    const repository = { recordVocabEvidence: vi.fn(() => Promise.resolve()), recordMistake: vi.fn(() => Promise.resolve()) };
    render(<PhraseDoctor repository={repository} items={CHATAMIGO_PHRASE_DOCTOR.slice(0, 2)} />);

    await user.type(screen.getByTestId("chatamigo-phrase-answer"), "No sé decirlo");
    await user.click(screen.getByTestId("chatamigo-check-phrase"));
    expect(screen.getByTestId("chatamigo-result-wrong")).toBeTruthy();
    expect(screen.getByText(strings.phraseDoctor.needsAdjustment)).toBeTruthy();

    await user.click(screen.getByTestId("chatamigo-next-phrase"));
    await user.type(screen.getByTestId("chatamigo-phrase-answer"), "¿Podría darme un café, por favor?");
    await user.click(screen.getByTestId("chatamigo-check-phrase"));
    expect(screen.getByTestId("chatamigo-result-correct-but-less-natural")).toBeTruthy();
    expect(screen.getByText(strings.phraseDoctor.lessNatural)).toBeTruthy();
    expect(screen.getByText("¿Me da un café, por favor?")).toBeTruthy();
    expect(screen.getByText(/Registro:/)).toBeTruthy();
    expect(screen.getByText(/Por qué:/)).toBeTruthy();
    expect(repository.recordVocabEvidence).toHaveBeenCalledTimes(2);
    expect(repository.recordMistake).toHaveBeenCalledTimes(2);
    cleanup();
  });
});
