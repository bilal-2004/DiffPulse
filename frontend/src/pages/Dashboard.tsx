
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  Activity,
  LogOut,
  LayoutDashboard,
  FolderGit2,
  ShieldCheck,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  LoaderCircle,
  GitBranch,
  Sparkles,
  Code2,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import AddRepositoryDialog from "../components/AddRepositoryDialog";
import RepositoryCard from "../components/RepositoryCard";
import Toast from "../components/Toast";

import type {
  Repository,
  Role,
} from "../types/models";

type RoleFilter = "all" | Role;

export default function Dashboard() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const [repositories, setRepositories] =
    useState<Repository[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [roleFilter, setRoleFilter] =
    useState<RoleFilter>("all");

  const [showAddDialog, setShowAddDialog] =
    useState(false);

  const [notification, setNotification] =
    useState("");

  // ==========================================
  // Load Repositories
  // ==========================================

  const loadRepositories = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data =
        await apiClient.getRepositories();

      setRepositories(data);
    } catch (err: unknown) {
      setError(
        normalizeApiError(err).toUserMessage()
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRepositories();
  }, [loadRepositories]);

  const closeNotification = useCallback(() => {
    setNotification("");
  }, []);

  // ==========================================
  // Dashboard Statistics
  // ==========================================

  const totalRepositories =
    repositories.length;

  const maintainerRepositories =
    repositories.filter(
      (repository) =>
        repository.my_role === "maintainer"
    ).length;

  const developerRepositories =
    repositories.filter(
      (repository) =>
        repository.my_role === "developer"
    ).length;

  const pendingFindings = repositories.reduce(
    (total, repository) =>
      total + repository.pending_findings,
    0
  );

  const statistics = [
    {
      title: "Repositories",
      value: totalRepositories,
      icon: FolderGit2,
      description: "Connected to your workspace",
      color: "bg-violet-100 text-violet-700",
    },
    {
      title: "Maintainer access",
      value: maintainerRepositories,
      icon: ShieldCheck,
      description: "Repositories you manage",
      color: "bg-indigo-100 text-indigo-700",
    },
    {
      title: "Developer access",
      value: developerRepositories,
      icon: Code2,
      description: "Repositories you contribute to",
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Pending findings",
      value: pendingFindings,
      icon: AlertCircle,
      description: "Issues awaiting review",
      color: "bg-amber-100 text-amber-700",
    },
  ];

  // ==========================================
  // Search and Role Filtering
  // ==========================================

  const filteredRepositories =
    repositories.filter((repository) => {
      const searchText =
        search.trim().toLowerCase();

      const matchesSearch =
        `${repository.owner}/${repository.name}`
          .toLowerCase()
          .includes(searchText);

      const matchesRole =
        roleFilter === "all" ||
        repository.my_role === roleFilter;

      return matchesSearch && matchesRole;
    });

  // ==========================================
  // Repository Handlers
  // ==========================================

  function handleRepositoryAdded(
    repository: Repository
  ) {
    setRepositories((previous) => [
      repository,
      ...previous,
    ]);

    setShowAddDialog(false);
    setSearch("");
    setRoleFilter("all");

    setNotification(
      `${repository.name} connected successfully.`
    );
  }

  function handleOpenRepository(
    repositoryId: number
  ) {
    navigate(`/repos/${repositoryId}`);
  }

  // ==========================================
  // Logout Handler
  // ==========================================

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
    } catch {
      // Local session is cleared by AuthProvider.
    } finally {
      setIsLoggingOut(false);
    }
  }

  const initials = user?.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <main className="aurora-background relative min-h-screen overflow-hidden px-4 py-5 sm:px-8">

      {/* Decorative Background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-aurora-lavender/30 blur-[100px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-80 h-96 w-96 rounded-full bg-blue-300/30 blur-[100px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl">

        {/* Navigation Bar */}

        <header className="glass-panel flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">

          <div className="flex items-center gap-3">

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

          </div>

          <div className="hidden items-center gap-2 rounded-xl bg-aurora-primary/10 px-4 py-3 text-sm font-bold text-aurora-primary lg:flex">
            <LayoutDashboard size={17} />
            Workspace
          </div>

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-aurora-primary to-aurora-lavender text-sm font-extrabold text-white">
              {initials}
            </div>

            <div className="hidden text-right sm:block">

              <p className="text-sm font-bold text-aurora-text">
                {user?.name}
              </p>

              <p className="text-xs text-aurora-muted">
                {user?.email}
              </p>

            </div>

            <button
              type="button"
              aria-label="Log out"
              title="Log out"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="rounded-xl border border-white bg-white/50 p-3 text-aurora-muted transition-all hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >

              {isLoggingOut ? (
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <LogOut size={19} />
              )}

            </button>

          </div>

        </header>

        {/* Welcome Banner */}

        <section className="relative mt-7 animate-slide-up overflow-hidden rounded-glass bg-gradient-to-br from-aurora-primary via-[#8172CB] to-[#A3B7E7] p-7 text-white shadow-floating sm:p-10">

          <div
            aria-hidden="true"
            className="absolute -right-20 -top-28 h-96 w-96 rounded-full border border-white/20"
          />

          <div
            aria-hidden="true"
            className="absolute -right-10 -top-20 h-80 w-80 rounded-full border border-white/20"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-6">

            <div>

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold">
                <Sparkles size={15} />
                YOUR CODE REVIEW WORKSPACE
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Welcome, {user?.name.split(" ")[0]}.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85">
                Review smarter, manage repositories,
                and turn code changes into meaningful
                insights — all from one workspace.
              </p>

            </div>

            <button
              type="button"
              onClick={() => setShowAddDialog(true)}
              className="flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-aurora-primary shadow-glass transition-all hover:-translate-y-0.5 hover:shadow-floating"
            >
              <Plus size={19} />
              Add repository
            </button>

          </div>

        </section>

        {/* Statistics */}

        <section
          aria-label="Workspace statistics"
          className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >

          {statistics.map((item) => (
            <div
              key={item.title}
              className="glass-panel p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-floating"
            >

              <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-semibold text-aurora-muted">
                  {item.title}
                </p>

                <div className={`rounded-xl p-3 ${item.color}`}>
                  <item.icon size={21} />
                </div>

              </div>

              <h2 className="mt-4 text-4xl font-extrabold tracking-tight text-aurora-text">
                {isLoading || error
                  ? "—"
                  : item.value}
              </h2>

              <p className="mt-2 text-xs text-aurora-muted">
                {item.description}
              </p>

            </div>
          ))}

        </section>

        {/* Repository Section */}

        <section className="mt-9">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <h2 className="text-2xl font-extrabold tracking-tight text-aurora-text">
                Your repositories
              </h2>

              <p className="mt-2 text-sm text-aurora-muted">
                Manage and analyze your connected
                GitHub repositories.
              </p>

            </div>

            <button
              type="button"
              onClick={() => void loadRepositories()}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-3 text-sm font-semibold text-aurora-muted transition-all hover:bg-white hover:text-aurora-primary disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={
                  isLoading ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

          </div>

          {/* Search and Filters */}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">

            <div className="relative w-full min-w-0 sm:flex-1">

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
              />

              <input
                type="search"
                aria-label="Search repositories"
                placeholder="Search repositories..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                className="w-full rounded-xl border border-white bg-white/50 py-3.5 pl-12 pr-4 text-sm text-aurora-text outline-none transition-all focus:border-aurora-primary focus:ring-4 focus:ring-aurora-primary/10"
              />

            </div>

            <div className="grid w-full grid-cols-3 gap-1 rounded-xl border border-white bg-white/40 p-1 sm:flex sm:w-auto sm:shrink-0">

              {[
                {
                  label: "All",
                  value: "all",
                },
                {
                  label: "Maintainer",
                  value: "maintainer",
                },
                {
                  label: "Developer",
                  value: "developer",
                },
              ].map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={
                    roleFilter === filter.value
                  }
                  onClick={() =>
                    setRoleFilter(
                      filter.value as RoleFilter
                    )
                  }
                  className={`rounded-lg px-2 py-2.5 text-xs font-bold transition-all sm:px-4 ${
                    roleFilter === filter.value
                      ? "bg-aurora-primary text-white shadow-sm"
                      : "text-aurora-muted hover:bg-white/60"
                  }`}
                >
                  {filter.label}
                </button>
              ))}

            </div>

          </div>

          {/* Loading State */}

          {isLoading ? (
            <div
              role="status"
              className="glass-panel mt-6 flex flex-col items-center py-20"
            >

              <LoaderCircle
                size={32}
                className="animate-spin text-aurora-primary"
              />

              <p className="mt-4 text-sm text-aurora-muted">
                Loading your repositories...
              </p>

            </div>

          ) : error ? (

            /* Error State */

            <div
              role="alert"
              className="glass-panel mt-6 flex flex-col items-center px-6 py-16 text-center"
            >

              <div className="rounded-2xl bg-red-100 p-4 text-red-600">
                <AlertCircle size={32} />
              </div>

              <h3 className="mt-4 text-lg font-bold text-aurora-text">
                Unable to load repositories
              </h3>

              <p className="mt-2 text-sm text-aurora-muted">
                {error}
              </p>

              <button
                type="button"
                onClick={() => void loadRepositories()}
                className="glass-button mt-5 text-sm"
              >
                Try again
              </button>

            </div>

          ) : repositories.length === 0 ? (

            /* Empty Workspace */

            <div className="glass-panel mt-6 flex flex-col items-center px-6 py-16 text-center">

              <div className="rounded-2xl bg-aurora-primary/10 p-5 text-aurora-primary">
                <GitBranch size={40} />
              </div>

              <h3 className="mt-5 text-xl font-extrabold text-aurora-text">
                Connect your first repository
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-aurora-muted">
                Add a public GitHub repository
                to begin analyzing pull requests
                and generating changelogs.
              </p>

              <button
                type="button"
                onClick={() => setShowAddDialog(true)}
                className="glass-button mt-6 flex items-center gap-2 text-sm"
              >
                <Plus size={18} />
                Add repository
              </button>

            </div>

          ) : filteredRepositories.length === 0 ? (

            /* No Search Results */

            <div className="glass-panel mt-6 flex flex-col items-center px-6 py-16 text-center">

              <Search
                size={36}
                className="text-aurora-muted"
              />

              <h3 className="mt-4 text-lg font-bold text-aurora-text">
                No matching repositories
              </h3>

              <p className="mt-2 text-sm text-aurora-muted">
                Try another search or change
                the selected role filter.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setRoleFilter("all");
                }}
                className="mt-5 text-sm font-bold text-aurora-primary hover:underline"
              >
                Clear filters
              </button>

            </div>

          ) : (

            /* Repository Grid */

            <>

              <p className="mt-5 text-xs font-medium text-aurora-muted">
                Showing {filteredRepositories.length} of{" "}
                {repositories.length} repositories
              </p>

              <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                {filteredRepositories.map(
                  (repository) => (
                    <RepositoryCard
                      key={repository.id}
                      repository={repository}
                      onOpen={handleOpenRepository}
                    />
                  )
                )}

              </div>

            </>

          )}

        </section>

        {/* Footer */}

        <footer className="py-9 text-center text-xs font-medium text-aurora-muted">
          DiffPulse — AI assists. Humans decide.
        </footer>

      </div>

      {/* Add Repository Dialog */}

      {showAddDialog && (
        <AddRepositoryDialog
          onClose={() => setShowAddDialog(false)}
          onSuccess={handleRepositoryAdded}
        />
      )}

      {/* Success Notification */}

      {notification && (
        <Toast
          message={notification}
          type="success"
          onClose={closeNotification}
        />
      )}

    </main>
  );
}
