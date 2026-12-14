import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AnalysisProgress from "../components/AnalysisProgress";

import type { Analysis } from "../types/models";

describe("TC-07: Failed Analysis", () => {
  it("displays the failure message and allows status refresh", async () => {
    const user = userEvent.setup();
    const mockRefresh = vi.fn();

    const failedAnalysis: Analysis = {
      id: 1,
      repository_id: 1,
      pr_number: 12,
      pr_title: "Improve authentication",
      status: "failed",
      files_total: 8,
      files_done: 2,
      strategy: "single_pass",
      submitted_by: {
        id: 1,
        name: "Demo Maintainer",
        email: "maintainer@diffpulse.test",
      },
      error: {
        code: "RATE_LIMITED",
        message: "GitHub API rate limit exceeded.",
      },
      created_at: "2026-12-14T10:00:00Z",
    };

    render(
      <AnalysisProgress
        analysis={failedAnalysis}
        isPolling={false}
        connectionWarning={null}
        onRefresh={mockRefresh}
      />
    );

    // Verify failed analysis heading

    expect(
      screen.getByRole("heading", {
        name: "Analysis failed",
      })
    ).toBeInTheDocument();

    // Verify error message

    const alert = screen.getByRole("alert");

    expect(alert).toHaveTextContent(
      "Analysis could not be completed"
    );

    expect(alert).toHaveTextContent(
      "GitHub API rate limit exceeded."
    );

    expect(alert).toHaveTextContent(
      "Error code: RATE_LIMITED"
    );

    // Verify processing has stopped

    expect(
      screen.getByText("File processing stopped.")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Analysis stopped");

    // Verify progress remains at 25%

    expect(
      screen.getByRole("progressbar")
    ).toHaveAttribute("aria-valuenow", "25");

    // Verify manual refresh functionality

    const refreshButton = screen.getByRole(
      "button",
      { name: "Refresh status" }
    );

    expect(refreshButton).toBeEnabled();

    await user.click(refreshButton);

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});