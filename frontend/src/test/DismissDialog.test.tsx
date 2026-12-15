import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import DismissDialog from "../components/DismissDialog";
import type { Finding } from "../types/models";

vi.mock("../api/ApiClient", () => ({
  apiClient: {
    updateFinding: vi.fn(),
  },
}));

describe("TC-03: Finding Dismissal", () => {
  it("disables submission until the reason contains at least 10 characters", async () => {
    const user = userEvent.setup();

    const finding: Finding = {
      id: 1,
      file_path: "src/config.ts",
      line: 12,
      severity: "high",
      source: "secret_leak",
      message: "Potential exposed API key.",
      status: "pending",
      dismiss_reason: null,
      reviewed_by: null,
      can_triage: true,
    };

    render(
      <DismissDialog
        finding={finding}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );

    const reasonInput = screen.getByRole("textbox", {
      name: /dismissal reason/i,
    });

    const submitButton = screen.getByRole("button", {
      name: /confirm dismissal/i,
    });

    expect(submitButton).toBeDisabled();

    await user.type(reasonInput, "123456789");
    expect(submitButton).toBeDisabled();

    await user.type(reasonInput, " ");
    expect(submitButton).toBeDisabled();

    await user.clear(reasonInput);
    await user.type(reasonInput, "1234567890");
    expect(submitButton).toBeEnabled();

    await user.type(reasonInput, " additional details");
    expect(submitButton).toBeEnabled();

    await user.clear(reasonInput);
    expect(submitButton).toBeDisabled();
  });
});