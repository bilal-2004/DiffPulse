import { useEffect, useRef, useState } from "react";

import {
  ShieldCheck,
  AlertTriangle,
  X,
  Lock,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import type { Changelog } from "../types/models";

interface ApproveChangelogDialogProps {
  analysisId: number;
  changelog: Changelog;
  onClose: () => void;
  onSuccess: (changelog: Changelog) => void;
}

export default function ApproveChangelogDialog({
  analysisId,
  changelog,
  onClose,
  onSuccess,
}: ApproveChangelogDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [confirmed, setConfirmed] = useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // ==========================================
  // Open Confirmation Dialog
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // ==========================================
  // Approval Validation
  // ==========================================

  const canApprove =
    changelog.status === "draft" &&
    changelog.can_approve;

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // ==========================================
  // Approve Changelog
  // ==========================================

  async function handleApprove() {
    if (
      !canApprove ||
      !confirmed ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const approvedChangelog =
        await apiClient.approveChangelog(
          analysisId
        );

      onSuccess(approvedChangelog);
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      const fieldErrors =
        apiError.getFieldErrors();

      const firstFieldError =
        Object.values(fieldErrors).flat()[0];

      setError(
        firstFieldError ??
          apiError.toUserMessage()
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // ==========================================
  // Dialog Interface
  // ==========================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="approve-changelog-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[28px] border border-white/80 bg-aurora-surface p-0 text-aurora-text shadow-floating backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm"
    >
      <div className="animate-slide-up p-6 sm:p-8">

        {/* Dialog Header */}

        <div className="flex items-start justify-between gap-4">

          <div className="rounded-2xl bg-emerald-100 p-4 text-emerald-600">
            <ShieldCheck size={32} />
          </div>

          <button
            type="button"
            aria-label="Close approval dialog"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-xl p-2 text-aurora-muted transition-all hover:bg-slate-200/60 disabled:opacity-50"
          >
            <X size={21} />
          </button>

        </div>

        <h2
          id="approve-changelog-title"
          className="mt-5 text-2xl font-extrabold"
        >
          Approve changelog?
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-aurora-muted">
          You are about to finalize the changelog
          for this pull request.
        </p>

        {/* Permanent Approval Warning */}

        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">

          <div className="flex items-start gap-3">

            <AlertTriangle
              size={22}
              className="mt-0.5 shrink-0 text-amber-600"
            />

            <div>
              <h3 className="text-sm font-extrabold text-amber-800">
                This action is permanent
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-amber-700">
                Once approved, the changelog becomes
                read-only and cannot be edited or
                reverted to draft.
              </p>
            </div>

          </div>

        </div>

        {/* Approval Availability */}

        {canApprove ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">

            <CheckCircle2
              size={21}
              className="shrink-0 text-emerald-600"
            />

            <div>
              <p className="text-sm font-bold text-emerald-800">
                Ready for approval
              </p>

              <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                Current approval requirements
                have been satisfied.
              </p>
            </div>

          </div>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">

            <Lock
              size={20}
              className="shrink-0 text-red-600"
            />

            <div>
              <p className="text-sm font-bold text-red-800">
                Approval unavailable
              </p>

              <p className="mt-1 text-xs leading-relaxed text-red-700">
                {changelog.status === "approved"
                  ? "This changelog has already been approved."
                  : changelog.blocking_reason ??
                    "Approval requirements have not been satisfied."}
              </p>
            </div>

          </div>
        )}

        {/* Confirmation Checkbox */}

        <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-aurora-glacier/40 bg-white/60 p-4">

          <input
            type="checkbox"
            checked={confirmed}
            disabled={!canApprove || isSubmitting}
            onChange={(event) =>
              setConfirmed(event.target.checked)
            }
            className="mt-0.5 h-4 w-4 shrink-0 accent-aurora-primary"
          />

          <span className="text-xs font-semibold leading-relaxed text-aurora-text">
            I have reviewed the changelog and
            understand that it cannot be modified
            after approval.
          </span>

        </label>

        {/* Error Message */}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700"
          >
            <AlertCircle
              size={18}
              className="shrink-0"
            />

            {error}
          </div>
        )}

        {/* Dialog Actions */}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-xl border border-aurora-glacier/40 bg-white/60 px-5 py-3 text-sm font-bold text-aurora-muted transition-all hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleApprove}
            disabled={
              !canApprove ||
              !confirmed ||
              isSubmitting
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-all duration-300 hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <ShieldCheck size={18} />
            )}

            {isSubmitting
              ? "Approving..."
              : "Approve changelog"}
          </button>

        </div>

      </div>
    </dialog>
  );
}