
import {
  ShieldAlert,
  Bug,
  FlaskConical,
  Files,
  Brain,
  FileCode,
  Hash,
  Check,
  X,
  Lock,
  UserRound,
  MessageSquare,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
  Finding,
  CheckSource,
} from "../types/models";

import SeverityBadge from "./SeverityBadge";
import FindingStatusBadge from "./FindingStatusBadge";

// ==========================================
// Component Props
// ==========================================

interface FindingCardProps {
  finding: Finding;
  isUpdating?: boolean;
  onAccept: (finding: Finding) => void;
  onDismiss: (finding: Finding) => void;
}

// ==========================================
// Finding Source Configuration
// ==========================================

interface SourceConfig {
  label: string;
  category: string;
  icon: LucideIcon;
}

const SOURCE_CONFIG: Record<
  CheckSource,
  SourceConfig
> = {

  secret_leak: {
    label: "Secret leak",
    category: "Rule-based detection",
    icon: ShieldAlert,
  },

  debug_leftover: {
    label: "Debug leftover",
    category: "Rule-based detection",
    icon: Bug,
  },

  missing_tests: {
    label: "Missing tests",
    category: "Rule-based detection",
    icon: FlaskConical,
  },

  large_file: {
    label: "Large file change",
    category: "Rule-based detection",
    icon: Files,
  },

  ai_review: {
    label: "AI review",
    category: "AI-powered detection",
    icon: Brain,
  },

};

// ==========================================
// Finding Card Component
// ==========================================

export default function FindingCard({
  finding,
  isUpdating = false,
  onAccept,
  onDismiss,
}: FindingCardProps) {

  const sourceConfig =
    SOURCE_CONFIG[finding.source];

  const SourceIcon =
    sourceConfig.icon;

  // ========================================
  // Review Permission
  // ========================================

  const isPending =
    finding.status === "pending";

  const canReview =
    isPending && finding.can_triage;

  const isAccepted =
    finding.status === "accepted";

  const isDismissed =
    finding.status === "dismissed";

  // ========================================
  // Event Handlers
  // ========================================

  function handleAccept(): void {

    if (!canReview || isUpdating) {
      return;
    }

    onAccept(finding);
  }

  function handleDismiss(): void {

    if (!canReview || isUpdating) {
      return;
    }

    onDismiss(finding);
  }

  // ========================================
  // Component Interface
  // ========================================

  return (

    <article
      aria-busy={isUpdating}
      className="
        glass-panel
        overflow-hidden
        p-5
        transition-all
        duration-300
        hover:shadow-floating
        sm:p-6
      "
    >

      {/* ==================================
          Finding Header
      ================================== */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex min-w-0 items-start gap-3">

          <div className="shrink-0 rounded-xl bg-aurora-primary/10 p-3 text-aurora-primary">

            <SourceIcon size={23} />

          </div>

          <div className="min-w-0">

            <h3 className="text-base font-extrabold text-aurora-text">

              {sourceConfig.label}

            </h3>

            <p className="mt-1 text-[11px] font-medium text-aurora-muted">

              {sourceConfig.category}

            </p>

            <div className="mt-2 flex items-center gap-1 text-[10px] text-aurora-muted">

              <Hash size={12} />

              Finding {finding.id}

            </div>

          </div>

        </div>

        {/* Severity and Status Badges */}

        <div className="flex flex-wrap items-center gap-2">

          <SeverityBadge
            severity={finding.severity}
          />

          <FindingStatusBadge
            status={finding.status}
          />

        </div>

      </div>

      {/* ==================================
          File Location
      ================================== */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/40 px-4 py-3">

        <div className="flex min-w-0 items-center gap-2">

          <FileCode
            size={17}
            className="shrink-0 text-aurora-primary"
          />

          <span
            title={finding.file_path}
            className="break-all font-mono text-xs font-semibold text-aurora-text"
          >

            {finding.file_path}

          </span>

        </div>

        <span className="shrink-0 rounded-lg bg-aurora-primary/10 px-2.5 py-1 text-[10px] font-bold text-aurora-primary">

          {finding.line !== null
            ? `Line ${finding.line}`
            : "File-level finding"}

        </span>

      </div>

      {/* ==================================
          Finding Description
      ================================== */}

      <div className="mt-5">

        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-aurora-muted">

          Detected issue

        </p>

        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-aurora-text">

          {finding.message}

        </p>

      </div>

      {/* ==================================
          Human Review Section
      ================================== */}

      <div className="mt-6 border-t border-aurora-glacier/40 pt-5">

        {/* Authorized Pending Finding */}

        {canReview && (

          <>

            <div className="grid gap-3 sm:grid-cols-2">

              {/* Accept Finding */}

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleAccept}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-emerald-200
                  bg-emerald-100/80
                  px-4
                  py-3
                  text-xs
                  font-bold
                  text-emerald-700
                  transition-all
                  duration-300
                  hover:bg-emerald-200
                  active:scale-[0.98]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >

                {isUpdating ? (

                  <LoaderCircle
                    size={17}
                    className="motion-safe:animate-spin"
                  />

                ) : (

                  <Check size={17} />

                )}

                Accept finding

              </button>

              {/* Dismiss Finding */}

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleDismiss}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-slate-200
                  bg-white/60
                  px-4
                  py-3
                  text-xs
                  font-bold
                  text-slate-600
                  transition-all
                  duration-300
                  hover:bg-slate-100
                  active:scale-[0.98]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >

                <X size={17} />

                Dismiss

              </button>

            </div>

            <div className="mt-3 flex items-center gap-2 text-[11px] text-aurora-muted">

              <ShieldCheck
                size={14}
                className="shrink-0 text-aurora-primary"
              />

              You are authorized to review this finding.

            </div>

          </>

        )}

        {/* Restricted Pending Finding */}

        {isPending && !finding.can_triage && (

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-100/60 p-4">

            <Lock
              size={19}
              className="mt-0.5 shrink-0 text-slate-500"
            />

            <div>

              <p className="text-xs font-bold text-slate-700">

                Review restricted

              </p>

              <p className="mt-1 text-xs leading-relaxed text-aurora-muted">

                You do not have permission to accept
                or dismiss this finding.

              </p>

            </div>

          </div>

        )}

        {/* ==================================
            Finalized Review Decision
        ================================== */}

        {!isPending && (

          <div
            className={`
              rounded-xl
              border
              p-4
              ${
                isAccepted
                  ? "border-emerald-200 bg-emerald-50/70"
                  : "border-slate-200 bg-slate-100/60"
              }
            `}
          >

            <div className="flex items-center gap-2">

              {isAccepted ? (

                <Check
                  size={18}
                  className="text-emerald-600"
                />

              ) : (

                <X
                  size={18}
                  className="text-slate-500"
                />

              )}

              <p
                className={`
                  text-xs
                  font-extrabold
                  ${
                    isAccepted
                      ? "text-emerald-700"
                      : "text-slate-700"
                  }
                `}
              >

                {isAccepted
                  ? "Finding accepted"
                  : "Finding dismissed"}

              </p>

              <Lock
                size={13}
                className="ml-auto text-aurora-muted"
              />

            </div>

            {/* Reviewer Information */}

            <div className="mt-3 flex items-center gap-2 text-xs text-aurora-muted">

              <UserRound
                size={15}
                className="shrink-0"
              />

              Reviewed by:

              <span className="font-bold text-aurora-text">

                {finding.reviewed_by?.name ||
                  "Reviewer unavailable"}

              </span>

            </div>

            {/* Dismissal Reason */}

            {isDismissed && (

              <div className="mt-4 rounded-lg border border-white/80 bg-white/50 p-3">

                <div className="flex items-center gap-2 text-xs font-bold text-aurora-text">

                  <MessageSquare
                    size={15}
                    className="text-aurora-primary"
                  />

                  Dismissal reason

                </div>

                <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-aurora-muted">

                  {finding.dismiss_reason ||
                    "No dismissal reason available."}

                </p>

              </div>

            )}

            <p className="mt-3 text-[10px] font-medium text-aurora-muted">

              This review decision is finalized and
              cannot be changed.

            </p>

          </div>

        )}

      </div>

    </article>

  );
}
