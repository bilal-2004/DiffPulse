
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import type { FormEvent } from "react";

import { useNavigate } from "react-router-dom";

import {
  GitPullRequest,
  Link2,
  ShieldCheck,
  Brain,
  FileText,
  ScanSearch,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  History,
  CheckCircle2,
  Activity,
  Search,
  Inbox,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";

import { normalizeApiError } from "../api/ApiError";

import {
  validatePullRequestUrl,
} from "../utils/validators";

import AnalysisCard from "./AnalysisCard";

import type {
  Repository,
  Analysis,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface AnalysesTabProps {
  repository: Repository;
}

type AnalysisFilter =
  | "all"
  | "processing"
  | "completed"
  | "failed";

// ==========================================
// Analyses Tab Component
// ==========================================

export default function AnalysesTab({
  repository,
}: AnalysesTabProps) {
  const navigate = useNavigate();

  // ========================================
  // Form State
  // ========================================

  const [prUrl, setPrUrl] = useState("");

  const [fieldError, setFieldError] =
    useState("");

  const [submitError, setSubmitError] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  // ========================================
  // Analysis History State
  // ========================================

  const [analyses, setAnalyses] =
    useState<Analysis[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [historyError, setHistoryError] =
    useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<AnalysisFilter>("all");

  // ========================================
  // Load Analysis History
  // ========================================

  const loadAnalyses = useCallback(async () => {
    setIsLoading(true);
    setHistoryError("");

    try {
      const data =
        await apiClient.getAnalyses(
          repository.id
        );

      const sortedAnalyses = [...data].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      setAnalyses(sortedAnalyses);

    } catch (error: unknown) {

      setHistoryError(
        normalizeApiError(error).toUserMessage()
      );

    } finally {

      setIsLoading(false);

    }
  }, [repository.id]);

  useEffect(() => {
    void loadAnalyses();
  }, [loadAnalyses]);

  // ========================================
  // Submit Pull Request
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setFieldError("");
    setSubmitError("");

    const normalizedUrl = prUrl.trim();

    const validation =
      validatePullRequestUrl(
        normalizedUrl,
        repository.url
      );

    if (!validation.isValid) {
      setFieldError(
        validation.error ||
          "Invalid pull request URL."
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const analysis =
        await apiClient.submitAnalysis(
          repository.id,
          normalizedUrl
        );

      // Add the analysis to history.
      // Avoid duplicates when cached
      // analysis records are returned.

      setAnalyses((previous) =>
        [
          analysis,
          ...previous.filter(
            (item) => item.id !== analysis.id
          ),
        ].sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        )
      );

      setPrUrl("");

      navigate(`/analyses/${analysis.id}`);

    } catch (error: unknown) {

      const apiError =
        normalizeApiError(error);

      const fieldErrors =
        apiError.getFieldErrors();

      if (fieldErrors.pr_url?.length) {

        setFieldError(
          fieldErrors.pr_url[0]
        );

      } else {

        setSubmitError(
          apiError.toUserMessage()
        );

      }

    } finally {

      setIsSubmitting(false);

    }
  }

  // ========================================
  // Open Existing Analysis
  // ========================================

  function handleOpenAnalysis(
    analysisId: number
  ) {
    navigate(`/analyses/${analysisId}`);
  }

  // ========================================
  // Analysis Statistics
  // ========================================

  const completedCount = analyses.filter(
    (analysis) => analysis.status === "done"
  ).length;

  const processingCount = analyses.filter(
    (analysis) =>
      analysis.status !== "done" &&
      analysis.status !== "failed"
  ).length;

  const failedCount = analyses.filter(
    (analysis) => analysis.status === "failed"
  ).length;

  // ========================================
  // Filter and Search Analysis History
  // ========================================

  const filteredAnalyses = analyses.filter(
    (analysis) => {

      const query =
        search.trim().toLowerCase();

      const searchableText = `
        ${analysis.pr_title}
        ${analysis.pr_number}
        #${analysis.pr_number}
        ${analysis.submitted_by.name}
      `.toLowerCase();

      const matchesSearch =
        searchableText.includes(query);

      let matchesFilter = true;

      switch (filter) {
        case "completed":
          matchesFilter =
            analysis.status === "done";
          break;

        case "processing":
          matchesFilter =
            analysis.status !== "done" &&
            analysis.status !== "failed";
          break;

        case "failed":
          matchesFilter =
            analysis.status === "failed";
          break;
      }

      return matchesSearch && matchesFilter;
    }
  );

  // ========================================
  // Repository PR URL Placeholder
  // ========================================

  const exampleUrl =
    `${repository.url
      .replace(/\/+$/, "")
      .replace(/\.git$/i, "")}/pull/12`;

  // ========================================
  // Analyses Tab Interface
  // ========================================

  return (
    <div className="space-y-7">

      {/* ==================================
          Pull Request Submission
      ================================== */}

      <section className="glass-panel p-6 sm:p-8">

        <div className="flex items-start gap-4">

          <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">

            <GitPullRequest size={28} />

          </div>

          <div>

            <h2 className="text-xl font-extrabold text-aurora-text">

              Analyze a pull request

            </h2>

            <p className="mt-2 text-sm leading-relaxed text-aurora-muted">

              Submit a GitHub pull request for
              intelligent code review and
              automated changelog generation.

            </p>

          </div>

        </div>

        {/* Submission Form */}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7 space-y-4"
        >

          <div>

            <label
              htmlFor="pr-url"
              className="mb-2 block text-sm font-bold text-aurora-text"
            >

              GitHub pull request URL

            </label>

            <div className="relative">

              <Link2
                size={20}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-primary"
              />

              <input
                id="pr-url"
                type="url"
                value={prUrl}
                disabled={isSubmitting}
                placeholder={exampleUrl}
                aria-invalid={!!fieldError}
                aria-describedby={
                  fieldError
                    ? "pr-url-error"
                    : "pr-url-help"
                }
                onChange={(event) => {
                  setPrUrl(event.target.value);
                  setFieldError("");
                  setSubmitError("");
                }}
                className={`
                  w-full
                  rounded-xl
                  border
                  bg-white/60
                  py-4
                  pl-12
                  pr-4
                  text-sm
                  text-aurora-text
                  outline-none
                  transition-all
                  placeholder:text-slate-400
                  focus:bg-white/90
                  focus:ring-2
                  disabled:opacity-60
                  ${
                    fieldError
                      ? "border-red-400 focus:ring-red-100"
                      : "border-white focus:border-aurora-primary/40 focus:ring-aurora-primary/10"
                  }
                `}
              />

            </div>

            {fieldError ? (

              <p
                id="pr-url-error"
                role="alert"
                className="mt-2 flex items-center gap-2 text-xs font-medium text-red-600"
              >

                <AlertCircle size={15} />

                {fieldError}

              </p>

            ) : (

              <p
                id="pr-url-help"
                className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-aurora-muted"
              >

                <ShieldCheck
                  size={16}
                  className="shrink-0 text-aurora-primary"
                />

                The pull request must belong
                to this repository.

              </p>

            )}

          </div>

          {/* Submission Error */}

          {submitError && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >

              <AlertCircle
                size={19}
                className="shrink-0"
              />

              {submitError}

            </div>

          )}

          {/* Submit Button */}

          <button
            type="submit"
            disabled={
              isSubmitting ||
              !prUrl.trim()
            }
            className="glass-button flex w-full items-center justify-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >

            {isSubmitting ? (

              <>

                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />

                Submitting analysis...

              </>

            ) : (

              <>

                <ScanSearch size={19} />

                Start analysis

              </>

            )}

          </button>

        </form>

        {/* Analysis Capabilities */}

        <div className="mt-7 grid gap-3 border-t border-aurora-glacier/40 pt-6 sm:grid-cols-3">

          <div className="flex items-center gap-3 rounded-xl bg-white/30 p-3">

            <ShieldCheck
              size={23}
              className="shrink-0 text-aurora-primary"
            />

            <div>

              <p className="text-xs font-bold text-aurora-text">

                Rule-based checks

              </p>

              <p className="mt-1 text-[11px] text-aurora-muted">

                Detect common code issues

              </p>

            </div>

          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/30 p-3">

            <Brain
              size={23}
              className="shrink-0 text-aurora-primary"
            />

            <div>

              <p className="text-xs font-bold text-aurora-text">

                AI code review

              </p>

              <p className="mt-1 text-[11px] text-aurora-muted">

                Intelligent code insights

              </p>

            </div>

          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/30 p-3">

            <FileText
              size={23}
              className="shrink-0 text-aurora-primary"
            />

            <div>

              <p className="text-xs font-bold text-aurora-text">

                Smart changelog

              </p>

              <p className="mt-1 text-[11px] text-aurora-muted">

                Structured change summaries

              </p>

            </div>

          </div>

        </div>

      </section>

      {/* ==================================
          Analysis History
      ================================== */}

      <section>

        {/* History Header */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-white/50 p-3 text-aurora-primary">

              <History size={24} />

            </div>

            <div>

              <h2 className="text-xl font-extrabold text-aurora-text">

                Analysis history

              </h2>

              <p className="mt-1 text-xs text-aurora-muted">

                Review previously submitted
                pull requests.

              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={() => void loadAnalyses()}
            disabled={
              isLoading ||
              isSubmitting
            }
            className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-3 text-xs font-semibold text-aurora-muted transition-all hover:bg-white hover:text-aurora-primary disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={
                isLoading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh

          </button>

        </div>

        {/* Analysis Statistics */}

        {!isLoading && !historyError && (

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

            <div className="glass-panel p-4">

              <div className="flex items-center gap-2 text-aurora-muted">

                <History size={17} />

                <span className="text-xs font-semibold">

                  Total analyses

                </span>

              </div>

              <p className="mt-3 text-3xl font-extrabold text-aurora-text">

                {analyses.length}

              </p>

            </div>

            <div className="glass-panel p-4">

              <div className="flex items-center gap-2 text-emerald-600">

                <CheckCircle2 size={17} />

                <span className="text-xs font-semibold">

                  Completed

                </span>

              </div>

              <p className="mt-3 text-3xl font-extrabold text-emerald-600">

                {completedCount}

              </p>

            </div>

            <div className="glass-panel p-4">

              <div className="flex items-center gap-2 text-aurora-primary">

                <Activity size={17} />

                <span className="text-xs font-semibold">

                  In progress

                </span>

              </div>

              <p className="mt-3 text-3xl font-extrabold text-aurora-primary">

                {processingCount}

              </p>

            </div>

            <div className="glass-panel p-4">

              <div className="flex items-center gap-2 text-red-500">

                <AlertCircle size={17} />

                <span className="text-xs font-semibold">

                  Failed

                </span>

              </div>

              <p className="mt-3 text-3xl font-extrabold text-red-500">

                {failedCount}

              </p>

            </div>

          </div>

        )}

        {/* Search and Filters */}

        {!isLoading &&
          !historyError &&
          analyses.length > 0 && (

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">

            <div className="relative flex-1">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
              />

              <input
                type="search"
                value={search}
                aria-label="Search analyses"
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search PR number, title or author..."
                className="w-full rounded-xl border border-white bg-white/50 py-3 pl-11 pr-4 text-sm text-aurora-text outline-none transition-all placeholder:text-slate-400 focus:border-aurora-primary/40 focus:bg-white/80"
              />

            </div>

            <select
              value={filter}
              aria-label="Filter analysis status"
              onChange={(event) =>
                setFilter(
                  event.target.value as AnalysisFilter
                )
              }
              className="rounded-xl border border-white bg-white/60 px-4 py-3 text-sm font-medium text-aurora-text outline-none focus:border-aurora-primary/40"
            >

              <option value="all">

                All statuses

              </option>

              <option value="processing">

                In progress

              </option>

              <option value="completed">

                Completed

              </option>

              <option value="failed">

                Failed

              </option>

            </select>

          </div>

        )}

        {/* ==================================
            Loading State
        ================================== */}

        {isLoading ? (

          <div
            role="status"
            className="glass-panel mt-5 flex flex-col items-center py-16"
          >

            <LoaderCircle
              size={34}
              className="animate-spin text-aurora-primary"
            />

            <p className="mt-4 text-sm text-aurora-muted">

              Loading analysis history...

            </p>

          </div>

        ) : historyError ? (

          /* Error State */

          <div
            role="alert"
            className="glass-panel mt-5 flex flex-col items-center px-6 py-14 text-center"
          >

            <AlertCircle
              size={38}
              className="text-red-500"
            />

            <h3 className="mt-4 font-bold text-aurora-text">

              Unable to load analysis history

            </h3>

            <p className="mt-2 text-sm text-aurora-muted">

              {historyError}

            </p>

            <button
              type="button"
              onClick={() => void loadAnalyses()}
              className="glass-button mt-5 text-sm"
            >

              Try again

            </button>

          </div>

        ) : analyses.length === 0 ? (

          /* Empty History State */

          <div className="glass-panel mt-5 flex flex-col items-center px-6 py-16 text-center">

            <div className="rounded-3xl bg-aurora-primary/10 p-6 text-aurora-primary">

              <GitPullRequest size={42} />

            </div>

            <h3 className="mt-5 text-lg font-extrabold text-aurora-text">

              No analyses yet

            </h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-aurora-muted">

              Submit your first pull request
              using the form above to begin
              reviewing code with DiffPulse.

            </p>

          </div>

        ) : filteredAnalyses.length === 0 ? (

          /* No Search Results */

          <div className="glass-panel mt-5 flex flex-col items-center px-6 py-14 text-center">

            <Inbox
              size={40}
              className="text-aurora-primary"
            />

            <h3 className="mt-4 font-bold text-aurora-text">

              No matching analyses

            </h3>

            <p className="mt-2 text-sm text-aurora-muted">

              Try a different search or status filter.

            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="mt-5 text-sm font-bold text-aurora-primary hover:underline"
            >

              Clear filters

            </button>

          </div>

        ) : (

          /* Analysis History Cards */

          <>

            <p className="mt-5 text-xs font-medium text-aurora-muted">

              Showing {filteredAnalyses.length} of{" "}
              {analyses.length} analyses

            </p>

            <div className="mt-3 grid gap-4 xl:grid-cols-2">

              {filteredAnalyses.map((analysis) => (

                <AnalysisCard
                  key={analysis.id}
                  analysis={analysis}
                  repositoryUrl={repository.url}
                  onOpen={handleOpenAnalysis}
                />

              ))}

            </div>

          </>

        )}

      </section>

    </div>
  );
}
