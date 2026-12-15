import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";
import type { Analysis } from "../types/models";

// ==========================================
// Polling Configuration
// ==========================================

const POLLING_INTERVAL = 2000;
const MAX_CONSECUTIVE_FAILURES = 3;

// ==========================================
// Hook Return Type
// ==========================================

interface UseAnalysisStatusResult {
  analysis: Analysis | null;
  isLoading: boolean;
  isPolling: boolean;
  isAIRunning: boolean;
  hasAIFailed: boolean;
  error: string | null;
  errorCode: string | null;
  connectionWarning: string | null;
  consecutiveFailures: number;
  refresh: () => void;
}

// ==========================================
// Custom Analysis Status Hook
// ==========================================

export function useAnalysisStatus(
  analysisId: number
): UseAnalysisStatusResult {

  // ========================================
  // State Management
  // ========================================

  const [analysis, setAnalysis] =
    useState<Analysis | null>(null);

  const latestAnalysis =
    useRef<Analysis | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isPolling, setIsPolling] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [errorCode, setErrorCode] =
    useState<string | null>(null);

  const [
    connectionWarning,
    setConnectionWarning,
  ] = useState<string | null>(null);

  const [
    consecutiveFailures,
    setConsecutiveFailures,
  ] = useState(0);

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // AI Review State
  // ========================================

  const isAIRunning =
    analysis?.ai_status === "running";

  const hasAIFailed =
    analysis?.ai_status === "failed";

  // ========================================
  // Manual Refresh
  // ========================================

  const refresh = useCallback(() => {
    setRefreshKey((previous) => previous + 1);
  }, []);

  // ========================================
  // Analysis Polling Lifecycle
  // ========================================

  useEffect(() => {

    let isCancelled = false;

    let timeoutId:
      | ReturnType<typeof setTimeout>
      | undefined;

    let failureCount = 0;

    let hasReceivedData =
      latestAnalysis.current?.id === analysisId;

    // Preserve existing results during refresh.
    // Clear previous data when the analysis ID changes.

    if (!hasReceivedData) {
      latestAnalysis.current = null;
      setAnalysis(null);
    }

    setError(null);
    setErrorCode(null);
    setConnectionWarning(null);
    setConsecutiveFailures(0);
    setIsLoading(!hasReceivedData);
    setIsPolling(false);

    // ======================================
    // Validate Analysis ID
    // ======================================

    if (
      !Number.isSafeInteger(analysisId) ||
      analysisId <= 0
    ) {
      setError("Invalid analysis ID.");
      setErrorCode("NOT_FOUND");
      setIsLoading(false);

      return;
    }

    // ======================================
    // Schedule Next Request
    // ======================================

    function scheduleNextPoll(): void {
      if (isCancelled) return;

      timeoutId = setTimeout(() => {
        void fetchAnalysis();
      }, POLLING_INTERVAL);
    }

    // ======================================
    // Fetch Current Analysis Status
    // ======================================

    async function fetchAnalysis(): Promise<void> {

      if (isCancelled) return;

      setIsPolling(true);

      try {

        const data =
          await apiClient.getAnalysis(
            analysisId
          );

        if (isCancelled) return;

        hasReceivedData = true;
        failureCount = 0;

        setConsecutiveFailures(0);
        setConnectionWarning(null);
        setError(null);
        setErrorCode(null);

        latestAnalysis.current = data;

        setAnalysis(data);
        setIsLoading(false);

        // ==================================
        // Determine Processing State
        // ==================================

        const isAnalysisTerminal =
          data.status === "done" ||
          data.status === "failed";

        const isAIProcessing =
          data.ai_status === "running" ||
          data.ai_status === "pending";

        // ==================================
        // Stop Polling When Processing Ends
        // ==================================

        if (
          data.status === "failed" ||
          (isAnalysisTerminal && !isAIProcessing)
        ) {
          setIsPolling(false);

          return;
        }

        // Continue polling during normal
        // analysis or independent AI retry.

        scheduleNextPoll();

      } catch (err: unknown) {

        if (isCancelled) return;

        const apiError =
          normalizeApiError(err);

        const currentErrorCode =
          apiError.getCode();

        // ==================================
        // Non-Recoverable Errors
        // ==================================

        if (
          currentErrorCode === "NOT_FOUND" ||
          currentErrorCode === "FORBIDDEN" ||
          currentErrorCode === "UNAUTHENTICATED"
        ) {
          setError(
            apiError.toUserMessage()
          );

          setErrorCode(currentErrorCode);

          latestAnalysis.current = null;

          setAnalysis(null);
          setConnectionWarning(null);
          setIsLoading(false);
          setIsPolling(false);

          return;
        }

        // ==================================
        // Temporary Connection Errors
        // ==================================

        failureCount += 1;

        setConsecutiveFailures(
          failureCount
        );

        if (
          failureCount >=
          MAX_CONSECUTIVE_FAILURES
        ) {

          setConnectionWarning(
            "Unable to retrieve live analysis progress. Reconnecting automatically..."
          );

          if (!hasReceivedData) {
            setError(
              apiError.toUserMessage()
            );

            setErrorCode(currentErrorCode);
            setIsLoading(false);
          }
        }

        scheduleNextPoll();
      }
    }

    // ======================================
    // Initial Request
    // ======================================

    void fetchAnalysis();

    // ======================================
    // Cleanup
    // ======================================

    return () => {

      isCancelled = true;

      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };

  }, [analysisId, refreshKey]);

  // ========================================
  // Expose Hook State
  // ========================================

  return {
    analysis:
      analysis?.id === analysisId
        ? analysis
        : null,
    isLoading,
    isPolling,
    isAIRunning:
      analysis?.id === analysisId && isAIRunning,
    hasAIFailed:
      analysis?.id === analysisId && hasAIFailed,
    error,
    errorCode,
    connectionWarning,
    consecutiveFailures,
    refresh,
  };
}