import { useCallback, useEffect, useState } from "react";

import {
  FileText,
  Copy,
  Download,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import type { ReviewReport } from "../api/ApiClient";
import type { Analysis } from "../types/models";

import MarkdownViewer from "./MarkdownViewer";
import Toast from "./Toast";

import {
  downloadMarkdown,
  getReviewReportFilename,
} from "../utils/download";

interface ReviewReportTabProps {
  analysis: Analysis;
}

export default function ReviewReportTab({
  analysis,
}: ReviewReportTabProps) {
  const [report, setReport] =
    useState<ReviewReport | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [notification, setNotification] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [isCopying, setIsCopying] =
    useState(false);

  // ==========================================
  // Load Review Report
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      setIsLoading(true);
      setError(null);
      setActionError(null);
      setReport(null);

      try {
        const response =
          await apiClient.getReviewReport(
            analysis.id
          );

        if (!cancelled) {
          setReport(response);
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

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [analysis.id, refreshKey]);

  const dismissNotification = useCallback(() => {
    setNotification(null);
  }, []);

  // ==========================================
  // Report Availability
  // ==========================================

  const hasContent = Boolean(
    report?.markdown_body.trim()
  );

  // ==========================================
  // Refresh Report
  // ==========================================

  function handleRefresh() {
    setNotification(null);
    setRefreshKey((previous) => previous + 1);
  }

  // ==========================================
  // Copy Markdown
  // ==========================================

  async function handleCopy() {
    if (!report || !hasContent || isCopying) {
      return;
    }

    setIsCopying(true);
    setActionError(null);
    setNotification(null);

    try {
      await navigator.clipboard.writeText(
        report.markdown_body
      );

      setNotification(
        "Review report copied to clipboard."
      );
    } catch {
      setActionError(
        "Unable to copy the report. Please check your browser permissions or download the file instead."
      );
    } finally {
      setIsCopying(false);
    }
  }

  // ==========================================
  // Download Markdown
  // ==========================================

  function handleDownload() {
    if (!report || !hasContent) return;

    setActionError(null);
    setNotification(null);

    try {
      downloadMarkdown(
        report.markdown_body,
        getReviewReportFilename(
          analysis.pr_number
        )
      );

      setNotification(
        "Review report download started."
      );
    } catch {
      setActionError(
        "Unable to download the report. Please try again."
      );
    }
  }

  // ==========================================
  // Main Interface
  // ==========================================

  return (
    <section className="animate-fade-in space-y-5">

      {/* Report Header */}

      <div className="glass-panel p-5 sm:p-7">

        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

          <div className="flex items-start gap-4">

            <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">
              <FileText size={28} />
            </div>

            <div>
              <h2 className="text-xl font-extrabold text-aurora-text">
                Review Report
              </h2>

              <p className="mt-1 text-sm leading-relaxed text-aurora-muted">
                A structured summary of pull request
                #{analysis.pr_number} and its
                accepted findings.
              </p>
            </div>

          </div>

          {/* Action Buttons */}

          <div className="flex flex-wrap items-center gap-3">

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || isCopying}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/80 bg-white/50 px-4 py-3 text-xs font-bold text-aurora-muted transition-all hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  isLoading ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={
                isLoading ||
                !hasContent ||
                isCopying
              }
              className="flex items-center justify-center gap-2 rounded-xl border border-aurora-primary/20 bg-aurora-primary/5 px-4 py-3 text-xs font-bold text-aurora-primary transition-all hover:bg-aurora-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCopying ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Copy size={16} />
              )}

              {isCopying
                ? "Copying..."
                : "Copy Markdown"}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isLoading || !hasContent}
              className="glass-button flex items-center justify-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              Download .md
            </button>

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

      {/* Action Error */}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {actionError}
        </div>
      )}

      {/* Human Review Information */}

      <div className="flex items-start gap-3 rounded-2xl border border-aurora-primary/10 bg-aurora-primary/5 p-4">

        <ShieldCheck
          size={22}
          className="mt-0.5 shrink-0 text-aurora-primary"
        />

        <div>
          <p className="text-sm font-bold text-aurora-text">
            Human-reviewed findings
          </p>

          <p className="mt-1 text-xs leading-relaxed text-aurora-muted">
            Only accepted findings are included as
            confirmed issues in this report. Pending
            and dismissed findings are excluded from
            the accepted findings section.
          </p>
        </div>

      </div>

      {/* Loading State */}

      {isLoading && (
        <div className="glass-panel flex min-h-[350px] flex-col items-center justify-center p-8 text-center">

          <div className="rounded-2xl bg-aurora-primary/10 p-5">
            <LoaderCircle
              size={36}
              className="animate-spin text-aurora-primary"
            />
          </div>

          <h3 className="mt-5 font-extrabold text-aurora-text">
            Loading review report
          </h3>

          <p className="mt-2 text-sm text-aurora-muted">
            Retrieving the latest review information.
          </p>

        </div>
      )}

      {/* Error State */}

      {!isLoading && error && (
        <div
          role="alert"
          className="glass-panel flex min-h-[350px] flex-col items-center justify-center p-8 text-center"
        >

          <div className="rounded-2xl bg-red-100 p-5 text-red-600">
            <AlertCircle size={36} />
          </div>

          <h3 className="mt-5 font-extrabold text-aurora-text">
            Unable to load report
          </h3>

          <p className="mt-2 max-w-md text-sm leading-relaxed text-aurora-muted">
            {error}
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
      )}

      {/* Report Content */}

      {!isLoading && !error && (
        <div className="glass-panel overflow-hidden">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/70 bg-white/30 px-5 py-4 sm:px-7">

            <div className="flex min-w-0 items-center gap-2">

              <FileText
                size={18}
                className="shrink-0 text-aurora-primary"
              />

              <span className="break-all text-xs font-bold text-aurora-muted">
                {getReviewReportFilename(
                  analysis.pr_number
                )}
              </span>

            </div>

            <span className="rounded-full border border-aurora-primary/10 bg-aurora-primary/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-aurora-primary">
              Markdown Preview
            </span>

          </div>

          <div className="p-5 sm:p-8 lg:p-10">

            <MarkdownViewer
              markdown={report?.markdown_body ?? ""}
              emptyMessage="No review report is currently available. Try refreshing the report."
            />

          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/70 bg-white/20 px-5 py-4 sm:px-7">

            <div className="flex items-center gap-2 text-xs text-aurora-muted">

              <ShieldCheck
                size={16}
                className="text-aurora-primary"
              />

              Generated by DiffPulse

            </div>

            <span className="text-xs font-semibold text-aurora-muted">
              AI assists. Humans decide.
            </span>

          </div>

        </div>
      )}

    </section>
  );
}