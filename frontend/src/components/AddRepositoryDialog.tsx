import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  GitBranch,
  Link2,
  Plus,
  LoaderCircle,
  AlertCircle,
  Info,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import type { Repository } from "../types/models";

interface AddRepositoryDialogProps {
  onClose: () => void;
  onSuccess: (repository: Repository) => void;
}

export default function AddRepositoryDialog({
  onClose,
  onSuccess,
}: AddRepositoryDialogProps) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      dialog?.close();
    };
  }, []);

  // ==========================================
  // Add Repository Handler
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    const normalizedUrl = url
      .trim()
      .replace(/\/+$/, "")
      .replace(/\.git$/i, "");

    const match = normalizedUrl.match(
      /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([\w.-]+)$/i
    );

    if (
      !match ||
      match[2] === "." ||
      match[2] === ".."
    ) {
      setError(
        "Please enter a valid GitHub repository URL."
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const repository =
        await apiClient.addRepository(normalizedUrl);

      onSuccess(repository);
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      const fieldErrors =
        apiError.getFieldErrors();

      setError(
        fieldErrors.url?.[0] ||
          apiError.toUserMessage()
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-repository-title"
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
            <GitBranch size={28} />
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-xl p-2 text-aurora-muted transition-colors hover:bg-white disabled:opacity-50"
          >
            <X size={22} />
          </button>

        </div>

        <h2
          id="add-repository-title"
          className="mt-5 text-2xl font-extrabold tracking-tight"
        >
          Connect a repository
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-aurora-muted">
          Add a public GitHub repository to your
          DiffPulse workspace.
        </p>

        {/* Repository Form */}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7"
        >

          <label
            htmlFor="repository-url"
            className="mb-2 block text-sm font-bold"
          >
            GitHub repository URL
          </label>

          <div className="relative">

            <Link2
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
            />

            <input
              id="repository-url"
              type="url"
              placeholder="https://github.com/owner/repository"
              value={url}
              disabled={isSubmitting}
              aria-invalid={!!error}
              aria-describedby={
                error ? "repository-error" : undefined
              }
              onChange={(event) => {
                setUrl(event.target.value);
                setError("");
              }}
              className={`w-full rounded-xl border bg-white/80 py-4 pl-12 pr-4 text-sm outline-none transition-all focus:border-aurora-primary focus:ring-4 focus:ring-aurora-primary/10 ${
                error
                  ? "border-red-400"
                  : "border-slate-200"
              }`}
            />

          </div>

          {error && (
            <div
              id="repository-error"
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

          {/* Information Box */}

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-aurora-glacier/60 bg-aurora-glacier/20 p-4">

            <Info
              size={19}
              className="mt-0.5 shrink-0 text-aurora-primary"
            />

            <p className="text-xs leading-relaxed text-aurora-muted">
              DiffPulse supports public GitHub
              repositories. You will automatically
              become the Maintainer of the repository
              you add within DiffPulse.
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
                  Connecting...
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Add repository
                </>
              )}

            </button>

          </div>

        </form>

      </div>

    </dialog>
  );
}