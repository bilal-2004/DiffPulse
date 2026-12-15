
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  Trash2,
  AlertTriangle,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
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

interface RemoveMemberDialogProps {
  repositoryId: number;
  member: RepositoryMember;
  onClose: () => void;
  onSuccess: (member: RepositoryMember) => void;
}

// ==========================================
// Remove Member Dialog
// ==========================================

export default function RemoveMemberDialog({
  repositoryId,
  member,
  onClose,
  onSuccess,
}: RemoveMemberDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [isRemoving, setIsRemoving] =
    useState(false);

  const [error, setError] = useState("");

  const isMaintainer =
    member.role === "maintainer";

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
  // Remove Member Handler
  // ==========================================

  async function handleRemove() {
    if (isRemoving) return;

    setIsRemoving(true);
    setError("");

    try {
      await apiClient.removeMember(
        repositoryId,
        member.id
      );

      onSuccess(member);
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      setError(
        apiError.getFieldErrors().member?.[0] ||
          apiError.toUserMessage()
      );
    } finally {
      setIsRemoving(false);
    }
  }

  // ==========================================
  // Generate Member Initials
  // ==========================================

  const initials = member.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  // ==========================================
  // Dialog Interface
  // ==========================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="remove-member-title"
      aria-describedby="remove-member-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!isRemoving) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-visible rounded-glass border border-white/80 bg-[#F4F5FC] p-0 text-aurora-text shadow-floating backdrop:bg-slate-900/30 backdrop:backdrop-blur-sm"
    >

      <div className="animate-slide-up p-6 sm:p-8">

        {/* Dialog Header */}

        <div className="flex items-start justify-between gap-4">

          <div className="rounded-2xl bg-red-100 p-4 text-red-600">
            <Trash2 size={28} />
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={isRemoving}
            onClick={onClose}
            className="rounded-xl p-2 text-aurora-muted transition-colors hover:bg-white disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        <h2
          id="remove-member-title"
          className="mt-5 text-2xl font-extrabold tracking-tight"
        >
          Remove team member?
        </h2>

        <p
          id="remove-member-description"
          className="mt-2 text-sm leading-relaxed text-aurora-muted"
        >
          You are about to remove the following
          member from this repository.
        </p>

        {/* Selected Member */}

        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-white bg-white/60 p-4">

          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white ${
              isMaintainer
                ? "bg-gradient-to-br from-aurora-primary to-aurora-lavender"
                : "bg-gradient-to-br from-blue-500 to-blue-300"
            }`}
          >
            {initials}
          </div>

          <div className="min-w-0 flex-1">

            <p className="break-words text-sm font-extrabold text-aurora-text">
              {member.name}
            </p>

            <p className="mt-1 break-all text-xs text-aurora-muted">
              {member.email}
            </p>

            <span
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                isMaintainer
                  ? "bg-violet-100 text-violet-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >

              {isMaintainer ? (
                <ShieldCheck size={13} />
              ) : (
                <Code2 size={13} />
              )}

              {isMaintainer
                ? "Maintainer"
                : "Developer"}

            </span>

          </div>

        </div>

        {/* Warning Message */}

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

          <AlertTriangle
            size={21}
            className="mt-0.5 shrink-0 text-red-600"
          />

          <div>

            <p className="text-sm font-bold text-red-700">
              Repository access will be revoked
            </p>

            <p className="mt-2 text-xs leading-relaxed text-red-600">
              This member will no longer be able to
              access this repository's analyses,
              findings, review reports or changelogs
              through DiffPulse.
            </p>

          </div>

        </div>

        {/* Error Message */}

        {error && (

          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >

            <AlertCircle
              size={17}
              className="shrink-0"
            />

            {error}

          </div>

        )}

        {/* Dialog Actions */}

        <div className="mt-7 flex flex-wrap justify-end gap-3">

          <button
            type="button"
            autoFocus
            disabled={isRemoving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white/70 px-5 py-3 text-sm font-semibold text-aurora-text transition-all hover:bg-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isRemoving}
            onClick={() => void handleRemove()}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {isRemoving ? (

              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />

                Removing...
              </>

            ) : (

              <>
                <Trash2 size={18} />

                Remove member
              </>

            )}

          </button>

        </div>

      </div>

    </dialog>
  );
}
