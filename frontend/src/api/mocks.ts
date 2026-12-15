import { parsePullRequestUrl, validatePullRequestUrl, validateDismissReason } from "../utils/validators";

import type {
  User,
  Repository,
  Role,
  Analysis,
  Finding,
  Changelog,
} from "../types/models";

import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  RepositoryMember,
  ReviewReport,
} from "./ApiClient";

import {
  ApiError,
  AuthError,
  ValidationError,
} from "./ApiError";

// ==========================================
// Mock Models
// ==========================================

interface MockUser extends User {
  password: string;
}

interface MockRepository {
  id: number;
  owner: string;
  name: string;
  url: string;
  pending_findings: number;
  last_analysis_at: string | null;
}

interface MockMembership {
  repositoryId: number;
  userId: number;
  role: Role;
}

// ==========================================
// Mock User Database
// ==========================================

const users: MockUser[] = [
  {
    id: 1,
    name: "Demo Maintainer",
    email: "maintainer@diffpulse.test",
    password: "Demo1234",
  },
  {
    id: 2,
    name: "Demo Developer",
    email: "developer@diffpulse.test",
    password: "Demo1234",
  },
];

const sessions = new Map<string, number>();

let nextUserId = 3;

// ==========================================
// Mock Repository Database
// ==========================================

const repositories: MockRepository[] = [
  {
    id: 1,
    owner: "facebook",
    name: "react",
    url: "https://github.com/facebook/react",
    pending_findings: 0,
    last_analysis_at: null,
  },
  {
    id: 2,
    owner: "microsoft",
    name: "TypeScript",
    url: "https://github.com/microsoft/TypeScript",
    pending_findings: 0,
    last_analysis_at: null,
  },
  {
    id: 3,
    owner: "bilal-2004",
    name: "DiffPulse",
    url: "https://github.com/bilal-2004/DiffPulse",
    pending_findings: 0,
    last_analysis_at: null,
  },
];

let nextRepositoryId = 4;

// ==========================================
// Mock Repository Memberships
// ==========================================

const memberships: MockMembership[] = [
  {
    repositoryId: 1,
    userId: 1,
    role: "maintainer",
  },
  {
    repositoryId: 2,
    userId: 1,
    role: "developer",
  },
  {
    repositoryId: 2,
    userId: 2,
    role: "maintainer",
  },
  {
    repositoryId: 3,
    userId: 1,
    role: "maintainer",
  },
  {
    repositoryId: 3,
    userId: 2,
    role: "developer",
  },
];

// ==========================================
// General Helper Functions
// ==========================================

function delay(ms = 600): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}

function publicUser(user: MockUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function createSession(user: MockUser): AuthResponse {
  const token = `mock-${crypto.randomUUID()}`;

  sessions.set(token, user.id);
  persistMockState();

  return {
    token,
    user: publicUser(user),
  };
}

// ==========================================
// Authentication Helper
// ==========================================

function requireUser(token: string | null): number {
  const userId = token
    ? sessions.get(token)
    : undefined;

  if (userId === undefined) {
    throw new AuthError(
      "Authentication required."
    );
  }

  return userId;
}

// ==========================================
// Repository Helper Functions
// ==========================================

function findMembership(
  repositoryId: number,
  userId: number
): MockMembership | undefined {
  return memberships.find(
    (membership) =>
      membership.repositoryId === repositoryId &&
      membership.userId === userId
  );
}

function repositoryResponse(
  repository: MockRepository,
  role: Role
): Repository {
  for (const record of analyses) {
    if (record.analysis.repository_id === repository.id) advanceAnalysis(record);
  }
  return {
    ...repository,
    my_role: role,
  };
}

// ==========================================
// Repository Access Validation
// ==========================================

function requireRepositoryAccess(
  token: string | null,
  repositoryId: number
): MockMembership {
  const userId = requireUser(token);

  const repository = repositories.find(
    (item) => item.id === repositoryId
  );

  if (!repository) {
    throw new ApiError(
      "NOT_FOUND",
      "Repository not found."
    );
  }

  const membership = findMembership(
    repositoryId,
    userId
  );

  if (!membership) {
    throw new ApiError(
      "FORBIDDEN",
      "You do not have access to this repository."
    );
  }

  return membership;
}

// ==========================================
// Maintainer Permission Validation
// ==========================================

function requireMaintainer(
  token: string | null,
  repositoryId: number
): MockMembership {
  const membership = requireRepositoryAccess(
    token,
    repositoryId
  );

  if (membership.role !== "maintainer") {
    throw new ApiError(
      "FORBIDDEN",
      "Only Maintainers can manage repository members."
    );
  }

  return membership;
}

// ==========================================
// Member Response Helper
// ==========================================

function memberResponse(
  user: MockUser,
  role: Role
): RepositoryMember {
  return {
    ...publicUser(user),
    role,
  };
}

// ==========================================
// Mock Authentication Service
// ==========================================

export const mockAuth = {

  // Login

  async login(
    data: LoginRequest
  ): Promise<AuthResponse> {
    await delay();

    const user = users.find(
      (item) =>
        item.email.toLowerCase() ===
          data.email.trim().toLowerCase() &&
        item.password === data.password
    );

    if (!user) {
      throw new AuthError(
        "Invalid email or password."
      );
    }

    return createSession(user);
  },

  // Registration

  async register(
    data: RegisterRequest
  ): Promise<AuthResponse> {
    await delay();

    const fields: Record<string, string[]> = {};

    if (!data.name.trim()) {
      fields.name = ["Name is required."];
    }

    const email = data.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fields.email = [
        "Enter a valid email address.",
      ];
    } else if (
      users.some(
        (user) =>
          user.email.toLowerCase() === email
      )
    ) {
      fields.email = [
        "This email is already registered.",
      ];
    }

    if (data.password.length < 8) {
      fields.password = [
        "Password must contain at least 8 characters.",
      ];
    }

    if (
      data.password !== data.password_confirmation
    ) {
      fields.password_confirmation = [
        "Passwords do not match.",
      ];
    }

    if (Object.keys(fields).length > 0) {
      throw new ValidationError(
        "Registration failed.",
        fields
      );
    }

    const newUser: MockUser = {
      id: nextUserId++,
      name: data.name.trim(),
      email,
      password: data.password,
    };

    users.push(newUser);

    return createSession(newUser);
  },

  // Get Current User

  async getCurrentUser(
    token: string | null
  ): Promise<User> {
    await delay(300);

    const userId = token
      ? sessions.get(token)
      : undefined;

    const user = users.find(
      (item) => item.id === userId
    );

    if (!user) {
      throw new AuthError("Session expired.");
    }

    return publicUser(user);
  },

  // Logout

  async logout(
    token: string | null
  ): Promise<void> {
    await delay(300);

    if (token) {
      sessions.delete(token);
      persistMockState();
    }
  },
};

// ==========================================
// Mock Repository Service
// ==========================================

export const mockRepositories = {

  // Get Current User's Repositories

  async getRepositories(
    token: string | null
  ): Promise<Repository[]> {
    await delay();

    const userId = requireUser(token);

    return repositories.flatMap((repository) => {
      const membership = findMembership(
        repository.id,
        userId
      );

      if (!membership) {
        return [];
      }

      return [
        repositoryResponse(
          repository,
          membership.role
        ),
      ];
    });
  },

  // Add a New Repository

  async addRepository(
    token: string | null,
    url: string
  ): Promise<Repository> {
    await delay();

    const userId = requireUser(token);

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
      throw new ValidationError(
        "Invalid repository URL.",
        {
          url: [
            "Enter a valid GitHub repository URL.",
          ],
        }
      );
    }

    const owner = match[1];
    const name = match[2];

    const canonicalUrl =
      `https://github.com/${owner}/${name}`;

    const existingRepository = repositories.find(
      (repository) =>
        repository.url.toLowerCase() ===
        canonicalUrl.toLowerCase()
    );

    if (existingRepository) {
      throw new ValidationError(
        "Repository already exists.",
        {
          url: [
            "This repository is already registered.",
          ],
        }
      );
    }

    const newRepository: MockRepository = {
      id: nextRepositoryId++,
      owner,
      name,
      url: canonicalUrl,
      pending_findings: 0,
      last_analysis_at: null,
    };

    repositories.push(newRepository);

    memberships.push({
      repositoryId: newRepository.id,
      userId,
      role: "maintainer",
    });

    persistMockState();
    return repositoryResponse(
      newRepository,
      "maintainer"
    );
  },

  // Get a Specific Repository

  async getRepository(
    token: string | null,
    repositoryId: number
  ): Promise<Repository> {
    await delay();

    const membership = requireRepositoryAccess(
      token,
      repositoryId
    );

    const repository = repositories.find(
      (item) => item.id === repositoryId
    );

    if (!repository) {
      throw new ApiError(
        "NOT_FOUND",
        "Repository not found."
      );
    }

    return repositoryResponse(
      repository,
      membership.role
    );
  },
};

// ==========================================
// Mock Member Management Service
// ==========================================

export const mockMembers = {

  // ========================================
  // Get Repository Members
  // ========================================

  async getMembers(
    token: string | null,
    repositoryId: number
  ): Promise<RepositoryMember[]> {
    await delay();

    requireRepositoryAccess(
      token,
      repositoryId
    );

    const repositoryMemberships =
      memberships.filter(
        (membership) =>
          membership.repositoryId === repositoryId
      );

    return repositoryMemberships.flatMap(
      (membership) => {
        const user = users.find(
          (item) =>
            item.id === membership.userId
        );

        if (!user) {
          return [];
        }

        return [
          memberResponse(
            user,
            membership.role
          ),
        ];
      }
    );
  },

  // ========================================
  // Add Repository Member
  // ========================================

  async addMember(
    token: string | null,
    repositoryId: number,
    email: string
  ): Promise<RepositoryMember> {
    await delay();

    requireMaintainer(
      token,
      repositoryId
    );

    const normalizedEmail =
      email.trim().toLowerCase();

    // Validate email format

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      throw new ValidationError(
        "Invalid email address.",
        {
          email: [
            "Enter a valid email address.",
          ],
        }
      );
    }

    // Find registered user

    const user = users.find(
      (item) =>
        item.email.toLowerCase() ===
        normalizedEmail
    );

    if (!user) {
      throw new ValidationError(
        "User not found.",
        {
          email: [
            "No registered DiffPulse user was found with this email.",
          ],
        }
      );
    }

    // Prevent duplicate memberships

    const existingMembership = findMembership(
      repositoryId,
      user.id
    );

    if (existingMembership) {
      throw new ValidationError(
        "Member already exists.",
        {
          email: [
            "This user is already a member of this repository.",
          ],
        }
      );
    }

    // Create new Developer membership

    memberships.push({
      repositoryId,
      userId: user.id,
      role: "developer",
    });

    persistMockState();
    return memberResponse(
      user,
      "developer"
    );
  },

  // ========================================
  // Remove Repository Member
  // ========================================

  async removeMember(
    token: string | null,
    repositoryId: number,
    userId: number
  ): Promise<void> {
    await delay();

    requireMaintainer(
      token,
      repositoryId
    );

    const membershipIndex =
      memberships.findIndex(
        (membership) =>
          membership.repositoryId === repositoryId &&
          membership.userId === userId
      );

    // Verify membership exists

    if (membershipIndex === -1) {
      throw new ApiError(
        "NOT_FOUND",
        "Repository member not found."
      );
    }

    const targetMembership =
      memberships[membershipIndex];

    // Protect the last Maintainer

    if (targetMembership.role === "maintainer") {
      const maintainerCount =
        memberships.filter(
          (membership) =>
            membership.repositoryId === repositoryId &&
            membership.role === "maintainer"
        ).length;

      if (maintainerCount <= 1) {
        throw new ValidationError(
          "Cannot remove the last Maintainer.",
          {
            member: [
              "A repository must have at least one Maintainer.",
            ],
          }
        );
      }
    }

    // Remove membership

    memberships.splice(
      membershipIndex,
      1
    );
    persistMockState();
  },
};

// ==========================================
// Mock Analysis Database
// ==========================================

interface MockAnalysis {
  analysis: Analysis;
  startedAt: number;
  aiRetryStartedAt?: number;
}

const analyses: MockAnalysis[] = [];
let nextAnalysisId = 1;

// ==========================================
// Analysis Access Validation
// ==========================================

function requireAnalysisAccess(
  token: string | null,
  analysisId: number
): MockAnalysis {
  requireUser(token);
  const record = analyses.find(
    (item) => item.analysis.id === analysisId
  );
  if (!record) {
    throw new ApiError("NOT_FOUND", "Analysis not found.");
  }
  requireRepositoryAccess(token, record.analysis.repository_id);
  return record;
}

// ==========================================
// Simulated Analysis Progress
// ==========================================

function advanceAnalysis(record: MockAnalysis): void {
  const analysis = record.analysis;
  if (analysis.status === "failed") return;
  if (analysis.status === "done") {
    if (analysis.ai_status === "running" && record.aiRetryStartedAt !== undefined &&
        Date.now() - record.aiRetryStartedAt >= 6000) {
      analysis.ai_status = "completed";
      analysis.ai_error = null;
      delete record.aiRetryStartedAt;
      generateMockFindings(record);
      persistMockState();
    }
    return;
  }

  const elapsed = Math.max(0, Date.now() - record.startedAt);

  if (elapsed < 2000) {
    analysis.status = "queued";
  } else if (elapsed < 4000) {
    analysis.status = "fetching";
  } else if (elapsed < 6000) {
    analysis.status = "filtering";
  } else if (elapsed < 14000) {
    analysis.status = "checking";
    analysis.files_done = Math.floor(
      ((elapsed - 6000) / 8000) * analysis.files_total
    );
  } else if (elapsed < 18000) {
    analysis.status = "summarizing";
    analysis.ai_status = "running";
    analysis.files_done = analysis.files_total;
  } else {
    analysis.status = "done";
    // Demo: new PR numbers divisible by 5 fail the first AI attempt.
    const aiFailed = analysis.pr_number % 5 === 0;
    analysis.ai_status = aiFailed ? "failed" : "completed";
    analysis.ai_error = aiFailed ? {
      code: "AI_UNAVAILABLE", message: "Demo: AI review temporarily unavailable."
    } : null;
    analysis.files_done = analysis.files_total;
    generateMockFindings(record);
  }
  persistMockState();
}

function canRetryAI(record: MockAnalysis, membership: MockMembership): boolean {
  return record.analysis.status === "done" && record.analysis.ai_status === "failed" &&
    changelogs.get(record.analysis.id)?.status !== "approved" &&
    (membership.role === "maintainer" || membership.userId === record.analysis.submitted_by.id);
}

function analysisResponse(record: MockAnalysis, membership: MockMembership): Analysis {
  advanceAnalysis(record);
  return {
    ...record.analysis,
    ai_status: record.analysis.ai_status ?? (record.analysis.status === "done" ? "completed" : "pending"),
    ai_error: record.analysis.ai_error ? { ...record.analysis.ai_error } : null,
    can_retry_ai: canRetryAI(record, membership),
    submitted_by: { ...record.analysis.submitted_by },
    error: record.analysis.error ? { ...record.analysis.error } : null,
  };
}

// ==========================================
// Mock Analysis Service
// ==========================================

export const mockAnalyses = {
  async getAnalyses(
    token: string | null,
    repositoryId: number
  ): Promise<Analysis[]> {
    await delay();
    const membership = requireRepositoryAccess(token, repositoryId);
    return analyses
      .filter((item) => item.analysis.repository_id === repositoryId)
      .sort((a, b) => b.startedAt - a.startedAt || b.analysis.id - a.analysis.id)
      .map(record => analysisResponse(record, membership));
  },

  async submitAnalysis(
    token: string | null,
    repositoryId: number,
    prUrl: string
  ): Promise<Analysis> {
    await delay();
    const membership = requireRepositoryAccess(token, repositoryId);
    const repository = repositories.find((item) => item.id === repositoryId);
    const user = users.find((item) => item.id === membership.userId);
    if (!repository) throw new ApiError("NOT_FOUND", "Repository not found.");
    if (!user) throw new AuthError("Authentication required.");

    const validation = validatePullRequestUrl(prUrl, repository.url);
    const pr = parsePullRequestUrl(prUrl);
    if (!validation.isValid || !pr) {
      throw new ValidationError("Invalid pull request URL.", {
        pr_url: [validation.error ?? "Enter a valid GitHub pull request URL."],
      });
    }

    // Mock-only cache: no GitHub commit SHA is available yet.
    const existing = analyses.find((item) =>
      item.analysis.repository_id === repositoryId &&
      item.analysis.pr_number === pr.prNumber &&
      item.analysis.status !== "failed"
    );
    if (existing) return analysisResponse(existing, membership);

    const startedAt = Date.now();
    // Deterministic synthetic data for demonstrating both strategies.
    const changedLines = pr.prNumber % 2 === 0 ? 420 : 180;
    const record: MockAnalysis = {
      startedAt,
      analysis: {
        id: nextAnalysisId++,
        repository_id: repositoryId,
        pr_number: pr.prNumber,
        pr_title: `Pull request #${pr.prNumber} (demo)`,
        status: "queued",
        ai_status: "pending",
        ai_error: null,
        files_total: changedLines >= 300 ? 20 : 8,
        files_done: 0,
        strategy: changedLines >= 300 ? "map_reduce" : "single_pass",
        submitted_by: publicUser(user),
        error: null,
        created_at: new Date(startedAt).toISOString(),
      },
    };
    analyses.push(record);
    repository.last_analysis_at = record.analysis.created_at;
    persistMockState();
    return analysisResponse(record, membership);
  },

  async getAnalysis(
    token: string | null,
    analysisId: number
  ): Promise<Analysis> {
    await delay(300);
    const record = requireAnalysisAccess(token, analysisId);
    const membership = requireRepositoryAccess(token, record.analysis.repository_id);
    return analysisResponse(record, membership);
  },

  async retryAI(token: string | null, analysisId: number): Promise<Analysis> {
    await delay(300);
    const record = requireAnalysisAccess(token, analysisId);
    const membership = requireRepositoryAccess(token, record.analysis.repository_id);
    advanceAnalysis(record);
    if (record.analysis.ai_status === "running") {
      throw new ApiError("AI_RETRY_IN_PROGRESS", "AI review is already running.");
    }
    if (!canRetryAI(record, membership)) {
      throw new ApiError("AI_RETRY_NOT_ALLOWED", "AI retry is not permitted.");
    }
    record.analysis.ai_status = "running";
    record.analysis.ai_error = null;
    record.aiRetryStartedAt = Date.now();
    persistMockState();
    return analysisResponse(record, membership);
  },
};


// ==========================================
// Mock Findings Database and Review Service
// ==========================================

interface MockFinding {
  analysisId: number;
  finding: Omit<Finding, "can_triage">;
}

const findings: MockFinding[] = [];
const generatedAnalyses = new Set<number>();
let nextFindingId = 1;

type FindingSeed = Pick<Finding, "file_path" | "line" | "severity" | "source" | "message">;

function generateMockFindings(record: MockAnalysis): void {
  const analysis = record.analysis;
  if (analysis.status !== "done") return;

  // Synthetic examples only; no actual GitHub code has been inspected.
  const seeds: FindingSeed[] = [
    { file_path: "src/config.ts", line: 12, severity: "high", source: "secret_leak", message: "Demo: Potential hardcoded API credential detected." },
    { file_path: "src/services/auth.ts", line: 45, severity: "medium", source: "ai_review", message: "Demo: Review error handling for possible information disclosure." },
    { file_path: "src/services/auth.ts", line: 62, severity: "low", source: "debug_leftover", message: "Demo: Unnecessary console.log statement detected." },
    { file_path: "src/services/auth.ts", line: null, severity: "medium", source: "missing_tests", message: "Demo: Changed authentication logic has no corresponding test changes." },
    { file_path: "src/utils/helpers.ts", line: 28, severity: "low", source: "debug_leftover", message: "Demo: Remove leftover debugging output." },
  ];
  if (analysis.strategy === "map_reduce") {
    seeds.push({ file_path: "src/services/auth.ts", line: null, severity: "low", source: "large_file", message: "Demo: This file has 420 changed lines; consider splitting the changes." });
  }
  for (const seed of seeds) {
    if (seed.source === "ai_review") {
      if (analysis.ai_status === "failed" || analysis.ai_status === "running") continue;
      if (findings.some(item => item.analysisId === analysis.id && item.finding.source === "ai_review")) continue;
    } else if (generatedAnalyses.has(analysis.id)) continue;
    findings.push({ analysisId: analysis.id, finding: {
      ...seed, id: nextFindingId++, status: "pending", dismiss_reason: null, reviewed_by: null,
    } });
  }
  generatedAnalyses.add(analysis.id);
  updatePendingFindings(analysis.repository_id);
  persistMockState();
}

function updatePendingFindings(repositoryId: number): void {
  const repository = repositories.find(item => item.id === repositoryId);
  if (!repository) return;
  const analysisIds = new Set(analyses.filter(item => item.analysis.repository_id === repositoryId).map(item => item.analysis.id));
  repository.pending_findings = findings.filter(item => analysisIds.has(item.analysisId) && item.finding.status === "pending").length;
}

function canTriageFinding(record: MockFinding, analysis: Analysis, membership: MockMembership): boolean {
  return analysis.status === "done" && record.finding.status === "pending" &&
    (membership.role === "maintainer" || membership.userId !== analysis.submitted_by.id);
}

function findingResponse(record: MockFinding, analysis: Analysis, membership: MockMembership): Finding {
  return {
    ...record.finding,
    reviewed_by: record.finding.reviewed_by ? { ...record.finding.reviewed_by } : null,
    can_triage: canTriageFinding(record, analysis, membership),
  };
}

export const mockFindings = {
  async getFindings(token: string | null, analysisId: number): Promise<Finding[]> {
    await delay();
    const record = requireAnalysisAccess(token, analysisId);
    const membership = requireRepositoryAccess(token, record.analysis.repository_id);
    advanceAnalysis(record);
    if (record.analysis.status !== "done") {
      throw new ValidationError("Analysis is not complete.", { analysis: ["Wait until analysis processing has completed."] });
    }
    generateMockFindings(record);
    return findings.filter(item => item.analysisId === analysisId).map(item => findingResponse(item, record.analysis, membership));
  },

  async updateFinding(token: string | null, findingId: number, decision: "accepted" | "dismissed", reason?: string): Promise<Finding> {
    await delay();
    requireUser(token);
    const record = findings.find(item => item.finding.id === findingId);
    if (!record) throw new ApiError("NOT_FOUND", "Finding not found.");
    const { analysis } = requireAnalysisAccess(token, record.analysisId);
    const membership = requireRepositoryAccess(token, analysis.repository_id);
    if (!canTriageFinding(record, analysis, membership)) {
      throw new ApiError("FORBIDDEN", "This finding cannot be reviewed by the current user.");
    }
    if (decision !== "accepted" && decision !== "dismissed") {
      throw new ValidationError("Invalid decision.", { decision: ["Select accepted or dismissed."] });
    }
    const normalizedReason = (reason ?? "").trim();
    if (decision === "dismissed") {
      const validation = validateDismissReason(normalizedReason);
      if (!validation.isValid) {
        throw new ValidationError("Invalid dismissal reason.", { reason: [validation.error ?? "Enter at least 10 characters."] });
      }
    }
    const reviewer = users.find(item => item.id === membership.userId);
    if (!reviewer) throw new AuthError("Authentication required.");
    record.finding.status = decision;
    record.finding.dismiss_reason = decision === "dismissed" ? normalizedReason : null;
    record.finding.reviewed_by = publicUser(reviewer);
    updatePendingFindings(analysis.repository_id);
    persistMockState();
    return findingResponse(record, analysis, membership);
  },
};

// ==========================================
// Mock Review Report Service
// ==========================================

// Escape untrusted text before embedding it in Markdown.
function reportText(value: string): string {
  return value.replace(/\s+/g, " ").trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\`*_{}[\]()#!|~]/g, "\\$&");
}

export const mockReviewReports = {
  async getReviewReport(
    token: string | null,
    analysisId: number
  ): Promise<ReviewReport> {
    await delay();
    const record = requireAnalysisAccess(token, analysisId);
    advanceAnalysis(record);
    const analysis = record.analysis;

    if (analysis.status !== "done") {
      throw new ValidationError("Analysis is not complete.", {
        analysis: ["Wait until analysis processing has completed."],
      });
    }

    generateMockFindings(record);
    const repository = repositories.find(
      (item) => item.id === analysis.repository_id
    );
    if (!repository) {
      throw new ApiError("NOT_FOUND", "Repository not found.");
    }

    const all = findings.filter(item => item.analysisId === analysisId)
      .map(item => item.finding);
    const accepted = all.filter(item => item.status === "accepted");
    const pending = all.filter(item => item.status === "pending");
    const dismissed = all.filter(item => item.status === "dismissed");
    const severityOrder = { high: 0, medium: 1, low: 2 };
    accepted.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || a.id - b.id);

    const lines = [
      `# Pull Request Review — PR #${analysis.pr_number}`,
      "",
      "> Demo report: simulated analysis only. No actual GitHub diff or AI output was inspected.",
      "",
      "## Pull request summary",
      "",
      `- **Repository:** ${reportText(repository.owner + "/" + repository.name)}`,
      `- **Title:** ${reportText(analysis.pr_title)}`,
      `- **Submitted by:** ${reportText(analysis.submitted_by.name)}`,
      `- **Pull request:** ${repository.url}/pull/${analysis.pr_number}`,
      "",
      "This simulated review demonstrates rule-based and AI-assisted findings. A real change summary will be supplied by the backend.",
      "",
      "## Analysis overview",
      "",
      "| Metric | Value |",
      "| --- | --- |",
      `| Files analyzed (simulated) | ${analysis.files_done} |`,
      `| Strategy | ${analysis.strategy === "map_reduce" ? "Map-Reduce" : "Single-pass"} |`,
      `| AI review | ${analysis.ai_status ?? "completed"} |`,
      `| Total findings | ${all.length} |`,
      `| Accepted | ${accepted.length} |`,
      `| Pending | ${pending.length} |`,
      `| Dismissed | ${dismissed.length} |`,
      "",
      "## Accepted findings",
      "",
    ];

    if (analysis.ai_status === "failed" || analysis.ai_status === "running") {
      lines.splice(lines.indexOf("## Accepted findings"), 0,
        "> AI review is incomplete. This report may not include AI findings.", "");
    }
    if (accepted.length === 0) {
      lines.push("No findings have been accepted by an authorized reviewer yet.", "");
    }

    for (const finding of accepted) {
      lines.push(
        `### ${finding.severity.toUpperCase()} — ${reportText(finding.source.replace(/_/g, " "))} (#${finding.id})`,
        "",
        `- **File:** ${reportText(finding.file_path)}`,
        `- **Location:** ${finding.line === null ? "File-level finding" : `Line ${finding.line}`}`,
        `- **Reviewed by:** ${reportText(finding.reviewed_by?.name ?? "Unknown reviewer")}`,
        "",
        reportText(finding.message),
        ""
      );
    }

    lines.push("---", "", "*Generated by DiffPulse — AI assists. Humans decide.*", "");
    return { markdown_body: lines.join("\n") };
  },
};

// ==========================================
// Mock Changelog Service
// ==========================================

type StoredChangelog = Omit<Changelog, "can_approve" | "blocking_reason">;
const changelogs = new Map<number, StoredChangelog>();

function getChangelogContext(token: string | null, analysisId: number) {
  const record = requireAnalysisAccess(token, analysisId);
  const membership = requireRepositoryAccess(token, record.analysis.repository_id);
  advanceAnalysis(record);
  if (record.analysis.status !== "done") {
    throw new ValidationError("Analysis is not complete.", {
      analysis: ["Wait until analysis processing has completed."],
    });
  }
  generateMockFindings(record);
  let draft = changelogs.get(analysisId);
  if (!draft) {
    draft = {
      markdown_body: [
        `# Changelog — PR #${record.analysis.pr_number}`,
        "",
        "> Demo draft: no actual GitHub changes have been inspected. Replace placeholders with verified release notes.",
        "",
        "## Added", "", "- No verified entries yet.", "",
        "## Changed", "", "- No verified entries yet.", "",
        "## Fixed", "", "- No verified entries yet.", "",
        "## Removed", "", "- No verified entries yet.", "",
        "## Security", "", "- No verified entries yet.", "",
      ].join("\n"),
      status: "draft",
      approved_by: null,
      approved_at: null,
    };
    changelogs.set(analysisId, draft);
    persistMockState();
  }
  return { draft, membership };
}

function changelogResponse(draft: StoredChangelog, membership: MockMembership, analysisId: number): Changelog {
  const highPending = findings.filter(item => item.analysisId === analysisId &&
    item.finding.severity === "high" && item.finding.status === "pending").length;
  const blockingReason = draft.status === "approved"
    ? "This changelog has already been approved."
    : membership.role !== "maintainer"
      ? "Only Maintainers can approve changelogs."
      : analyses.find(item => item.analysis.id === analysisId)?.analysis.ai_status === "running"
        ? "Wait until the AI retry completes."
      : highPending > 0
        ? `${highPending} high-severity finding(s) remain pending.`
        : null;
  return {
    ...draft,
    approved_by: draft.approved_by ? { ...draft.approved_by } : null,
    can_approve: blockingReason === null,
    blocking_reason: blockingReason,
  };
}

function requireEditableChangelog(draft: StoredChangelog, membership: MockMembership): void {
  if (membership.role !== "maintainer") {
    throw new ApiError("FORBIDDEN", "Only Maintainers can modify changelogs.");
  }
  if (draft.status === "approved") {
    throw new ApiError("FORBIDDEN", "Approved changelogs are read-only.");
  }
}

export const mockChangelogs = {
  async getChangelog(token: string | null, analysisId: number): Promise<Changelog> {
    await delay();
    const { draft, membership } = getChangelogContext(token, analysisId);
    return changelogResponse(draft, membership, analysisId);
  },

  async updateChangelog(token: string | null, analysisId: number, markdownBody: string): Promise<Changelog> {
    await delay();
    const { draft, membership } = getChangelogContext(token, analysisId);
    requireEditableChangelog(draft, membership);
    if (!markdownBody.trim()) {
      throw new ValidationError("Changelog cannot be empty.", {
        markdown_body: ["Enter changelog content before saving."],
      });
    }
    draft.markdown_body = markdownBody;
    persistMockState();
    return changelogResponse(draft, membership, analysisId);
  },

  async approveChangelog(token: string | null, analysisId: number): Promise<Changelog> {
    await delay();
    const { draft, membership } = getChangelogContext(token, analysisId);
    requireEditableChangelog(draft, membership);
    const current = changelogResponse(draft, membership, analysisId);
    if (!current.can_approve) {
      throw new ValidationError("Changelog approval is blocked.", {
        changelog: [current.blocking_reason ?? "Approval is unavailable."],
      });
    }
    const reviewer = users.find(item => item.id === membership.userId);
    if (!reviewer) throw new AuthError("Authentication required.");
    draft.status = "approved";
    draft.approved_by = publicUser(reviewer);
    draft.approved_at = new Date().toISOString();
    persistMockState();
    return changelogResponse(draft, membership, analysisId);
  },
};


// ==========================================
// Development-only Mock State Persistence
// ==========================================
// Tab-scoped storage matches AuthContext's sessionStorage token.
// Never use real credentials or sensitive data with mock services.
const MOCK_STATE_KEY = "diffpulse_mock_state_v1";

interface MockState {
  users: MockUser[];
  sessions: [string, number][];
  repositories: MockRepository[];
  memberships: MockMembership[];
  analyses: MockAnalysis[];
  findings: MockFinding[];
  generatedAnalyses: number[];
  changelogs: [number, StoredChangelog][];
  nextUserId: number;
  nextRepositoryId: number;
  nextAnalysisId: number;
  nextFindingId: number;
}

function persistMockState(): void {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS !== "true") return;
  try {
    const state: MockState = {
      users, sessions: Array.from(sessions.entries()), repositories,
      memberships, analyses, findings,
      generatedAnalyses: Array.from(generatedAnalyses),
      changelogs: Array.from(changelogs.entries()),
      nextUserId, nextRepositoryId, nextAnalysisId, nextFindingId,
    };
    sessionStorage.setItem(MOCK_STATE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("DiffPulse mock state could not be saved.", error);
  }
}

function restoreMockState(): void {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS !== "true") return;
  try {
    const raw = sessionStorage.getItem(MOCK_STATE_KEY);
    if (!raw) return;
    const state = JSON.parse(raw) as MockState;
    const arrays = [state.users, state.sessions, state.repositories,
      state.memberships, state.analyses, state.findings,
      state.generatedAnalyses, state.changelogs];
    const counters = [state.nextUserId, state.nextRepositoryId,
      state.nextAnalysisId, state.nextFindingId];
    if (!arrays.every(Array.isArray) ||
        !counters.every(value => Number.isSafeInteger(value) && value > 0)) {
      throw new Error("Invalid mock state.");
    }
    // Construct collections before changing live state.
    const restoredSessions = new Map(state.sessions);
    const restoredChangelogs = new Map(state.changelogs);
    users.splice(0, users.length, ...state.users);
    repositories.splice(0, repositories.length, ...state.repositories);
    memberships.splice(0, memberships.length, ...state.memberships);
    analyses.splice(0, analyses.length, ...state.analyses);
    findings.splice(0, findings.length, ...state.findings);
    sessions.clear();
    restoredSessions.forEach((id, token) => sessions.set(token, id));
    changelogs.clear();
    restoredChangelogs.forEach((draft, id) => changelogs.set(id, draft));
    generatedAnalyses.clear();
    state.generatedAnalyses.forEach(id => generatedAnalyses.add(id));
    nextUserId = state.nextUserId;
    nextRepositoryId = state.nextRepositoryId;
    nextAnalysisId = state.nextAnalysisId;
    nextFindingId = state.nextFindingId;
  } catch (error) {
    console.warn("DiffPulse mock state could not be restored.", error);
    try { sessionStorage.removeItem(MOCK_STATE_KEY); } catch { /* Storage unavailable. */ }
  }
}

// Restore only after all mock collections have been initialized.
restoreMockState();
