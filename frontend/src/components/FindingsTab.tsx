
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ScanSearch,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  FolderOpen,
  ShieldAlert,
  Filter,
  Inbox,
  X,
  Info,
} from "lucide-react";

import { apiClient } from "../api/ApiClient";

import {
  normalizeApiError,
} from "../api/ApiError";

import type {
  Finding,
  Severity,
  FindingStatus,
} from "../types/models";

import FindingCard from "./FindingCard";
import DismissDialog from "./DismissDialog";
import Toast from "./Toast";

// ==========================================
// Component Props
// ==========================================

interface FindingsTabProps {
  analysisId: number;
  onFindingUpdated?: (finding: Finding) => void;
}

type SeverityFilter = "all" | Severity;

type StatusFilter = "all" | FindingStatus;

// ==========================================
// Severity Sorting Configuration
// ==========================================

const SEVERITY_ORDER: Record<Severity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

// ==========================================
// Findings Tab Component
// ==========================================

export default function FindingsTab({
  analysisId,
  onFindingUpdated,
}: FindingsTabProps) {

  // ========================================
  // Data State
  // ========================================

  const [findings, setFindings] =
    useState<Finding[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const [notification, setNotification] =
    useState<string | null>(null);

  // ========================================
  // Filter State
  // ========================================

  const [search, setSearch] =
    useState("");

  const [severityFilter, setSeverityFilter] =
    useState<SeverityFilter>("all");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  // ========================================
  // Review State
  // ========================================

  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  const [findingToDismiss, setFindingToDismiss] =
    useState<Finding | null>(null);

  const updatingRef =
    useRef(false);

  const requestVersion =
    useRef(0);

  // ========================================
  // Load Findings
  // ========================================

  const loadFindings = useCallback(async () => {

    const version = ++requestVersion.current;

    setIsLoading(true);
    setError(null);
    setActionError(null);

    try {

      const data =
        await apiClient.getFindings(
          analysisId
        );

      if (version !== requestVersion.current) {
        return;
      }

      setFindings(data);

    } catch (err: unknown) {

      if (version !== requestVersion.current) {
        return;
      }

      const apiError =
        normalizeApiError(err);

      setError(
        apiError.toUserMessage()
      );

    } finally {

      if (version === requestVersion.current) {
        setIsLoading(false);
      }

    }

  }, [analysisId]);

  // ========================================
  // Initial Data Fetch
  // ========================================

  useEffect(() => {

    setFindings([]);
    setNotification(null);

    void loadFindings();

    return () => {
      requestVersion.current += 1;
    };

  }, [loadFindings]);

  const closeNotification = useCallback(() => {
    setNotification(null);
  }, []);

  // ========================================
  // Review Statistics
  // ========================================

  const statistics = useMemo(() => {

    return {

      total: findings.length,

      pending: findings.filter(
        (finding) =>
          finding.status === "pending"
      ).length,

      accepted: findings.filter(
        (finding) =>
          finding.status === "accepted"
      ).length,

      dismissed: findings.filter(
        (finding) =>
          finding.status === "dismissed"
      ).length,

      highPending: findings.filter(
        (finding) =>
          finding.severity === "high" &&
          finding.status === "pending"
      ).length,

    };

  }, [findings]);

  // ========================================
  // Search and Filter Findings
  // ========================================

  const filteredFindings = useMemo(() => {

    const query =
      search.trim().toLowerCase();

    return findings.filter((finding) => {

      const matchesSearch =
        !query ||
        finding.file_path
          .toLowerCase()
          .includes(query) ||
        finding.message
          .toLowerCase()
          .includes(query) ||
        finding.source
          .replace(/_/g, " ")
          .toLowerCase()
          .includes(query) ||
        String(finding.id).includes(query);

      const matchesSeverity =
        severityFilter === "all" ||
        finding.severity === severityFilter;

      const matchesStatus =
        statusFilter === "all" ||
        finding.status === statusFilter;

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus
      );

    });

  }, [
    findings,
    search,
    severityFilter,
    statusFilter,
  ]);

  // ========================================
  // Group Findings by File
  // ========================================

  const groupedFindings = useMemo(() => {

    const groups =
      new Map<string, Finding[]>();

    for (const finding of filteredFindings) {

      const existing =
        groups.get(finding.file_path) ?? [];

      existing.push(finding);

      groups.set(
        finding.file_path,
        existing
      );

    }

    return Array.from(groups.entries())

      .map(([filePath, fileFindings]) => ({

        filePath,

        findings: [...fileFindings].sort(
          (a, b) =>

            SEVERITY_ORDER[a.severity] -
            SEVERITY_ORDER[b.severity] ||

            (a.line ?? 0) -
            (b.line ?? 0) ||

            a.id - b.id

        ),

      }))

      .sort((a, b) =>

        SEVERITY_ORDER[a.findings[0].severity] -
        SEVERITY_ORDER[b.findings[0].severity] ||

        a.filePath.localeCompare(b.filePath)

      );

  }, [filteredFindings]);

  // ========================================
  // Reset Filters
  // ========================================

  function resetFilters(): void {

    setSearch("");
    setSeverityFilter("all");
    setStatusFilter("all");

  }

  const hasActiveFilters =
    search.trim() !== "" ||
    severityFilter !== "all" ||
    statusFilter !== "all";

  const isReviewBusy =
    updatingId !== null ||
    findingToDismiss !== null;

  // ========================================
  // Synchronize Updated Finding
  // ========================================

  function applyUpdatedFinding(
    updatedFinding: Finding
  ): void {

    setFindings((previous) =>

      previous.map((finding) =>

        finding.id === updatedFinding.id
          ? updatedFinding
          : finding

      )

    );

    onFindingUpdated?.(updatedFinding);

  }

  // ========================================
  // Accept Finding
  // ========================================

  async function handleAccept(
    finding: Finding
  ): Promise<void> {

    if (
      updatingRef.current ||
      findingToDismiss !== null ||
      finding.status !== "pending" ||
      !finding.can_triage
    ) {
      return;
    }

    updatingRef.current = true;

    setUpdatingId(finding.id);
    setActionError(null);
    setNotification(null);

    try {

      const updatedFinding =
        await apiClient.updateFinding(
          finding.id,
          "accepted"
        );

      applyUpdatedFinding(updatedFinding);

      setNotification(
        `Finding #${finding.id} accepted successfully.`
      );

    } catch (err: unknown) {

      const apiError =
        normalizeApiError(err);

      const fields =
        apiError.getFieldErrors();

      setActionError(
        fields.decision?.[0] ??
        fields.status?.[0] ??
        apiError.toUserMessage()
      );

    } finally {

      updatingRef.current = false;
      setUpdatingId(null);

    }

  }

  // ========================================
  // Open Dismissal Dialog
  // ========================================

  function handleDismiss(
    finding: Finding
  ): void {

    if (
      updatingRef.current ||
      findingToDismiss !== null ||
      finding.status !== "pending" ||
      !finding.can_triage
    ) {
      return;
    }

    setActionError(null);
    setNotification(null);
    setFindingToDismiss(finding);

  }

  // ========================================
  // Handle Successful Dismissal
  // ========================================

  function handleDismissSuccess(
    updatedFinding: Finding
  ): void {

    applyUpdatedFinding(updatedFinding);

    setFindingToDismiss(null);

    setNotification(
      `Finding #${updatedFinding.id} dismissed successfully.`
    );

  }

  // ========================================
  // Statistics Card Configuration
  // ========================================

  const statCards = [

    {
      label: "Total findings",
      value: statistics.total,
      icon: ScanSearch,
      color: "text-aurora-primary",
      background: "bg-aurora-primary/10",
    },

    {
      label: "Pending review",
      value: statistics.pending,
      icon: Clock,
      color: "text-amber-600",
      background: "bg-amber-100",
    },

    {
      label: "Accepted",
      value: statistics.accepted,
      icon: CheckCircle2,
      color: "text-emerald-600",
      background: "bg-emerald-100",
    },

    {
      label: "Dismissed",
      value: statistics.dismissed,
      icon: XCircle,
      color: "text-slate-600",
      background: "bg-slate-100",
    },

  ];

  // ========================================
  // Component Interface
  // ========================================

  return (

    <section className="animate-fade-in space-y-6">

      {/* ==================================
          Findings Header
      ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h2 className="text-xl font-extrabold text-aurora-text">

            Code findings

          </h2>

          <p className="mt-2 text-xs leading-relaxed text-aurora-muted">

            Review detected issues and make
            informed decisions about code quality.

          </p>

        </div>

        <button
          type="button"
          onClick={() => void loadFindings()}
          disabled={isLoading || isReviewBusy}
          className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/50 px-4 py-3 text-xs font-bold text-aurora-primary transition-all hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={16}
            className={
              isLoading
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          Refresh findings

        </button>

      </div>

      {/* ==================================
          Loading State
      ================================== */}

      {isLoading ? (

        <div
          role="status"
          className="glass-panel flex min-h-[280px] flex-col items-center justify-center p-8 text-center"
        >

          <LoaderCircle
            size={38}
            className="motion-safe:animate-spin text-aurora-primary"
          />

          <h3 className="mt-5 font-extrabold text-aurora-text">

            Loading findings

          </h3>

          <p className="mt-2 text-xs text-aurora-muted">

            Retrieving detected code issues.

          </p>

        </div>

      ) : error ? (

        /* ==================================
            Loading Error
        ================================== */

        <div
          role="alert"
          className="glass-panel flex min-h-[280px] flex-col items-center justify-center p-8 text-center"
        >

          <div className="rounded-2xl bg-red-100 p-4 text-red-600">

            <AlertCircle size={32} />

          </div>

          <h3 className="mt-5 font-extrabold text-aurora-text">

            Unable to load findings

          </h3>

          <p className="mt-2 text-sm text-aurora-muted">

            {error}

          </p>

          <button
            type="button"
            onClick={() => void loadFindings()}
            className="glass-button mt-6 flex items-center gap-2 text-xs"
          >

            <RefreshCw size={15} />

            Try again

          </button>

        </div>

      ) : (

        <>

          {/* ==================================
              Review Statistics
          ================================== */}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

            {statCards.map((stat) => {

              const StatIcon = stat.icon;

              return (

                <div
                  key={stat.label}
                  className="glass-panel p-4 sm:p-5"
                >

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <p className="text-[11px] font-semibold text-aurora-muted">

                      {stat.label}

                    </p>

                    <div
                      className={`rounded-xl p-2 ${stat.background} ${stat.color}`}
                    >

                      <StatIcon size={18} />

                    </div>

                  </div>

                  <p
                    className={`mt-3 text-3xl font-extrabold ${stat.color}`}
                  >

                    {stat.value}

                  </p>

                </div>

              );

            })}

          </div>

          {/* ==================================
              High Severity Warning
          ================================== */}

          {statistics.highPending > 0 && (

            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4">

              <ShieldAlert
                size={23}
                className="mt-0.5 shrink-0 text-red-600"
              />

              <div>

                <p className="text-sm font-extrabold text-red-800">

                  {statistics.highPending} high-severity{" "}

                  {statistics.highPending === 1
                    ? "finding requires"
                    : "findings require"}{" "}

                  review

                </p>

                <p className="mt-1 text-xs leading-relaxed text-red-700">

                  All high-severity findings must
                  be reviewed before the changelog
                  can be approved.

                </p>

              </div>

            </div>

          )}

          {/* ==================================
              Human Review Information
          ================================== */}

          <div className="flex items-start gap-3 rounded-xl border border-aurora-glacier/40 bg-white/40 p-4">

            <Info
              size={19}
              className="shrink-0 text-aurora-primary"
            />

            <p className="text-xs leading-relaxed text-aurora-muted">

              AI assists with issue detection.
              Authorized human reviewers make the
              final decisions. Accepted and dismissed
              findings cannot be modified.

            </p>

          </div>

          {/* ==================================
              Review Action Error
          ================================== */}

          {actionError && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
            >

              <AlertCircle
                size={19}
                className="shrink-0 text-red-600"
              />

              <p className="flex-1 text-xs text-red-700">

                {actionError}

              </p>

              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Close error message"
                className="text-red-500"
              >

                <X size={17} />

              </button>

            </div>

          )}

          {/* ==================================
              Search and Filters
          ================================== */}

          <div className="glass-panel space-y-4 p-4 sm:p-5">

            <div className="flex items-center gap-2">

              <Filter
                size={17}
                className="text-aurora-primary"
              />

              <h3 className="text-xs font-extrabold text-aurora-text">

                Search and filter findings

              </h3>

            </div>

            <div className="grid gap-3 lg:grid-cols-[2fr_1fr_1fr]">

              {/* Search Input */}

              <div className="relative">

                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-aurora-muted"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  aria-label="Search findings"
                  placeholder="Search findings..."
                  className="w-full rounded-xl border border-white/80 bg-white/60 py-3 pl-10 pr-3 text-xs text-aurora-text outline-none transition-all placeholder:text-slate-400 focus:border-aurora-primary focus:ring-2 focus:ring-aurora-primary/10"
                />

              </div>

              {/* Severity Filter */}

              <select
                value={severityFilter}
                aria-label="Filter by severity"
                onChange={(event) =>
                  setSeverityFilter(
                    event.target.value as SeverityFilter
                  )
                }
                className="w-full rounded-xl border border-white/80 bg-white/60 px-3 py-3 text-xs font-semibold text-aurora-text outline-none focus:border-aurora-primary"
              >

                <option value="all">
                  All severities
                </option>

                <option value="high">
                  High severity
                </option>

                <option value="medium">
                  Medium severity
                </option>

                <option value="low">
                  Low severity
                </option>

              </select>

              {/* Status Filter */}

              <select
                value={statusFilter}
                aria-label="Filter by review status"
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as StatusFilter
                  )
                }
                className="w-full rounded-xl border border-white/80 bg-white/60 px-3 py-3 text-xs font-semibold text-aurora-text outline-none focus:border-aurora-primary"
              >

                <option value="all">
                  All statuses
                </option>

                <option value="pending">
                  Pending
                </option>

                <option value="accepted">
                  Accepted
                </option>

                <option value="dismissed">
                  Dismissed
                </option>

              </select>

            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className="text-[11px] text-aurora-muted">

                Showing {filteredFindings.length} of{" "}
                {findings.length} findings

              </p>

              {hasActiveFilters && (

                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex items-center gap-1 text-xs font-bold text-aurora-primary hover:underline"
                >

                  <X size={13} />

                  Clear filters

                </button>

              )}

            </div>

          </div>

          {/* ==================================
              Empty State
          ================================== */}

          {findings.length === 0 ? (

            <div className="glass-panel flex min-h-[250px] flex-col items-center justify-center p-8 text-center">

              <div className="rounded-2xl bg-emerald-100 p-5 text-emerald-600">

                <CheckCircle2 size={38} />

              </div>

              <h3 className="mt-5 font-extrabold text-aurora-text">

                No findings detected

              </h3>

              <p className="mt-2 max-w-sm text-xs leading-relaxed text-aurora-muted">

                This analysis has no reported
                findings. This does not guarantee
                that the code is free of issues.

              </p>

            </div>

          ) : filteredFindings.length === 0 ? (

            /* No Matching Results */

            <div className="glass-panel flex min-h-[230px] flex-col items-center justify-center p-8 text-center">

              <Inbox
                size={36}
                className="text-aurora-primary"
              />

              <h3 className="mt-4 font-extrabold text-aurora-text">

                No matching findings

              </h3>

              <p className="mt-2 text-xs text-aurora-muted">

                Try changing your search or filters.

              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="glass-button mt-5 text-xs"
              >

                Clear filters

              </button>

            </div>

          ) : (

            /* ==================================
                File-wise Finding Groups
            ================================== */

            <div className="space-y-7">

              {groupedFindings.map((group) => (

                <section
                  key={group.filePath}
                  className="space-y-3"
                >

                  {/* File Group Header */}

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/40 px-4 py-3">

                    <div className="flex min-w-0 items-center gap-2">

                      <FolderOpen
                        size={19}
                        className="shrink-0 text-aurora-primary"
                      />

                      <h3 className="break-all font-mono text-xs font-bold text-aurora-text">

                        {group.filePath}

                      </h3>

                    </div>

                    <span className="rounded-full bg-aurora-primary/10 px-3 py-1 text-[10px] font-bold text-aurora-primary">

                      {group.findings.length}{" "}

                      {group.findings.length === 1
                        ? "finding"
                        : "findings"}

                    </span>

                  </div>

                  {/* Individual Finding Cards */}

                  {group.findings.map((finding) => (

                    <FindingCard
                      key={finding.id}
                      finding={finding}
                      isUpdating={
                        updatingId === finding.id
                      }
                      onAccept={(selectedFinding) => {

                        if (!isReviewBusy) {
                          void handleAccept(
                            selectedFinding
                          );
                        }

                      }}
                      onDismiss={(selectedFinding) => {

                        if (!isReviewBusy) {
                          handleDismiss(
                            selectedFinding
                          );
                        }

                      }}
                    />

                  ))}

                </section>

              ))}

            </div>

          )}

        </>

      )}

      {/* ==================================
          Dismiss Finding Dialog
      ================================== */}

      {findingToDismiss && (

        <DismissDialog
          key={findingToDismiss.id}
          finding={findingToDismiss}
          onClose={() =>
            setFindingToDismiss(null)
          }
          onSuccess={handleDismissSuccess}
        />

      )}

      {/* ==================================
          Success Notification
      ================================== */}

      {notification && (
        <Toast
          message={notification}
          type="success"
          onClose={closeNotification}
        />
      )}

    </section>

  );
}
