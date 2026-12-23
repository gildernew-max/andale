import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import Dashboard from "./Dashboard.jsx";

afterEach(() => cleanup());

describe("Dashboard", () => {
  it("shows preferred forms in the recurring summary and never learner forms", () => {
    const learnerForm = "hice una decisión";
    const preferredForm = "tomé una decisión";
    const missingPreferredLearnerForm = "dependo en ti";
    render(<Dashboard
      profile={{ levelRange: "B1–B2" }}
      snapshot={{
        dueCount: 0,
        phraseItems: [],
        scene: null,
        recurringMistakes: [
          { learnerForm, preferredForm, category: "colocaciones" },
          { learnerForm: missingPreferredLearnerForm, category: "preposiciones" },
        ],
      }}
      gatewayClient={{}}
    />);

    const summary = screen.getByText(/Lo que más se te repite:/);
    expect(summary.textContent).toContain(preferredForm);
    expect(summary.textContent).toContain("preposiciones");
    expect(summary.textContent).not.toContain(learnerForm);
    expect(summary.textContent).not.toContain(missingPreferredLearnerForm);
  });
});
