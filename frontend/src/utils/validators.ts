
// ==========================================
// Validation Result
// ==========================================

export interface ValidationResult {
  isValid: boolean;
  error: string | null;
}

// ==========================================
// GitHub Pull Request Information
// ==========================================

export interface PullRequestInfo {
  owner: string;
  repository: string;
  prNumber: number;
}

// ==========================================
// Validation Patterns
// ==========================================

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GITHUB_REPOSITORY_PATTERN =
  /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/;

const GITHUB_PR_PATTERN =
  /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)$/;

// ==========================================
// Email Validation
// ==========================================

export function validateEmail(
  email: string
): ValidationResult {
  if (!email.trim()) {
    return {
      isValid: false,
      error: "Email address is required.",
    };
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    return {
      isValid: false,
      error: "Please enter a valid email address.",
    };
  }

  return {
    isValid: true,
    error: null,
  };
}

// ==========================================
// Password Validation
// ==========================================

export function validatePassword(
  password: string
): ValidationResult {
  if (password.length < 8) {
    return {
      isValid: false,
      error: "Password must contain at least 8 characters.",
    };
  }

  return {
    isValid: true,
    error: null,
  };
}

// ==========================================
// Normalize Repository URL
// ==========================================

export function normalizeRepositoryUrl(
  url: string
): string {
  return url
    .trim()
    .replace(/\/+$/, "")
    .replace(/\.git$/i, "");
}

// ==========================================
// GitHub Repository URL Validation
// ==========================================

export function validateRepositoryUrl(
  url: string
): ValidationResult {
  if (!url.trim()) {
    return {
      isValid: false,
      error: "Repository URL is required.",
    };
  }

  const normalizedUrl =
    normalizeRepositoryUrl(url);

  const match =
    normalizedUrl.match(
      GITHUB_REPOSITORY_PATTERN
    );

  if (
    !match ||
    match[1] === "." ||
    match[1] === ".." ||
    match[2] === "." ||
    match[2] === ".."
  ) {
    return {
      isValid: false,
      error: "Enter a valid GitHub repository URL.",
    };
  }

  return {
    isValid: true,
    error: null,
  };
}

// ==========================================
// Parse Pull Request URL
// ==========================================

export function parsePullRequestUrl(
  url: string
): PullRequestInfo | null {
  const match = url
    .trim()
    .match(GITHUB_PR_PATTERN);

  if (!match) {
    return null;
  }

  const owner = match[1];
  const repository = match[2];
  const prNumber = Number(match[3]);

  if (
    owner === "." ||
    owner === ".." ||
    repository === "." ||
    repository === ".." ||
    !Number.isSafeInteger(prNumber) ||
    prNumber <= 0
  ) {
    return null;
  }

  return {
    owner,
    repository,
    prNumber,
  };
}

// ==========================================
// Pull Request URL Validation
// ==========================================

export function validatePullRequestUrl(
  url: string,
  repositoryUrl?: string
): ValidationResult {
  if (!url.trim()) {
    return {
      isValid: false,
      error: "Pull request URL is required.",
    };
  }

  const prInfo =
    parsePullRequestUrl(url);

  if (!prInfo) {
    return {
      isValid: false,
      error:
        "Enter a valid GitHub pull request URL.",
    };
  }

  // Verify that the PR belongs to
  // the selected repository

  if (repositoryUrl) {
    const selectedRepository =
      normalizeRepositoryUrl(
        repositoryUrl
      ).toLowerCase();

    const pullRequestRepository =
      `https://github.com/${prInfo.owner}/${prInfo.repository}`
        .toLowerCase();

    if (
      selectedRepository !==
      pullRequestRepository
    ) {
      return {
        isValid: false,
        error:
          "This pull request does not belong to the selected repository.",
      };
    }
  }

  return {
    isValid: true,
    error: null,
  };
}

// ==========================================
// Dismiss Reason Validation
// ==========================================

export function validateDismissReason(
  reason: string
): ValidationResult {
  if (reason.trim().length < 10) {
    return {
      isValid: false,
      error:
        "Dismissal reason must contain at least 10 characters.",
    };
  }

  return {
    isValid: true,
    error: null,
  };
}
