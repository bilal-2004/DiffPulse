import { useState, useRef } from "react";

import {
  AlertTriangle,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";
import type { Analysis } from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface AIReviewBannerProps {
  analysis: Analysis;
  onRefresh: () => void;
}

// ==========================================
// AI Review Banner
// ==========================================

export default function AIReviewBanner({
  analysis,
  onRefresh,
}: AIReviewBannerProps) {

  const [isRetrying, setIsRetrying] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const retryLock = useRef(false);

  const hasFailed =
    analysis.ai_status === "failed";

  const isRunning =
    analysis.ai_status === "running" ||
    analysis.ai_status === "pending" ||
    isRetrying;

  const isCompleted =
    analysis.ai_status === "completed";

  // ========================================
  // Retry AI Review
  // ========================================

  async function handleRetry(): Promise<void> {

    if (
      retryLock.current ||
      !hasFailed ||
      !analysis.can_retry_ai
    ) {
      return;
    }

    retryLock.current = true;

    setIsRetrying(true);
    setError(null);

    try {

      await apiClient.retryAIReview(
        analysis.id
      );

      onRefresh();

    } catch (err: unknown) {

      const apiError =
        normalizeApiError(err);

      setError(
        apiError.toUserMessage()
      );

      if (
        apiError.getCode() ===
        "AI_RETRY_IN_PROGRESS"
      ) {
        onRefresh();
      }

    } finally {

      retryLock.current = false;
      setIsRetrying(false);
    }
  }

  // Only display for completed analyses

  if (
    analysis.status !== "done" ||
    !analysis.ai_status
  ) {
    return null;
  }

  // ========================================
  // AI Review Running
  // ========================================

  if (isRunning) {
    return (
      <section
        role="status"
        className="glass-panel border-violet-200 bg-violet-50/60 p-5 sm:p-6"
      >
        <div className="flex items-start gap-4">

          <div className="rounded-2xl bg-violet-100 p-3 text-violet-600">
            <LoaderCircle
              size={24}
              className="animate-spin"
            />
          </div>

          <div className="flex-1">

            <h3 className="font-bold text-violet-900">
              AI review in progress
            </h3>

            <p className="mt-1 text-sm leading-relaxed text-violet-700">
              DiffPulse is processing the AI review.
              Existing rule-based findings remain
              available during this process.
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-violet-600">
              <RefreshCw size={14} />
              Updating automatically
            </div>

          </div>

        </div>
      </section>
    );
  }

  // ========================================
  // AI Review Failed
  // ========================================

  if (hasFailed) {
    return (
      <section className="glass-panel border-amber-200 bg-amber-50/70 p-5 sm:p-6">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">

          <div className="w-fit rounded-2xl bg-amber-100 p-3 text-amber-600">
            <AlertTriangle size={25} />
          </div>

          <div className="flex-1">

            <div className="flex flex-wrap items-center gap-2">

              <h3 className="font-bold text-amber-900">
                AI review unavailable
              </h3>

              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                Partial results
              </span>

            </div>

            <p className="mt-2 text-sm leading-relaxed text-amber-800">
              The AI review could not be completed.
              However, rule-based checks have completed
              successfully, and their findings are
              available for human review.
            </p>

            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-700">

              <ShieldCheck size={18} />

              Existing findings and review decisions
              will be preserved.

            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {!analysis.can_retry_ai && (
              <p className="mt-3 text-xs text-amber-700">
                AI retry is not available for your
                account or the current analysis state.
              </p>
            )}

          </div>

          {analysis.can_retry_ai && (
            <button
              type="button"
              onClick={() => void handleRetry()}
              disabled={isRetrying}
              className="glass-button flex shrink-0 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <RefreshCw size={17} />

              Retry AI Review

            </button>
          )}

        </div>

      </section>
    );
  }

  // ========================================
  // AI Review Completed
  // ========================================

  if (isCompleted) {
    return (
      <section className="glass-panel border-emerald-200 bg-emerald-50/50 p-5">

        <div className="flex items-start gap-4">

          <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
            <Sparkles size={23} />
          </div>

          <div className="flex-1">

            <div className="flex items-center gap-2">

              <h3 className="font-bold text-emerald-900">
                AI review completed
              </h3>

              <CheckCircle2
                size={17}
                className="text-emerald-600"
              />

            </div>

            <p className="mt-1 text-sm text-emerald-700">
              Rule-based and AI-assisted findings
              are available for human review.
            </p>

          </div>

        </div>

      </section>
    );
  }

  return null;
}