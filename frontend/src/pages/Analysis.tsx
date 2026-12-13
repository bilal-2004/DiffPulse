
import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  Activity,
  ArrowLeft,
  ChevronRight,
  GitPullRequest,
  CalendarDays,
  UserRound,
  Hash,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";

import {
  useAnalysisStatus,
} from "../hooks/useAnalysisStatus";

import AnalysisProgress from "../components/AnalysisProgress";

import AnalysisStatusBadge from "../components/AnalysisStatusBadge";

import AnalysisResults from "../components/AnalysisResults";
import AIReviewBanner from "../components/AIReviewBanner";

import NotFound from "./NotFound";

// ==========================================
// Analysis Details Page
// ==========================================

export default function Analysis() {

  const navigate = useNavigate();

  const { id } = useParams<{
    id: string;
  }>();

  // ========================================
  // Retrieve Analysis ID
  // ========================================

  const analysisId = Number(id);

  // ========================================
  // Live Analysis Status Hook
  // ========================================

  const {
    analysis,
    isLoading,
    isPolling,
    error,
    errorCode,
    connectionWarning,
    refresh,
  } = useAnalysisStatus(analysisId);

  // ========================================
  // Navigation
  // ========================================

  function handleBack(): void {

    if (analysis) {

      navigate(
        `/repos/${analysis.repository_id}`
      );

    } else {

      navigate("/");

    }
  }

  // ========================================
  // Date Formatting
  // ========================================

  function formatDate(value: string): string {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Unknown date";
    }

    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (!isLoading && errorCode === "NOT_FOUND") {
    return <NotFound />;
  }

  // ========================================
  // Analysis Details Interface
  // ========================================

  return (

    <div className="aurora-background min-h-screen">

      {/* ==================================
          Navigation Header
      ================================== */}

      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/40 backdrop-blur-xl">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">

          {/* DiffPulse Branding */}

          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Go to DiffPulse workspace"
            className="flex items-center gap-3 text-left"
          >

            <div className="rounded-xl bg-aurora-primary p-2.5 text-white shadow-glass">

              <Activity size={25} />

            </div>

            <div>

              <h1 className="text-xl font-extrabold tracking-tight text-aurora-text">

                DiffPulse

              </h1>

              <p className="text-[10px] font-semibold text-aurora-muted">

                Intelligent Code Review

              </p>

            </div>

          </button>

          {/* Back Button */}

          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-3 text-xs font-bold text-aurora-muted transition-all hover:bg-white hover:text-aurora-primary"
          >

            <ArrowLeft size={17} />

            {analysis
              ? "Back to repository"
              : "Back to workspace"}

          </button>

        </div>

      </header>

      {/* ==================================
          Main Page Content
      ================================== */}

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-8 sm:py-10">

        {/* Breadcrumb Navigation */}

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-aurora-muted"
        >

          <button
            type="button"
            onClick={() => navigate("/")}
            className="transition-colors hover:text-aurora-primary"
          >

            Workspace

          </button>

          <ChevronRight size={14} />

          {analysis && (

            <>

              <button
                type="button"
                onClick={handleBack}
                className="transition-colors hover:text-aurora-primary"
              >

                Repository

              </button>

              <ChevronRight size={14} />

            </>

          )}

          <span
            aria-current="page"
            className="font-bold text-aurora-primary"
          >

            {Number.isSafeInteger(analysisId) &&
              analysisId > 0
              ? `Analysis #${analysisId}`
              : "Analysis details"}

          </span>

        </nav>

        {/* ==================================
            Loading State
        ================================== */}

        {isLoading ? (

          <section
            role="status"
            className="glass-panel flex min-h-[350px] flex-col items-center justify-center px-6 text-center"
          >

            <div className="rounded-3xl bg-aurora-primary/10 p-6">

              <LoaderCircle
                size={42}
                className="motion-safe:animate-spin text-aurora-primary"
              />

            </div>

            <h2 className="mt-6 text-xl font-extrabold text-aurora-text">

              Loading analysis

            </h2>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-aurora-muted">

              Retrieving the latest information
              about your pull request analysis.

            </p>

          </section>

        ) : error && !analysis ? (

          /* ==================================
              Error State
          ================================== */

          <section
            role="alert"
            className="glass-panel flex min-h-[350px] flex-col items-center justify-center px-6 py-12 text-center"
          >

            <div className="rounded-3xl bg-red-100 p-6 text-red-600">

              <AlertCircle size={42} />

            </div>

            <h2 className="mt-6 text-xl font-extrabold text-aurora-text">

              Unable to load analysis

            </h2>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-aurora-muted">

              {error}

            </p>

            {connectionWarning && (

              <div className="mt-5 flex max-w-md items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-xs text-amber-700">

                <WifiOff
                  size={20}
                  className="shrink-0"
                />

                {connectionWarning}

              </div>

            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">

              <button
                type="button"
                onClick={refresh}
                className="glass-button flex items-center gap-2 text-sm"
              >

                <RefreshCw size={17} />

                Try again

              </button>

              <button
                type="button"
                onClick={handleBack}
                className="rounded-xl border border-white bg-white/60 px-5 py-3 text-sm font-bold text-aurora-muted transition-all hover:bg-white"
              >

                Back to workspace

              </button>

            </div>

          </section>

        ) : analysis ? (

          <div className="animate-fade-in space-y-6">

            {/* ==================================
                Analysis Information Header
            ================================== */}

            <section className="glass-panel p-6 sm:p-8">

              <div className="flex flex-wrap items-start justify-between gap-4">

                <div className="flex min-w-0 items-start gap-4">

                  <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">

                    <GitPullRequest size={30} />

                  </div>

                  <div className="min-w-0">

                    <p className="text-xs font-extrabold uppercase tracking-wider text-aurora-primary">

                      Pull request #{analysis.pr_number}

                    </p>

                    <h2 className="mt-2 break-words text-2xl font-extrabold leading-tight text-aurora-text sm:text-3xl">

                      {analysis.pr_title ||
                        `Pull request #${analysis.pr_number}`}

                    </h2>

                    <div className="mt-3 flex items-center gap-2 text-xs text-aurora-muted">

                      <UserRound size={15} />

                      Submitted by{" "}

                      <span className="font-bold text-aurora-text">

                        {analysis.submitted_by.name}

                      </span>

                    </div>

                  </div>

                </div>

                <AnalysisStatusBadge
                  status={analysis.status}
                  size="lg"
                />

              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-aurora-glacier/40 pt-5">

                <div className="flex items-center gap-2 text-xs text-aurora-muted">

                  <CalendarDays
                    size={17}
                    className="text-aurora-primary"
                  />

                  {formatDate(analysis.created_at)}

                </div>

                <div className="flex items-center gap-2 text-xs text-aurora-muted">

                  <Hash
                    size={17}
                    className="text-aurora-primary"
                  />

                  Analysis ID: {analysis.id}

                </div>

              </div>

            </section>

            {/* ==================================
                Live Analysis Progress
            ================================== */}

            <AnalysisProgress
              analysis={analysis}
              isPolling={isPolling}
              connectionWarning={connectionWarning}
              onRefresh={refresh}
            />

            {/* ==================================
                Completed Analysis Results
            ================================== */}

            {analysis.status === "done" && (
              <>
                <AIReviewBanner
                  key={analysis.id}
                  analysis={analysis}
                  onRefresh={refresh}
                />
                <AnalysisResults
                  key={`${analysis.id}-${analysis.ai_status === "completed" ? "ai-completed" : "rule-results"}`}
                  analysis={analysis}
                />
              </>
            )}

          </div>

        ) : (

          /* Fallback State */

          <section className="glass-panel px-6 py-14 text-center">

            <AlertCircle
              size={35}
              className="mx-auto text-aurora-primary"
            />

            <h2 className="mt-4 font-extrabold text-aurora-text">

              Analysis unavailable

            </h2>

            <p className="mt-2 text-sm text-aurora-muted">

              No analysis information is available.

            </p>

            <button
              type="button"
              onClick={refresh}
              className="glass-button mt-5 text-sm"
            >

              Refresh

            </button>

          </section>

        )}

        {/* ==================================
            Page Footer
        ================================== */}

        <footer className="mt-10 flex flex-wrap items-center justify-center gap-2 pb-5 text-xs font-medium text-aurora-muted">

          <ShieldCheck
            size={17}
            className="text-aurora-primary"
          />

          DiffPulse — AI assists. Humans decide.

        </footer>

      </main>

    </div>

  );
}
