import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import MembersTab from "../components/MembersTab";
import ChangelogTab from "../components/ChangelogTab";

import { apiClient } from "../api/ApiClient";
import { useAuth } from "../hooks/useAuth";

import type {
  Analysis,
  Repository,
  Changelog,
} from "../types/models";

vi.mock("../hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/ApiClient", () => ({
  apiClient: {
    getMembers: vi.fn(),
    getRepository: vi.fn(),
    getChangelog: vi.fn(),
    addMember: vi.fn(),
    removeMember: vi.fn(),
    updateChangelog: vi.fn(),
    approveChangelog: vi.fn(),
  },
}));

describe("TC-05: Developer Permissions", () => {
  it("hides maintainer-only controls from developers", async () => {
    const developer = {
      id: 2,
      name: "Demo Developer",
      email: "developer@diffpulse.test",
    };

    const maintainer = {
      id: 1,
      name: "Demo Maintainer",
      email: "maintainer@diffpulse.test",
    };

    const repository: Repository = {
      id: 1,
      owner: "bilal-2004",
      name: "DiffPulse",
      url: "https://github.com/bilal-2004/DiffPulse",
      my_role: "developer",
      pending_findings: 0,
      last_analysis_at: null,
    };

    const analysis: Analysis = {
      id: 1,
      repository_id: 1,
      pr_number: 12,
      pr_title: "Improve authentication",
      status: "done",
      files_total: 8,
      files_done: 8,
      strategy: "single_pass",
      submitted_by: maintainer,
      error: null,
      created_at: "2026-12-14T10:00:00Z",
    };

    const changelog: Changelog = {
      markdown_body: "## Added\n- Improved authentication.",
      status: "draft",
      approved_by: null,
      approved_at: null,
      can_approve: true,
      blocking_reason: null,
    };

    vi.mocked(useAuth).mockReturnValue({
      user: developer,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    vi.mocked(apiClient.getMembers).mockResolvedValue([
      {
        ...maintainer,
        role: "maintainer",
      },
      {
        ...developer,
        role: "developer",
      },
      {
        id: 3,
        name: "Another Developer",
        email: "another@diffpulse.test",
        role: "developer",
      },
    ]);

    vi.mocked(apiClient.getRepository)
      .mockResolvedValue(repository);

    vi.mocked(apiClient.getChangelog)
      .mockResolvedValue(changelog);

    // Verify member management permissions

    const membersView = render(
      <MembersTab repository={repository} />
    );

    expect(
      await screen.findByText("Demo Maintainer")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Another Developer")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: /^Add member$/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryAllByRole("button", {
        name: /^Remove /i,
      })
    ).toHaveLength(0);

    membersView.unmount();

    // Verify changelog permissions

    render(<ChangelogTab analysis={analysis} />);

    expect(
      await screen.findByText("Read-only access")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: /^Approve$/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: /^Save draft$/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("textbox", {
        name: /Changelog Markdown editor/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("Changelog preview")
    ).toBeInTheDocument();
  });
});