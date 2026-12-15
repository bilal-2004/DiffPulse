
import {
  FolderGit2,
  ShieldCheck,
  Code2,
  Clock3,
  ArrowUpRight,
  ExternalLink,
  AlertCircle,
} from "lucide-react";

import type { Repository } from "../types/models";

interface RepositoryCardProps {
  repository: Repository;
  onOpen: (repositoryId: number) => void;
}

export default function RepositoryCard({
  repository,
  onOpen,
}: RepositoryCardProps) {
  const isMaintainer =
    repository.my_role === "maintainer";

  const lastAnalysis = repository.last_analysis_at
    ? new Date(
        repository.last_analysis_at
      ).toLocaleDateString()
    : "Not analyzed yet";

  return (
    <article className="glass-panel group flex flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white/60 hover:shadow-floating">

      {/* Card Header */}

      <div className="flex items-start justify-between gap-3">

        <div className="rounded-2xl border border-white/80 bg-white/60 p-3.5 text-aurora-primary shadow-sm">
          <FolderGit2 size={26} />
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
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

      {/* Repository Name */}

      <div className="mt-5 min-w-0">

        <p className="truncate text-xs font-medium text-aurora-muted">
          {repository.owner}
        </p>

        <h3 className="mt-1 break-words text-xl font-extrabold tracking-tight text-aurora-text">
          {repository.name}
        </h3>

        <a
          href={repository.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-aurora-primary hover:underline"
        >
          View on GitHub
          <ExternalLink size={12} />
        </a>

      </div>

      {/* Repository Information */}

      <div className="my-5 space-y-3 rounded-xl border border-white/70 bg-white/30 p-4">

        <div className="flex items-center justify-between gap-2">

          <span className="flex items-center gap-2 text-xs text-aurora-muted">
            <AlertCircle size={15} />
            Pending findings
          </span>

          <span
            className={`text-sm font-extrabold ${
              repository.pending_findings > 0
                ? "text-amber-600"
                : "text-aurora-text"
            }`}
          >
            {repository.pending_findings}
          </span>

        </div>

        <div className="flex items-center justify-between gap-2">

          <span className="flex items-center gap-2 text-xs text-aurora-muted">
            <Clock3 size={15} />
            Last analysis
          </span>

          <span className="text-right text-xs font-semibold text-aurora-text">
            {lastAnalysis}
          </span>

        </div>

      </div>

      {/* Open Repository */}

      <button
        type="button"
        onClick={() => onOpen(repository.id)}
        className="mt-auto flex w-full items-center justify-between rounded-xl border border-white/80 bg-white/50 px-4 py-3 text-sm font-bold text-aurora-primary transition-all hover:bg-aurora-primary hover:text-white"
      >
        Open repository

        <ArrowUpRight
          size={18}
          className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />

      </button>

    </article>
  );
}
