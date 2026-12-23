import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./dashboard/Dashboard.jsx";
import Conversation from "./conversation/Conversation.jsx";
import { createGatewayClient } from "./gateway/client.js";
import { CHATAMIGO_STRINGS as strings } from "./strings.js";

afterEach(() => cleanup());

function makeClient() {
  let attempts = 0;
  return createGatewayClient({
    settings: { gatewayUrl: "http://gateway.test" },
    fetchImpl: async (url, init) => {
      expect(url).toBe("http://gateway.test/health");
      expect(init.method).toBe("GET");
      attempts += 1;
      if (attempts === 1) throw new Error("offline");
      return { ok: true, status: 200 };
    },
  });
}

describe("ChatAmigo offline practice mode", () => {
  it("shows a calm dashboard banner after health failure and clears after retry", async () => {
    const user = userEvent.setup();
    render(<Dashboard profile={{ levelRange: "B1–B2" }} snapshot={{ dueCount: 0, phraseItems: [], recurringMistakes: [], scene: null }} gatewayClient={makeClient()} />);
    expect(await screen.findByTestId("chatamigo-offline")).toBeTruthy();
    expect(screen.getByText(strings.offline.unavailable)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.queryByTestId("chatamigo-offline")).toBeNull());
  });

  it("checks a conversation before it starts and clears the banner after recovery", async () => {
    const user = userEvent.setup();
    render(<Conversation gatewayClient={makeClient()} />);
    expect(await screen.findByTestId("chatamigo-offline")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.queryByTestId("chatamigo-offline")).toBeNull());
  });
});
