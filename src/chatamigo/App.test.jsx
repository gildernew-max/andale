import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChatAmigoApp from "./App.jsx";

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
});
