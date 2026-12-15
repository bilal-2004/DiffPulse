import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import { renderHook, act } from "@testing-library/react";

import { useAnalysisStatus } from "../hooks/useAnalysisStatus";
import { apiClient } from "../api/ApiClient";

import type { Analysis } from "../types/models";

vi.mock("../api/ApiClient", () => ({
  apiClient: {
    getAnalysis: vi.fn(),
  },
}));

afterEach(() => {
  vi.useRealTimers();
});

describe("TC-06: Live Analysis Polling", () => {
  it("polls every two seconds and stops after analysis completion", async () => {
    vi.useFakeTimers();

    const queuedAnalysis: Analysis = {
      id: 1,
      repository_id: 1,
      pr_number: 12,
      pr_title: "Improve authentication",
      status: "queued",
      files_total: 8,
      files_done: 0,
      strategy: "single_pass",
      submitted_by: {
        id: 1,
        name: "Demo Maintainer",
        email: "maintainer@diffpulse.test",
      },
      error: null,
      created_at: "2026-12-14T10:00:00Z",
      ai_status: "pending",
    };

    const processingAnalysis: Analysis = {
      ...queuedAnalysis,
      status: "checking",
      files_done: 4,
      ai_status: "running",
    };

    const completedAnalysis: Analysis = {
      ...queuedAnalysis,
      status: "done",
      files_done: 8,
      ai_status: "completed",
    };

    vi.mocked(apiClient.getAnalysis)
      .mockResolvedValueOnce(queuedAnalysis)
      .mockResolvedValueOnce(processingAnalysis)
      .mockResolvedValue(completedAnalysis);

    const { result, unmount } = renderHook(() =>
      useAnalysisStatus(1)
    );

    // Initial API request

    await act(async () => {
      await Promise.resolve();
    });

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledTimes(1);

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledWith(1);

    expect(result.current.analysis?.status)
      .toBe("queued");

    expect(result.current.isPolling).toBe(true);

    // No request before two seconds

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledTimes(1);

    // Second API request

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledTimes(2);

    expect(result.current.analysis?.status)
      .toBe("checking");

    expect(result.current.isPolling).toBe(true);

    // Third request returns completed analysis

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledTimes(3);

    expect(result.current.analysis?.status)
      .toBe("done");

    expect(result.current.isPolling).toBe(false);

    expect(result.current.isLoading).toBe(false);

    // Verify polling has permanently stopped
    // unless manually refreshed

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });

    expect(apiClient.getAnalysis)
      .toHaveBeenCalledTimes(3);

    unmount();
  });
});