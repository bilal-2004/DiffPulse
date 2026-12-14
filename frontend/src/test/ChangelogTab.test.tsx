import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import ChangelogTab from "../components/ChangelogTab";
import { apiClient } from "../api/ApiClient";

import type {
  Analysis,
  Changelog,
  Repository,
} from "../types/models";

vi.mock("../api/ApiClient", () => ({
  apiClient: {
    getChangelog: vi.fn(),
    getRepository: vi.fn(),
    updateChangelog: vi.fn(),
    approveChangelog: vi.fn(),
  },
}));

describe("TC-04: Blocked Changelog Approval", () => {
  it("disables approval and displays the blocking reason", async () => {
    const analysis: Analysis = {
      id: 1,
      repository_id: 1,
      pr_number: 12,
      pr_title: "Improve authentication",
      status: "done",
      files_total: 8,
      files_done: 8,
      strategy: "single_pass",
      submitted_by: {
        id: 1,
        name: "Demo Maintainer",
        email: "maintainer@diffpulse.test",
      },
      error: null,
      created_at: "2026-12-14T10:00:00Z",
    };

    const repository: Repository = {
      id: 1,
      owner: "bilal-2004",
      name: "DiffPulse",
      url: "https://github.com/bilal-2004/DiffPulse",
      my_role: "maintainer",
      pending_findings: 1,
      last_analysis_at: null,
    };

    const blockingReason =
      "High-severity findings must be reviewed before approval.";

    const changelog: Changelog = {
      markdown_body: "## Added\n- Improved authentication.",
      status: "draft",
      approved_by: null,
      approved_at: null,
      can_approve: false,
      blocking_reason: blockingReason,
    };

    vi.mocked(apiClient.getRepository)
      .mockResolvedValue(repository);

    vi.mocked(apiClient.getChangelog)
      .mockResolvedValue(changelog);

    render(<ChangelogTab analysis={analysis} />);

    const approveButton = await screen.findByRole(
        "button",
        { name: /^Approve$/ }
    );

    

    expect(approveButton).toBeDisabled();

    expect(
      screen.getByText("Approval blocked")
    ).toBeInTheDocument();

    expect(
      screen.getByText(blockingReason)
    ).toBeInTheDocument();

    expect(
      apiClient.approveChangelog
    ).not.toHaveBeenCalled();
  });
});