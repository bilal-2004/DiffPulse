
import {
  Activity,
  Clock,
  CloudDownload,
  Filter,
  ScanSearch,
  FileText,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Layers,
  Files,
  RefreshCw,
  WifiOff,
  Circle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import AnalysisStatusBadge from "./AnalysisStatusBadge";

import type {
  Analysis,
  AnalysisStatus,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface AnalysisProgressProps {
  analysis: Analysis;
  isPolling: boolean;
  connectionWarning?: string | null;
  onRefresh: () => void;
}

// ==========================================
// Analysis Stage Configuration
// ==========================================

interface AnalysisStage {
  status: AnalysisStatus;
  title: string;
  description: string;
  icon: LucideIcon;
}

const ANALYSIS_STAGES: AnalysisStage[] = [
  {
    status: "queued",
    title: "Analysis queued",
    description:
      "Analysis request received successfully.",
    icon: Clock,
  },
  {
    status: "fetching",
    title: "Fetching PR changes",
    description:
      "Retrieving changed files from GitHub.",
    icon: CloudDownload,
  },
  {
    status: "filtering",
    title: "Filtering files",
    description:
      "Excluding images, binaries, lockfiles and unnecessary files.",
    icon: Filter,
  },
  {
    status: "checking",
    title: "Checking code",
    description:
      "Performing rule-based checks and AI code review.",
    icon: ScanSearch,
  },
  {
    status: "summarizing",
    title: "Summarizing results",
    description:
      "Preparing findings, summaries and changelog.",
    icon: FileText,
  },
  {
    status: "done",
    title: "Analysis complete",
    description:
      "Analysis results are ready for human review.",
    icon: CheckCircle2,
  },
];

// ==========================================
// Analysis Progress Component
// ==========================================

export default function AnalysisProgress({
  analysis,
  isPolling,
  connectionWarning = null,
  onRefresh,
}: AnalysisProgressProps) {

  // ========================================
  // Analysis State
  // ========================================

  const isCompleted =
    analysis.status === "done";

  const isFailed =
    analysis.status === "failed";

  const currentStageIndex =
    ANALYSIS_STAGES.findIndex(
      (stage) =>
        stage.status === analysis.status
    );

  // ========================================
  // Calculate File Processing Progress
  // ========================================

  const progress = isCompleted
    ? 100
    : analysis.files_total > 0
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

  const strategyDescription =
    analysis.strategy === "map_reduce"
      ? "Large diff processed in multiple parts."
      : "Entire diff processed in a single pass.";

  // ========================================
  // Component Header
  // ========================================

  const heading = isCompleted
    ? "Analysis completed"
    : isFailed
      ? "Analysis failed"
      : "Analysis in progress";

  const description = isCompleted
    ? "Your pull request analysis is ready for review."
    : isFailed
      ? "The analysis could not be completed."
      : "DiffPulse is reviewing your pull request.";

  // ========================================
  // Analysis Progress Interface
  // ========================================

  return (
    <section className="glass-panel animate-fade-in p-6 sm:p-8">

      {/* Analysis Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-start gap-4">

          <div
            className={`shrink-0 rounded-2xl p-4 ${
              isFailed
                ? "bg-red-100 text-red-600"
                : isCompleted
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-aurora-primary/10 text-aurora-primary"
            }`}
          >

            {isFailed ? (
              <AlertCircle size={29} />
            ) : isCompleted ? (
              <CheckCircle2 size={29} />
            ) : (
              <Activity size={29} />
            )}

          </div>

          <div>

            <h2 className="text-xl font-extrabold text-aurora-text">

              {heading}

            </h2>

            <p className="mt-2 text-sm leading-relaxed text-aurora-muted">

              {description}

            </p>

          </div>

        </div>

        <AnalysisStatusBadge
          status={analysis.status}
          size="lg"
        />

      </div>

      {/* Connection Warning */}

      {connectionWarning && (

        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4"
        >

          <WifiOff
            size={22}
            className="shrink-0 text-amber-600"
          />

          <div className="min-w-0 flex-1">

            <p className="text-sm font-bold text-amber-800">

              Connection interrupted

            </p>

            <p className="mt-1 text-xs leading-relaxed text-amber-700">

              {connectionWarning}

            </p>

          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-amber-200 bg-white/70 px-4 py-2 text-xs font-bold text-amber-800 transition-all hover:bg-white"
          >

            Reconnect

          </button>

        </div>

      )}

      {/* Analysis Statistics */}

      <div className="mt-7 grid gap-4 sm:grid-cols-2">

        {/* Files Processed */}

        <div className="rounded-2xl border border-white/80 bg-white/40 p-5">

          <div className="flex items-center gap-2 text-aurora-muted">

            <Files
              size={19}
              className="text-aurora-primary"
            />

            <span className="text-xs font-bold">

              Files processed

            </span>

          </div>

          <p className="mt-4 text-3xl font-extrabold text-aurora-text">

            {analysis.files_done}

            <span className="ml-2 text-xl text-aurora-muted">

              / {analysis.files_total}

            </span>

          </p>

          <p className="mt-2 text-xs text-aurora-muted">

            Analyzable files processed so far.

          </p>

        </div>

        {/* Analysis Strategy */}

        <div className="rounded-2xl border border-white/80 bg-white/40 p-5">

          <div className="flex items-center gap-2 text-aurora-muted">

            <Layers
              size={19}
              className="text-aurora-primary"
            />

            <span className="text-xs font-bold">

              Analysis strategy

            </span>

          </div>

          <p className="mt-4 text-2xl font-extrabold text-aurora-primary">

            {strategyLabel}

          </p>

          <p className="mt-2 text-xs leading-relaxed text-aurora-muted">

            {strategyDescription}

          </p>

        </div>

      </div>

      {/* File Processing Progress Bar */}

      <div className="mt-7 rounded-2xl border border-white/80 bg-white/40 p-5">

        <div className="flex items-center justify-between gap-3">

          <p className="text-sm font-bold text-aurora-text">

            File processing progress

          </p>

          <span
            className={`text-2xl font-extrabold ${
              isFailed
                ? "text-red-600"
                : isCompleted
                  ? "text-emerald-600"
                  : "text-aurora-primary"
            }`}
          >

            {progress}%

          </span>

        </div>

        <div
          role="progressbar"
          aria-label="File processing progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-4 h-3 overflow-hidden rounded-full bg-aurora-glacier/40"
        >

          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isFailed
                ? "bg-red-500"
                : isCompleted
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-aurora-primary to-aurora-lavender"
            }`}
            style={{
              width: `${progress}%`,
            }}
          />

        </div>

        <p className="mt-3 text-xs text-aurora-muted">

          {isCompleted
            ? "All file processing completed."
            : isFailed
              ? "File processing stopped."
              : `${analysis.files_done} of ${analysis.files_total} files processed.`}

        </p>

      </div>

      {/* Analysis Pipeline */}

      <div className="mt-8">

        <h3 className="text-sm font-extrabold uppercase tracking-wider text-aurora-muted">

          Analysis pipeline

        </h3>

        <div className="mt-5 space-y-3">

          {ANALYSIS_STAGES.map(
            (stage, index) => {

              const stageCompleted =
                isCompleted ||
                (
                  !isFailed &&
                  index < currentStageIndex
                );

              const stageActive =
                !isCompleted &&
                !isFailed &&
                index === currentStageIndex;

              const StageIcon = stage.icon;

              return (

                <div
                  key={stage.status}
                  className={`flex flex-wrap items-center gap-4 rounded-2xl border p-4 transition-all duration-500 ${
                    stageActive
                      ? "border-aurora-primary/20 bg-aurora-lavender/20 shadow-sm"
                      : stageCompleted
                        ? "border-emerald-100 bg-white/50"
                        : "border-white/60 bg-white/20"
                  }`}
                >

                  {/* Stage Icon */}

                  <div
                    className={`shrink-0 rounded-xl p-3 ${
                      stageCompleted
                        ? "bg-emerald-100 text-emerald-600"
                        : stageActive
                          ? "bg-aurora-primary/10 text-aurora-primary"
                          : "bg-slate-100/60 text-slate-400"
                    }`}
                  >

                    {stageCompleted ? (

                      <CheckCircle2 size={22} />

                    ) : stageActive ? (

                      <StageIcon
                        size={22}
                        className="motion-safe:animate-pulse"
                      />

                    ) : (

                      <StageIcon size={22} />

                    )}

                  </div>

                  {/* Stage Information */}

                  <div className="min-w-0 flex-1">

                    <p
                      className={`text-sm font-bold ${
                        stageActive ||
                        stageCompleted
                          ? "text-aurora-text"
                          : "text-slate-400"
                      }`}
                    >

                      {stage.title}

                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-aurora-muted">

                      {stage.description}

                    </p>

                  </div>

                  {/* Stage Status */}

                  <div className="flex items-center gap-1.5">

                    {stageCompleted ? (

                      <span className="text-xs font-bold text-emerald-600">

                        Completed

                      </span>

                    ) : stageActive ? (

                      <>

                        <LoaderCircle
                          size={15}
                          className="motion-safe:animate-spin text-aurora-primary"
                        />

                        <span className="text-xs font-bold text-aurora-primary">

                          In progress

                        </span>

                      </>

                    ) : (

                      <>

                        <Circle
                          size={13}
                          className="text-slate-400"
                        />

                        <span className="text-xs font-medium text-slate-400">

                          {isFailed
                            ? "Unknown"
                            : "Pending"}

                        </span>

                      </>

                    )}

                  </div>

                </div>

              );
            }
          )}

        </div>

      </div>

      {/* Failed Analysis Information */}

      {isFailed && (

        <div
          role="alert"
          className="mt-6 rounded-2xl border border-red-200 bg-red-50/90 p-5"
        >

          <div className="flex items-center gap-2 text-red-700">

            <AlertCircle size={21} />

            <h3 className="text-sm font-extrabold">

              Analysis could not be completed

            </h3>

          </div>

          <p className="mt-3 text-sm leading-relaxed text-red-600">

            {analysis.error?.message ||
              "An unexpected error occurred during analysis."}

          </p>

          {analysis.error?.code && (

            <p className="mt-3 break-all text-xs font-medium text-red-500">

              Error code: {analysis.error.code}

            </p>

          )}

          <p className="mt-3 text-xs text-red-600">

            Return to the repository to review
            your analysis history.

          </p>

        </div>

      )}

      {/* Polling Status Footer */}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-aurora-glacier/40 pt-5">

        <div
          role="status"
          className="flex items-center gap-2 text-xs font-medium text-aurora-muted"
        >

          {connectionWarning ? (

            <>

              <WifiOff
                size={16}
                className="text-amber-600"
              />

              Reconnecting automatically...

            </>

          ) : isPolling ? (

            <>

              <RefreshCw
                size={15}
                className="motion-safe:animate-spin text-aurora-primary"
              />

              Automatically updating analysis status

            </>

          ) : (

            <>

              <CheckCircle2 size={16} />

              {isCompleted
                ? "Analysis completed"
                : isFailed
                  ? "Analysis stopped"
                  : "Live updates paused"}

            </>

          )}

        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-2.5 text-xs font-bold text-aurora-muted transition-all hover:bg-white hover:text-aurora-primary"
        >

          <RefreshCw size={15} />

          Refresh status

        </button>

      </div>

    </section>
  );
}
