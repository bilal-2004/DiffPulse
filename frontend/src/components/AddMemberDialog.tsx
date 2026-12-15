
import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import {
  X,
  UserPlus,
  Mail,
  LoaderCircle,
  AlertCircle,
  Info,
  Code2,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import type {
  RepositoryMember,
} from "../api/ApiClient";

// ==========================================
// Component Props
// ==========================================

interface AddMemberDialogProps {
  repositoryId: number;
  onClose: () => void;
  onSuccess: (member: RepositoryMember) => void;
}

// ==========================================
// Add Member Dialog
// ==========================================

export default function AddMemberDialog({
  repositoryId,
  onClose,
  onSuccess,
}: AddMemberDialogProps) {
  const [email, setEmail] = useState("");

  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  // ==========================================
  // Dialog Lifecycle
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  // ==========================================
  // Add Member Handler
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    const normalizedEmail =
      email.trim().toLowerCase();

    // Validate email

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      setError(
        "Please enter a valid email address."
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const member = await apiClient.addMember(
        repositoryId,
        normalizedEmail
      );

      onSuccess(member);
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      const fieldErrors =
        apiError.getFieldErrors();

      setError(
        fieldErrors.email?.[0] ||
          apiError.toUserMessage()
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ==========================================
  // Dialog Interface
  // ==========================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-member-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isSubmitting) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-visible rounded-glass border border-white/80 bg-[#F4F5FC] p-0 text-aurora-text shadow-floating backdrop:bg-slate-900/30 backdrop:backdrop-blur-sm"
    >

      <div className="animate-slide-up p-6 sm:p-8">

        {/* Dialog Header */}

        <div className="flex items-start justify-between gap-4">

          <div className="rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">
            <UserPlus size={28} />
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl p-2 text-aurora-muted transition-colors hover:bg-white disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        <h2
          id="add-member-title"
          className="mt-5 text-2xl font-extrabold tracking-tight"
        >
          Add a team member
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-aurora-muted">
          Give a registered DiffPulse user access
          to this repository and collaborate on
          pull request reviews.
        </p>

        {/* Member Form */}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7"
        >

          <label
            htmlFor="member-email"
            className="mb-2 block text-sm font-bold"
          >
            Email address
          </label>

          <div className="relative">

            <Mail
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
            />

            <input
              id="member-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              disabled={isSubmitting}
              aria-invalid={!!error}
              aria-describedby={
                error ? "member-email-error" : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              className={`w-full rounded-xl border bg-white/80 py-4 pl-12 pr-4 text-sm outline-none transition-all focus:border-aurora-primary focus:ring-4 focus:ring-aurora-primary/10 ${
                error
                  ? "border-red-400"
                  : "border-slate-200"
              }`}
            />

          </div>

          {/* Validation Error */}

          {error && (
            <div
              id="member-email-error"
              role="alert"
              className="mt-3 flex items-center gap-2 text-xs text-red-600"
            >

              <AlertCircle
                size={16}
                className="shrink-0"
              />

              {error}

            </div>
          )}

          {/* Assigned Role */}

          <div className="mt-6">

            <p className="mb-2 text-sm font-bold">
              Repository role
            </p>

            <div className="flex items-center gap-4 rounded-xl border border-aurora-glacier/60 bg-white/50 p-4">

              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <Code2 size={23} />
              </div>

              <div>

                <p className="text-sm font-bold text-aurora-text">
                  Developer
                </p>

                <p className="mt-1 text-xs leading-relaxed text-aurora-muted">
                  Can submit pull requests, view analyses,
                  and review eligible findings.
                </p>

              </div>

            </div>

          </div>

          {/* Information Box */}

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-aurora-glacier/60 bg-aurora-glacier/20 p-4">

            <Info
              size={19}
              className="mt-0.5 shrink-0 text-aurora-primary"
            />

            <p className="text-xs leading-relaxed text-aurora-muted">
              The user must already have a DiffPulse
              account. New members are assigned the
              Developer role automatically.
            </p>

          </div>

          {/* Dialog Actions */}

          <div className="mt-7 flex flex-wrap justify-end gap-3">

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white/60 px-5 py-3 text-sm font-semibold transition-all hover:bg-white disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="glass-button flex items-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >

              {isSubmitting ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                  Adding member...
                </>
              ) : (
                <>
                  <UserPlus size={18} />

                  Add member
                </>
              )}

            </button>

          </div>

        </form>

      </div>

    </dialog>
  );
}
