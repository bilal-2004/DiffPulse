
import { useEffect, useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  Activity,
  ArrowLeft,
  FolderGit2,
  ShieldCheck,
  Code2,
  ExternalLink,
  GitPullRequest,
  Users,
  AlertCircle,
  LoaderCircle,
  Clock3,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import AnalysesTab from "../components/AnalysesTab";
import MembersTab from "../components/MembersTab";
import NotFound from "./NotFound";

import type {
  Repository as RepositoryModel,
} from "../types/models";

type RepositoryTab = "analyses" | "members";

export default function Repository() {
  const { id } = useParams<{ id: string }>();

  const repositoryId = Number(id);

  const [repository, setRepository] =
    useState<RepositoryModel | null>(null);

  const [activeTab, setActiveTab] =
    useState<RepositoryTab>("analyses");

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  // ==========================================
  // Load Repository Details
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadRepository() {
      setIsLoading(true);
      setError("");
      setNotFound(false);
      setRepository(null);

      try {
        if (
          !Number.isSafeInteger(repositoryId) ||
          repositoryId <= 0
        ) {
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        const data =
          await apiClient.getRepository(repositoryId);

        if (!cancelled) {
          setRepository(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const apiError = normalizeApiError(err);

          if (apiError.getCode() === "NOT_FOUND") {
            setNotFound(true);
          } else {
            setError(apiError.toUserMessage());
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadRepository();

    return () => {
      cancelled = true;
    };
  }, [repositoryId, refreshKey]);

  const isMaintainer =
    repository?.my_role === "maintainer";

  if (!isLoading && notFound) {
    return <NotFound />;
  }

  return (
    <main className="aurora-background min-h-screen px-4 py-5 sm:px-8">

      <div className="mx-auto max-w-7xl">

        {/* Navigation Header */}

        <header className="glass-panel flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">

          <Link
            to="/"
            className="flex items-center gap-3"
          >

            <div className="rounded-xl bg-aurora-primary p-3 text-white shadow-glass">
              <Activity size={24} />
            </div>

            <div>
              <span className="text-xl font-extrabold tracking-tight text-aurora-text">
                DiffPulse
              </span>

              <p className="hidden text-[10px] font-medium tracking-wide text-aurora-muted sm:block">
                INTELLIGENT CODE REVIEW
              </p>
            </div>

          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-3 text-sm font-semibold text-aurora-primary transition-all hover:bg-white"
          >
            <ArrowLeft size={17} />
            Back to workspace
          </Link>

        </header>

        {/* Breadcrumb Navigation */}

        <nav
          aria-label="Breadcrumb"
          className="my-6 flex flex-wrap items-center gap-2 text-sm"
        >

          <Link
            to="/"
            className="text-aurora-muted hover:text-aurora-primary"
          >
            Workspace
          </Link>

          <ChevronRight
            size={15}
            className="text-aurora-muted"
          />

          <span className="font-bold text-aurora-text">
            {repository?.name || "Repository"}
          </span>

        </nav>

        {/* Loading State */}

        {isLoading ? (

          <section
            role="status"
            className="glass-panel flex flex-col items-center py-24"
          >

            <LoaderCircle
              size={36}
              className="animate-spin text-aurora-primary"
            />

            <p className="mt-4 text-sm text-aurora-muted">
              Loading repository details...
            </p>

          </section>

        ) : error || !repository ? (

          /* Error State */

          <section
            role="alert"
            className="glass-panel flex flex-col items-center px-6 py-20 text-center"
          >

            <div className="rounded-2xl bg-red-100 p-5 text-red-600">
              <AlertCircle size={36} />
            </div>

            <h1 className="mt-5 text-xl font-extrabold text-aurora-text">
              Unable to open repository
            </h1>

            <p className="mt-3 text-sm text-aurora-muted">
              {error || "Repository not found."}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">

              <Link
                to="/"
                className="rounded-xl border border-white bg-white/50 px-5 py-3 text-sm font-bold text-aurora-text"
              >
                Back to workspace
              </Link>

              <button
                type="button"
                onClick={() =>
                  setRefreshKey((previous) => previous + 1)
                }
                className="glass-button flex items-center gap-2 text-sm"
              >
                <RefreshCw size={17} />
                Try again
              </button>

            </div>

          </section>

        ) : (

          <>

            {/* Repository Header */}

            <section className="glass-panel animate-slide-up overflow-hidden">

              <div className="p-6 sm:p-8">

                <div className="flex flex-wrap items-start justify-between gap-5">

                  <div className="flex min-w-0 items-center gap-4">

                    <div className="shrink-0 rounded-2xl bg-aurora-primary/10 p-5 text-aurora-primary">
                      <FolderGit2 size={36} />
                    </div>

                    <div className="min-w-0">

                      <p className="text-sm font-medium text-aurora-muted">
                        {repository.owner}
                      </p>

                      <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight text-aurora-text sm:text-4xl">
                        {repository.name}
                      </h1>

                      <a
                        href={repository.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-aurora-primary hover:underline"
                      >
                        View on GitHub
                        <ExternalLink size={14} />
                      </a>

                    </div>

                  </div>

                  {/* Repository Role */}

                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
                      isMaintainer
                        ? "bg-violet-100 text-violet-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >

                    {isMaintainer ? (
                      <ShieldCheck size={16} />
                    ) : (
                      <Code2 size={16} />
                    )}

                    {isMaintainer
                      ? "Maintainer"
                      : "Developer"}

                  </span>

                </div>

                {/* Repository Statistics */}

                <div className="mt-7 grid gap-4 sm:grid-cols-2">

                  <div className="flex items-center gap-4 rounded-2xl border border-white/80 bg-white/30 p-4">

                    <div className="rounded-xl bg-amber-100 p-3 text-amber-700">
                      <AlertCircle size={23} />
                    </div>

                    <div>

                      <p className="text-xs font-medium text-aurora-muted">
                        Pending findings
                      </p>

                      <p className="mt-1 text-2xl font-extrabold text-aurora-text">
                        {repository.pending_findings}
                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-white/80 bg-white/30 p-4">

                    <div className="rounded-xl bg-aurora-primary/10 p-3 text-aurora-primary">
                      <Clock3 size={23} />
                    </div>

                    <div>

                      <p className="text-xs font-medium text-aurora-muted">
                        Last analysis
                      </p>

                      <p className="mt-1 text-sm font-bold text-aurora-text">

                        {repository.last_analysis_at
                          ? new Date(
                              repository.last_analysis_at
                            ).toLocaleDateString()
                          : "Not analyzed yet"}

                      </p>

                    </div>

                  </div>

                </div>

              </div>

              {/* Tab Navigation */}

              <div
                aria-label="Repository sections"
                className="flex flex-wrap gap-2 border-t border-white/80 bg-white/20 px-5 py-3 sm:px-8"
              >

                <button
                  type="button"
                  aria-pressed={activeTab === "analyses"}
                  onClick={() => setActiveTab("analyses")}
                  className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all ${
                    activeTab === "analyses"
                      ? "bg-aurora-primary text-white shadow-glass"
                      : "text-aurora-muted hover:bg-white/60"
                  }`}
                >
                  <GitPullRequest size={19} />
                  Analyses
                </button>

                <button
                  type="button"
                  aria-pressed={activeTab === "members"}
                  onClick={() => setActiveTab("members")}
                  className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all ${
                    activeTab === "members"
                      ? "bg-aurora-primary text-white shadow-glass"
                      : "text-aurora-muted hover:bg-white/60"
                  }`}
                >
                  <Users size={19} />
                  Members
                </button>

              </div>

            </section>

            {/* Active Tab Content */}

            <section className="mt-6 animate-fade-in">

              {activeTab === "analyses" ? (

                <AnalysesTab repository={repository} />

              ) : (

                <MembersTab repository={repository} />

              )}

            </section>

          </>

        )}

        <footer className="py-9 text-center text-xs text-aurora-muted">
          DiffPulse — AI assists. Humans decide.
        </footer>

      </div>

    </main>
  );
}
