import { useCallback, useEffect, useRef, useState } from "react";

import {
  ListChecks,
  Pencil,
  Save,
  ShieldCheck,
  Download,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Lock,
  Eye,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import type {
  Analysis,
  Changelog,
  Role,
} from "../types/models";

import MarkdownViewer from "./MarkdownViewer";
import Toast from "./Toast";
import ChangelogStatusBadge from "./ChangelogStatusBadge";
import ApproveChangelogDialog from "./ApproveChangelogDialog";

import {
  downloadMarkdown,
  getChangelogFilename,
} from "../utils/download";

interface ChangelogTabProps {
  analysis: Analysis;
}

export default function ChangelogTab({
  analysis,
}: ChangelogTabProps) {
  const [changelog, setChangelog] =
    useState<Changelog | null>(null);

  const [role, setRole] =
    useState<Role | null>(null);

  const [markdown, setMarkdown] =
    useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [notification, setNotification] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [showApprovalDialog, setShowApprovalDialog] =
    useState(false);

  const savingRef = useRef(false);

  // ==========================================
  // Load Changelog and Repository Role
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadChangelog() {
      setIsLoading(true);
      setError(null);
      setActionError(null);
      setChangelog(null);
      setRole(null);

      try {
        const [changelogResponse, repository] =
          await Promise.all([
            apiClient.getChangelog(analysis.id),
            apiClient.getRepository(
              analysis.repository_id
            ),
          ]);

        if (!cancelled) {
          setChangelog(changelogResponse);
          setMarkdown(
            changelogResponse.markdown_body
          );
          setRole(repository.my_role);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            normalizeApiError(err).toUserMessage()
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadChangelog();

    return () => {
      cancelled = true;
    };
  }, [
    analysis.id,
    analysis.repository_id,
    refreshKey,
  ]);

  // ==========================================
  // Permission and State Management
  // ==========================================

  const isMaintainer = role === "maintainer";

  const isApproved =
    changelog?.status === "approved";

  const canEdit =
    isMaintainer &&
    changelog?.status === "draft";

  const hasUnsavedChanges =
    changelog !== null &&
    markdown !== changelog.markdown_body;

  const canApprove =
    canEdit &&
    changelog?.can_approve === true &&
    !hasUnsavedChanges &&
    !isSaving;

  // ==========================================
  // Notification Timer
  // ==========================================

  const dismissNotification = useCallback(() => {
    setNotification(null);
  }, []);

  // ==========================================
  // Prevent Accidental Browser Exit
  // ==========================================

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    function handleBeforeUnload(
      event: BeforeUnloadEvent
    ) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };
  }, [hasUnsavedChanges]);

  // ==========================================
  // Refresh Changelog
  // ==========================================

  function handleRefresh() {
    if (isSaving || showApprovalDialog) return;

    if (
      hasUnsavedChanges &&
      !window.confirm(
        "Discard your unsaved changelog changes?"
      )
    ) {
      return;
    }

    setNotification(null);
    setRefreshKey((previous) => previous + 1);
  }

  // ==========================================
  // Save Changelog Draft
  // ==========================================

  async function handleSave() {
    if (
      !canEdit ||
      !hasUnsavedChanges ||
      savingRef.current
    ) {
      return;
    }

    if (!markdown.trim()) {
      setActionError(
        "Changelog content cannot be empty."
      );
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setActionError(null);
    setNotification(null);

    try {
      const updatedChangelog =
        await apiClient.updateChangelog(
          analysis.id,
          markdown
        );

      setChangelog(updatedChangelog);

      setMarkdown(
        updatedChangelog.markdown_body
      );

      setNotification(
        "Changelog draft saved successfully."
      );
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      const fieldError =
        Object.values(
          apiError.getFieldErrors()
        ).flat()[0];

      setActionError(
        fieldError ?? apiError.toUserMessage()
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  // ==========================================
  // Handle Successful Approval
  // ==========================================

  function handleApprovalSuccess(
    approvedChangelog: Changelog
  ) {
    setChangelog(approvedChangelog);

    setMarkdown(
      approvedChangelog.markdown_body
    );

    setShowApprovalDialog(false);
    setActionError(null);

    setNotification(
      "Changelog approved and finalized successfully."
    );
  }

  // ==========================================
  // Download Approved Changelog
  // ==========================================

  function handleDownload() {
    if (
      !changelog ||
      changelog.status !== "approved"
    ) {
      return;
    }

    setActionError(null);

    try {
      downloadMarkdown(
        changelog.markdown_body,
        getChangelogFilename(
          analysis.pr_number
        )
      );

      setNotification(
        "Changelog download started."
      );
    } catch {
      setActionError(
        "Unable to download the changelog."
      );
    }
  }

  // ==========================================
  // Loading State
  // ==========================================

  if (isLoading) {
    return (
      <div className="glass-panel flex min-h-[350px] flex-col items-center justify-center p-8 text-center">

        <div className="rounded-2xl bg-aurora-primary/10 p-5">
          <LoaderCircle
            size={36}
            className="animate-spin text-aurora-primary"
          />
        </div>

        <h3 className="mt-5 font-extrabold text-aurora-text">
          Loading changelog
        </h3>

        <p className="mt-2 text-sm text-aurora-muted">
          Retrieving release documentation.
        </p>

      </div>
    );
  }

  // ==========================================
  // Error State
  // ==========================================

  if (error || !changelog) {
    return (
      <div
        role="alert"
        className="glass-panel flex min-h-[350px] flex-col items-center justify-center p-8 text-center"
      >

        <div className="rounded-2xl bg-red-100 p-5 text-red-600">
          <AlertCircle size={36} />
        </div>

        <h3 className="mt-5 font-extrabold text-aurora-text">
          Unable to load changelog
        </h3>

        <p className="mt-2 text-sm text-aurora-muted">
          {error ?? "Changelog is unavailable."}
        </p>

        <button
          type="button"
          onClick={handleRefresh}
          className="glass-button mt-6 flex items-center gap-2 text-sm"
        >
          <RefreshCw size={16} />
          Try again
        </button>

      </div>
    );
  }

  // ==========================================
  // Main Changelog Interface
  // ==========================================

  return (
    <section className="animate-fade-in space-y-5">

      {/* Changelog Header */}

      <div className="glass-panel p-5 sm:p-7">

        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

          <div className="flex items-start gap-4">

            <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">
              <ListChecks size={28} />
            </div>

            <div>

              <div className="flex flex-wrap items-center gap-3">

                <h2 className="text-xl font-extrabold text-aurora-text">
                  Changelog
                </h2>

                <ChangelogStatusBadge
                  status={changelog.status}
                />

              </div>

              <p className="mt-2 text-sm leading-relaxed text-aurora-muted">
                Release documentation for pull
                request #{analysis.pr_number}.
              </p>

            </div>

          </div>

          {/* Action Buttons */}

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={handleRefresh}
              disabled={
                isSaving || showApprovalDialog
              }
              className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/50 px-4 py-3 text-xs font-bold text-aurora-muted transition-all hover:bg-white disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            {canEdit && (
              <>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={
                    !hasUnsavedChanges ||
                    isSaving ||
                    !markdown.trim() ||
                    showApprovalDialog
                  }
                  className="glass-button flex items-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {isSaving ? (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  {isSaving
                    ? "Saving..."
                    : "Save draft"}

                </button>

                <button
                  type="button"
                  onClick={() =>
                    setShowApprovalDialog(true)
                  }
                  disabled={
                    !canApprove ||
                    showApprovalDialog
                  }
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShieldCheck size={16} />
                  Approve
                </button>

              </>
            )}

            {isApproved && (
              <button
                type="button"
                onClick={handleDownload}
                className="glass-button flex items-center gap-2 text-xs"
              >
                <Download size={16} />
                Download .md
              </button>
            )}

          </div>

        </div>

      </div>

      {/* Success Notification */}

      {notification && (
        <Toast
          message={notification}
          type="success"
          onClose={dismissNotification}
        />
      )}

      {/* Error Notification */}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {actionError}
        </div>
      )}

      {/* Approved Changelog Information */}

      {isApproved && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5">

          <div className="flex items-start gap-3">

            <ShieldCheck
              size={25}
              className="shrink-0 text-emerald-600"
            />

            <div>

              <h3 className="text-sm font-extrabold text-emerald-800">
                Changelog finalized
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                This changelog is approved and
                permanently read-only.
              </p>

              <p className="mt-3 text-xs font-semibold text-emerald-700">
                Approved by:{" "}
                {changelog.approved_by?.name ??
                  "Unknown reviewer"}
              </p>

              {changelog.approved_at && (
                <p className="mt-1 text-xs text-emerald-700">
                  Approved on:{" "}
                  {new Date(
                    changelog.approved_at
                  ).toLocaleString()}
                </p>
              )}

            </div>

          </div>

        </div>
      )}

      {/* Developer Read-only Information */}

      {!isMaintainer && !isApproved && (
        <div className="flex items-start gap-3 rounded-2xl border border-aurora-glacier/40 bg-white/50 p-4">

          <Lock
            size={21}
            className="shrink-0 text-aurora-primary"
          />

          <div>

            <p className="text-sm font-bold text-aurora-text">
              Read-only access
            </p>

            <p className="mt-1 text-xs leading-relaxed text-aurora-muted">
              Only repository Maintainers can edit
              and approve changelog drafts.
            </p>

          </div>

        </div>
      )}

      {/* Approval Blocking Reason */}

      {canEdit && !changelog.can_approve && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">

          <AlertCircle
            size={22}
            className="shrink-0 text-amber-600"
          />

          <div>

            <p className="text-sm font-extrabold text-amber-800">
              Approval blocked
            </p>

            <p className="mt-1 text-xs leading-relaxed text-amber-700">
              {changelog.blocking_reason ??
                "Approval requirements have not been satisfied."}
            </p>

          </div>

        </div>
      )}

      {/* Unsaved Changes Warning */}

      {canEdit && hasUnsavedChanges && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-700">

          <Pencil
            size={18}
            className="shrink-0"
          />

          You have unsaved changes. Save your
          draft before approving.

        </div>
      )}

      {/* Editor and Live Preview */}

      <div
        className={
          canEdit
            ? "grid min-w-0 gap-5 xl:grid-cols-2"
            : "grid min-w-0 gap-5"
        }
      >

        {/* Markdown Editor */}

        {canEdit && (
          <div className="glass-panel min-w-0 overflow-hidden">

            <div className="flex items-center justify-between gap-3 border-b border-white/70 bg-white/30 p-5">

              <div className="flex items-center gap-2">

                <Pencil
                  size={19}
                  className="text-aurora-primary"
                />

                <h3 className="text-sm font-extrabold text-aurora-text">
                  Markdown editor
                </h3>

              </div>

              <span className="text-[10px] font-bold text-aurora-muted">
                EDITABLE
              </span>

            </div>

            <div className="p-4 sm:p-5">

              <textarea
                aria-label="Changelog Markdown editor"
                value={markdown}
                onChange={(event) => {
                  setMarkdown(event.target.value);
                  setActionError(null);
                }}
                disabled={
                  isSaving || showApprovalDialog
                }
                spellCheck={false}
                placeholder="Write your changelog in Markdown..."
                className="min-h-[480px] w-full resize-y rounded-2xl border border-aurora-glacier/40 bg-white/60 p-4 font-mono text-xs leading-relaxed text-aurora-text outline-none transition-all focus:border-aurora-primary focus:ring-2 focus:ring-aurora-primary/10 disabled:opacity-60"
              />

              <div className="mt-3 flex items-center justify-between gap-3 text-[10px] font-semibold text-aurora-muted">

                <span>
                  Markdown supported
                </span>

                <span>
                  {markdown.length} characters
                </span>

              </div>

            </div>

          </div>
        )}

        {/* Live Markdown Preview */}

        <div className="glass-panel min-w-0 overflow-hidden">

          <div className="flex items-center justify-between gap-3 border-b border-white/70 bg-white/30 p-5">

            <div className="flex items-center gap-2">

              <Eye
                size={19}
                className="text-aurora-primary"
              />

              <h3 className="text-sm font-extrabold text-aurora-text">
                {canEdit
                  ? "Live preview"
                  : "Changelog preview"}
              </h3>

            </div>

            <span className="rounded-full bg-aurora-primary/10 px-3 py-1.5 text-[10px] font-bold text-aurora-primary">
              {canEdit
                ? "LIVE"
                : "READ-ONLY"}
            </span>

          </div>

          <div className="min-h-[480px] break-words p-5 sm:p-7">

            <MarkdownViewer
              markdown={markdown}
              emptyMessage="No changelog content is currently available."
            />

          </div>

        </div>

      </div>

      {/* Changelog Footer */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/30 p-4">

        <div className="flex items-center gap-2 text-xs text-aurora-muted">

          <ListChecks
            size={17}
            className="text-aurora-primary"
          />

          {getChangelogFilename(
            analysis.pr_number
          )}

        </div>

        <span className="text-xs font-semibold text-aurora-muted">
          AI assists. Humans decide.
        </span>

      </div>

      {/* Approval Confirmation Dialog */}

      {showApprovalDialog && canEdit && (
        <ApproveChangelogDialog
          analysisId={analysis.id}
          changelog={changelog}
          onClose={() =>
            setShowApprovalDialog(false)
          }
          onSuccess={handleApprovalSuccess}
        />
      )}

    </section>
  );
}