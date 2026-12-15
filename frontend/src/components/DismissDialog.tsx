
import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  X,
  MessageSquare,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  FileCode,
  LoaderCircle,
  Lock,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";

import {
  normalizeApiError,
} from "../api/ApiError";

import {
  validateDismissReason,
} from "../utils/validators";

import type {
  Finding,
} from "../types/models";

import SeverityBadge from "./SeverityBadge";

// ==========================================
// Component Props
// ==========================================

interface DismissDialogProps {
  finding: Finding;
  onClose: () => void;
  onSuccess: (finding: Finding) => void;
}

// ==========================================
// Dismiss Finding Dialog
// ==========================================

export default function DismissDialog({
  finding,
  onClose,
  onSuccess,
}: DismissDialogProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const reasonRef =
    useRef<HTMLTextAreaElement>(null);

  const submittingRef =
    useRef(false);

  // ========================================
  // Component State
  // ========================================

  const [reason, setReason] =
    useState("");

  const [fieldError, setFieldError] =
    useState<string | null>(null);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  // ========================================
  // Derived Validation State
  // ========================================

  const characterCount =
    reason.trim().length;

  const validation =
    validateDismissReason(reason);

  const canDismiss =
    finding.status === "pending" &&
    finding.can_triage;

  const canSubmit =
    validation.isValid &&
    canDismiss &&
    !isSubmitting;

  // ========================================
  // Native Dialog Lifecycle
  // ========================================

  useEffect(() => {

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      reasonRef.current?.focus();
    }

    return () => {

      if (dialog?.open) {
        dialog.close();
      }

    };

  }, []);

  // ========================================
  // Close Dialog
  // ========================================

  function handleClose(): void {

    if (submittingRef.current) {
      return;
    }

    onClose();
  }

  // ========================================
  // Handle Reason Changes
  // ========================================

  function handleReasonChange(
    value: string
  ): void {

    setReason(value);
    setFieldError(null);
    setSubmitError(null);
  }

  // ========================================
  // Submit Dismissal Decision
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {

    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setFieldError(null);
    setSubmitError(null);

    // Validate review permissions

    if (!canDismiss) {

      setSubmitError(
        "You do not have permission to dismiss this finding."
      );

      return;
    }

    // Validate dismissal reason

    const result =
      validateDismissReason(reason);

    if (!result.isValid) {

      setFieldError(
        result.error ??
        "Enter a valid dismissal reason."
      );

      reasonRef.current?.focus();

      return;
    }

    // Prevent duplicate submissions

    submittingRef.current = true;
    setIsSubmitting(true);

    try {

      const updatedFinding =
        await apiClient.updateFinding(
          finding.id,
          "dismissed",
          reason.trim()
        );

      onSuccess(updatedFinding);

    } catch (error: unknown) {

      const apiError =
        normalizeApiError(error);

      const fields =
        apiError.getFieldErrors();

      const reasonError =
        fields.reason?.[0] ??
        fields.dismiss_reason?.[0];

      if (reasonError) {

        setFieldError(reasonError);

        reasonRef.current?.focus();

      } else {

        setSubmitError(
          apiError.toUserMessage()
        );

      }

    } finally {

      submittingRef.current = false;
      setIsSubmitting(false);

    }
  }

  // ========================================
  // Dialog Interface
  // ========================================

  return (

    <dialog
      ref={dialogRef}
      aria-labelledby="dismiss-dialog-title"
      aria-describedby="dismiss-dialog-description"
      onCancel={(event) => {

        event.preventDefault();

        handleClose();

      }}
      className="
        m-auto
        max-h-[90vh]
        w-[calc(100%-2rem)]
        max-w-lg
        overflow-y-auto
        rounded-3xl
        border
        border-white/80
        bg-aurora-surface
        p-0
        text-aurora-text
        shadow-floating
        backdrop:bg-slate-900/40
        backdrop:backdrop-blur-sm
      "
    >

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="p-6 sm:p-8"
      >

        {/* ==================================
            Dialog Header
        ================================== */}

        <div className="flex items-start gap-4">

          <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">

            <MessageSquare size={27} />

          </div>

          <div className="min-w-0 flex-1">

            <h2
              id="dismiss-dialog-title"
              className="text-xl font-extrabold text-aurora-text"
            >

              Dismiss finding

            </h2>

            <p
              id="dismiss-dialog-description"
              className="mt-2 text-xs leading-relaxed text-aurora-muted"
            >

              Provide a reason for dismissing
              this detected issue.

            </p>

          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close dismissal dialog"
            className="rounded-lg p-2 text-aurora-muted transition-colors hover:bg-slate-200 disabled:opacity-50"
          >

            <X size={20} />

          </button>

        </div>

        {/* ==================================
            Finding Summary
        ================================== */}

        <div className="mt-6 rounded-2xl border border-aurora-glacier/30 bg-aurora-background/60 p-4">

          <div className="flex flex-wrap items-center gap-2">

            <SeverityBadge
              severity={finding.severity}
              size="sm"
            />

            <span className="text-xs font-extrabold text-aurora-text">

              Finding #{finding.id}

            </span>

          </div>

          <div className="mt-3 flex items-start gap-2">

            <FileCode
              size={16}
              className="shrink-0 text-aurora-primary"
            />

            <span className="break-all font-mono text-xs text-aurora-muted">

              {finding.file_path}

              {finding.line !== null
                ? ` · Line ${finding.line}`
                : " · File-level finding"}

            </span>

          </div>

          <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-aurora-text">

            {finding.message}

          </p>

        </div>

        {/* ==================================
            Dismissal Reason Input
        ================================== */}

        <div className="mt-6">

          <label
            htmlFor="dismiss-reason"
            className="mb-2 block text-sm font-bold text-aurora-text"
          >

            Dismissal reason

            <span className="ml-1 text-red-500">
              *
            </span>

          </label>

          <textarea
            ref={reasonRef}
            id="dismiss-reason"
            name="reason"
            value={reason}
            required
            rows={4}
            disabled={isSubmitting || !canDismiss}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={
              fieldError
                ? "dismiss-reason-help dismiss-reason-error"
                : "dismiss-reason-help"
            }
            onChange={(event) =>
              handleReasonChange(
                event.target.value
              )
            }
            placeholder="Explain why this finding should be dismissed..."
            className={`
              w-full
              resize-y
              rounded-xl
              border
              bg-white/80
              px-4
              py-3
              text-sm
              leading-relaxed
              text-aurora-text
              outline-none
              transition-all
              placeholder:text-slate-400
              focus:ring-2
              disabled:cursor-not-allowed
              disabled:opacity-60
              ${
                fieldError
                  ? "border-red-400 focus:ring-red-100"
                  : "border-aurora-glacier/60 focus:border-aurora-primary focus:ring-aurora-primary/20"
              }
            `}
          />

          {/* Character Counter */}

          <div
            id="dismiss-reason-help"
            className="mt-2 flex flex-wrap items-center justify-between gap-2"
          >

            <div
              className={`
                flex items-center gap-1.5 text-[11px] font-medium
                ${
                  validation.isValid
                    ? "text-emerald-600"
                    : "text-aurora-muted"
                }
              `}
            >

              {validation.isValid && (

                <CheckCircle2 size={14} />

              )}

              {validation.isValid
                ? "Valid dismissal reason"
                : "Minimum 10 characters required"}

            </div>

            <span className="text-[11px] font-medium text-aurora-muted">

              {characterCount} characters

            </span>

          </div>

          {/* Field Validation Error */}

          {fieldError && (

            <div
              id="dismiss-reason-error"
              role="alert"
              className="mt-2 flex items-center gap-2 text-xs font-medium text-red-600"
            >

              <AlertCircle
                size={14}
                className="shrink-0"
              />

              {fieldError}

            </div>

          )}

        </div>

        {/* ==================================
            Permanent Decision Warning
        ================================== */}

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <AlertTriangle
            size={21}
            className="mt-0.5 shrink-0 text-amber-600"
          />

          <div>

            <p className="text-xs font-extrabold text-amber-800">

              Permanent decision

            </p>

            <p className="mt-1 text-xs leading-relaxed text-amber-700">

              Once dismissed, this finding cannot
              be reviewed again. Your identity and
              dismissal reason will be recorded.

            </p>

          </div>

        </div>

        {/* ==================================
            Permission Restriction
        ================================== */}

        {!canDismiss && (

          <div
            role="alert"
            className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 p-4 text-xs text-slate-600"
          >

            <Lock
              size={18}
              className="shrink-0"
            />

            You are not authorized to dismiss
            this finding.

          </div>

        )}

        {/* ==================================
            API Error Message
        ================================== */}

        {submitError && (

          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700"
          >

            <AlertCircle
              size={19}
              className="shrink-0"
            />

            {submitError}

          </div>

        )}

        {/* ==================================
            Dialog Action Buttons
        ================================== */}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="
              rounded-xl
              border
              border-aurora-glacier/60
              bg-white/60
              px-5
              py-3
              text-sm
              font-bold
              text-aurora-muted
              transition-all
              hover:bg-white
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            Cancel

          </button>

          <button
            type="submit"
            disabled={!canSubmit}
            className="
              flex
              items-center
              justify-center
              gap-2
              rounded-xl
              bg-aurora-primary
              px-5
              py-3
              text-sm
              font-bold
              text-white
              transition-all
              duration-300
              hover:brightness-110
              active:scale-[0.98]
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >

            {isSubmitting ? (

              <>

                <LoaderCircle
                  size={17}
                  className="motion-safe:animate-spin"
                />

                Dismissing...

              </>

            ) : (

              <>

                <CheckCircle2 size={17} />

                Confirm dismissal

              </>

            )}

          </button>

        </div>

      </form>

    </dialog>

  );
}
