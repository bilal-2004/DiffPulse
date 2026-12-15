
import {
  GitPullRequest,
  CalendarDays,
  UserRound,
  Layers,
  Files,
  ArrowRight,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

import AnalysisStatusBadge from "./AnalysisStatusBadge";

import type {
  Analysis,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface AnalysisCardProps {
  analysis: Analysis;
  repositoryUrl: string;
  onOpen: (analysisId: number) => void;
}

// ==========================================
// Analysis Card Component
// ==========================================

export default function AnalysisCard({
  analysis,
  repositoryUrl,
  onOpen,
}: AnalysisCardProps) {

  // ========================================
  // Analysis State
  // ========================================

  const isCompleted =
    analysis.status === "done";

  const isFailed =
    analysis.status === "failed";

  const isProcessing =
    !isCompleted && !isFailed;

  // ========================================
  // File Processing Progress
  // ========================================

  const progress =
    analysis.files_total > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (analysis.files_done /
                analysis.files_total) *
                100
            )
          )
        )
      : 0;

  // ========================================
  // Analysis Strategy
  // ========================================

  const strategyLabel =
    analysis.strategy === "map_reduce"
      ? "Map-Reduce"
      : "Single-pass";

  // ========================================
  // Pull Request URL
  // ========================================

  const pullRequestUrl =
    `${repositoryUrl
      .replace(/\/+$/, "")
      .replace(/\.git$/i, "")}/pull/${analysis.pr_number}`;

  // ========================================
  // Date Formatting
  // ========================================

  function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Unknown date";
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  // ========================================
  // Dynamic Button Label
  // ========================================

  const buttonLabel = isCompleted
    ? "View results"
    : isFailed
      ? "View details"
      : "View progress";

  // ========================================
  // Analysis Card Interface
  // ========================================

  return (
    <article
      className="
        glass-panel
        flex
        h-full
        flex-col
        p-5
        transition-all
        duration-300
        hover:-translate-y-1
        hover:shadow-floating
        sm:p-6
      "
    >

      {/* Analysis Header */}

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 flex-1 items-start gap-3">

          <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-3.5 text-aurora-primary">

            <GitPullRequest size={25} />

          </div>

          <div className="min-w-0">

            <a
              href={pullRequestUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-aurora-primary hover:underline"
            >

              Pull request #{analysis.pr_number}

              <ExternalLink size={12} />

            </a>

            <h3 className="mt-2 break-words text-base font-extrabold leading-relaxed text-aurora-text">

              {analysis.pr_title ||
                `Pull request #${analysis.pr_number}`}

            </h3>

          </div>

        </div>

        <AnalysisStatusBadge
          status={analysis.status}
          size="md"
        />

      </div>

      {/* Divider */}

      <div className="my-5 h-px bg-aurora-glacier/40" />

      {/* Analysis Information */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        {/* Analysis Strategy */}

        <div className="flex items-start gap-3">

          <div className="rounded-xl bg-white/60 p-2.5 text-aurora-primary">

            <Layers size={18} />

          </div>

          <div>

            <p className="text-xs text-aurora-muted">

              Analysis strategy

            </p>

            <p className="mt-1 text-sm font-bold text-aurora-text">

              {strategyLabel}

            </p>

          </div>

        </div>

        {/* Processed Files */}

        <div className="flex items-start gap-3">

          <div className="rounded-xl bg-white/60 p-2.5 text-aurora-primary">

            <Files size={18} />

          </div>

          <div>

            <p className="text-xs text-aurora-muted">

              Files processed

            </p>

            <p className="mt-1 text-sm font-bold text-aurora-text">

              {analysis.files_done} / {analysis.files_total}

            </p>

          </div>

        </div>

        {/* Submitted By */}

        <div className="flex min-w-0 items-start gap-3">

          <div className="shrink-0 rounded-xl bg-white/60 p-2.5 text-aurora-primary">

            <UserRound size={18} />

          </div>

          <div className="min-w-0">

            <p className="text-xs text-aurora-muted">

              Submitted by

            </p>

            <p className="mt-1 break-words text-sm font-bold text-aurora-text">

              {analysis.submitted_by.name}

            </p>

          </div>

        </div>

        {/* Submission Date */}

        <div className="flex items-start gap-3">

          <div className="rounded-xl bg-white/60 p-2.5 text-aurora-primary">

            <CalendarDays size={18} />

          </div>

          <div>

            <p className="text-xs text-aurora-muted">

              Submitted on

            </p>

            <p className="mt-1 text-sm font-bold text-aurora-text">

              {formatDate(analysis.created_at)}

            </p>

          </div>

        </div>

      </div>

      {/* Active Analysis Progress */}

      {isProcessing && (

        <div className="mt-6 rounded-2xl border border-white/80 bg-white/40 p-4">

          <div className="flex items-center justify-between gap-2">

            <p className="text-xs font-semibold text-aurora-muted">

              File processing progress

            </p>

            <span className="text-sm font-extrabold text-aurora-primary">

              {progress}%

            </span>

          </div>

          <div
            role="progressbar"
            aria-label="File processing progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-aurora-glacier/40"
          >

            <div
              className="h-full rounded-full bg-gradient-to-r from-aurora-primary to-aurora-lavender transition-all duration-500"
              style={{
                width: `${progress}%`,
              }}
            />

          </div>

          <p className="mt-2 text-[11px] text-aurora-muted">

            Open the analysis to view live progress.

          </p>

        </div>

      )}

      {/* Failed Analysis Information */}

      {isFailed && (

        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50/80 p-3 text-red-700"
        >

          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <div>

            <p className="text-xs font-bold">

              Analysis failed

            </p>

            <p className="mt-1 text-xs leading-relaxed">

              Open the analysis to view error details.

            </p>

          </div>

        </div>

      )}

      {/* Analysis Action */}

      <div className="mt-auto pt-6">

        <button
          type="button"
          onClick={() => onOpen(analysis.id)}
          className="
            glass-button
            flex
            w-full
            items-center
            justify-center
            gap-2
            text-sm
          "
        >

          {buttonLabel}

          <ArrowRight size={17} />

        </button>

      </div>

    </article>
  );
}
