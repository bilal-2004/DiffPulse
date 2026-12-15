import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ReviewReportTab from "../components/ReviewReportTab";
import { apiClient } from "../api/ApiClient";

import type { Analysis } from "../types/models";

vi.mock("../api/ApiClient", () => ({
  apiClient: {
    getReviewReport: vi.fn(),
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("TC-09: Markdown Report Download", () => {
  it("downloads the report as a Markdown file with the correct PR filename", async () => {
    const user = userEvent.setup();

    const markdownContent =
      "# Review Report\n\n- Authentication improved.";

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

    vi.mocked(apiClient.getReviewReport)
      .mockResolvedValue({
        markdown_body: markdownContent,
      });

    const createObjectURL = vi
        .fn<(blob: Blob) => string>()
        .mockReturnValue("blob:diffpulse-test");
    

    const revokeObjectURL = vi.fn();

    const OriginalURL = globalThis.URL;

    class MockURL extends OriginalURL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    }

    vi.stubGlobal("URL", MockURL);

    let downloadedFilename = "";
    let downloadedUrl = "";

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (
        this: HTMLAnchorElement
      ) {
        downloadedFilename = this.download;
        downloadedUrl = this.href;
      });

    render(<ReviewReportTab analysis={analysis} />);

    // Wait for report content to load

    expect(
      await screen.findByText(
        "diffpulse-review-pr-12.md"
      )
    ).toBeInTheDocument();

    const downloadButton = screen.getByRole(
      "button",
      { name: "Download .md" }
    );

    expect(downloadButton).toBeEnabled();

    // Trigger the actual download function

    await user.click(downloadButton);

    // Verify download was triggered

    expect(clickSpy).toHaveBeenCalledTimes(1);

    expect(createObjectURL)
      .toHaveBeenCalledTimes(1);

    // Verify filename and file extension

    expect(downloadedFilename).toBe(
      "diffpulse-review-pr-12.md"
    );

    expect(downloadedUrl).toBe(
      "blob:diffpulse-test"
    );

    // Verify generated file type and content

    const blob =
      createObjectURL.mock.calls[0][0];

    expect(blob).toBeInstanceOf(Blob);

    expect(blob.type).toBe(
      "text/markdown;charset=utf-8"
    );

    const content = await new Promise<string>(
      (resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () =>
          resolve(String(reader.result));

        reader.onerror = () =>
          reject(reader.error);

        reader.readAsText(blob);
      }
    );

    expect(content).toBe(markdownContent);

    // Verify success notification

    expect(
      screen.getByText(
        "Review report download started."
      )
    ).toBeInTheDocument();
  });
});