// ==========================================
// DiffPulse - Shared TypeScript Data Models
// ==========================================

// User roles within a repository
export type Role = "maintainer" | "developer";

// Pull request analysis lifecycle
export type AnalysisStatus =
  | "queued"
  | "fetching"
  | "filtering"
  | "checking"
  | "summarizing"
  | "done"
  | "failed";

// AI review lifecycle
export type AIReviewStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed";

// Finding severity levels
export type Severity = "high" | "medium" | "low";

// Finding review status
export type FindingStatus =
  | "pending"
  | "accepted"
  | "dismissed";

// Sources of detected findings
export type CheckSource =
  | "secret_leak"
  | "debug_leftover"
  | "missing_tests"
  | "large_file"
  | "ai_review";

// Analysis processing strategy
export type AnalysisStrategy =
  | "single_pass"
  | "map_reduce";

// Changelog lifecycle
export type ChangelogStatus = "draft" | "approved";

// ==========================================
// User Model
// ==========================================

export interface User {
  id: number;
  name: string;
  email: string;
}

// ==========================================
// Repository Model
// ==========================================

export interface Repository {
  id: number;
  owner: string;
  name: string;
  url: string;
  my_role: Role;
  pending_findings: number;
  last_analysis_at: string | null;
}

// ==========================================
// Analysis Model
// ==========================================

export interface Analysis {
  id: number;
  repository_id: number;
  pr_number: number;
  pr_title: string;
  status: AnalysisStatus;
  files_total: number;
  files_done: number;
  strategy: AnalysisStrategy;
  submitted_by: User;
  error: ApiErrorBody | null;
  created_at: string;

  // Independent AI review state
  ai_status?: AIReviewStatus;
  ai_error?: ApiErrorBody | null;
  can_retry_ai?: boolean;
}

// ==========================================
// Finding Model
// ==========================================

export interface Finding {
  id: number;
  file_path: string;
  line: number | null;
  severity: Severity;
  source: CheckSource;
  message: string;
  status: FindingStatus;
  dismiss_reason: string | null;
  reviewed_by: User | null;
  can_triage: boolean;
}

// ==========================================
// Changelog Model
// ==========================================

export interface Changelog {
  markdown_body: string;
  status: ChangelogStatus;
  approved_by: User | null;
  approved_at: string | null;
  can_approve: boolean;
  blocking_reason: string | null;
}

// ==========================================
// API Error Model
// ==========================================

export type ApiErrorCode =
  | "VALIDATION_FAILED"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID_PR_URL"
  | "PRIVATE_REPOSITORY"
  | "PR_NOT_FOUND"
  | "EMPTY_DIFF"
  | "RATE_LIMITED"
  | "AI_UNAVAILABLE"
  | "AI_RETRY_NOT_ALLOWED"
  | "AI_RETRY_IN_PROGRESS";

export interface ApiErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}