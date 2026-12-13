import axios from "axios";
import type { ApiErrorResponse } from "../types/models";

// ==========================================
// Base API Error Class
// ==========================================

export class ApiError extends Error {
  private readonly code: string;
  private readonly fieldErrors: Record<string, string[]>;

  constructor(
    code: string,
    message: string,
    fieldErrors: Record<string, string[]> = {}
  ) {
    super(message);

    this.name = "ApiError";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  public getCode(): string {
    return this.code;
  }

  public getFieldErrors(): Record<string, string[]> {
    return this.fieldErrors;
  }

  public toUserMessage(): string {
    switch (this.code) {
      case "FORBIDDEN":
        return "You do not have permission to perform this action.";

      case "NOT_FOUND":
        return "The requested resource could not be found.";

      case "INVALID_PR_URL":
        return "Please enter a valid GitHub pull request URL.";

      case "PRIVATE_REPOSITORY":
        return "Only public GitHub repositories are supported.";

      case "PR_NOT_FOUND":
        return "The requested pull request could not be found.";

      case "EMPTY_DIFF":
        return "This pull request contains no analyzable changes.";

      case "AI_UNAVAILABLE":
        return "AI review is temporarily unavailable. Please try again.";

      case "AI_RETRY_NOT_ALLOWED":
        return "You cannot retry the AI review for this analysis.";

      case "AI_RETRY_IN_PROGRESS":
        return "AI review is already in progress. Please wait for it to complete.";

      case "NETWORK_ERROR":
        return "Unable to connect to the server. Check your internet connection.";

      default:
        return "Something went wrong. Please try again.";
    }
  }
}

// ==========================================
// Validation Error
// ==========================================

export class ValidationError extends ApiError {
  constructor(
    message: string,
    fields: Record<string, string[]> = {}
  ) {
    super("VALIDATION_FAILED", message, fields);
    this.name = "ValidationError";
  }

  public override toUserMessage(): string {
    return "Please correct the highlighted fields.";
  }
}

// ==========================================
// Authentication Error
// ==========================================

export class AuthError extends ApiError {
  constructor(message: string) {
    super("UNAUTHENTICATED", message);
    this.name = "AuthError";
  }

  public override toUserMessage(): string {
    return "Authentication failed. Please check your credentials or sign in again.";
  }
}

// ==========================================
// Rate Limit Error
// ==========================================

export class RateLimitError extends ApiError {
  constructor(message: string) {
    super("RATE_LIMITED", message);
    this.name = "RateLimitError";
  }

  public override toUserMessage(): string {
    return "Too many requests. Please wait a moment and try again.";
  }
}

// ==========================================
// Centralized Error Conversion
// ==========================================

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) {
      return new ApiError(
        "NETWORK_ERROR",
        "Unable to connect to the server."
      );
    }

    const status = error.response.status;
    const body = error.response.data?.error;

    const code = body?.code ?? "UNKNOWN_ERROR";
    const message = body?.message ?? "An unexpected error occurred.";

    if (code === "UNAUTHENTICATED" || status === 401) {
      return new AuthError(message);
    }

    // Preserve AI-specific error codes
    if (
      code === "AI_UNAVAILABLE" ||
      code === "AI_RETRY_NOT_ALLOWED" ||
      code === "AI_RETRY_IN_PROGRESS"
    ) {
      return new ApiError(
        code,
        message,
        body?.fields
      );
    }

    if (code === "VALIDATION_FAILED" || status === 422) {
      return new ValidationError(message, body?.fields);
    }

    if (code === "RATE_LIMITED" || status === 429) {
      return new RateLimitError(message);
    }

    if (status === 403) {
      return new ApiError(
        body?.code ?? "FORBIDDEN",
        message
      );
    }

    if (status === 404) {
      return new ApiError(
        body?.code ?? "NOT_FOUND",
        message
      );
    }

    return new ApiError(code, message, body?.fields);
  }

  return new ApiError(
    "UNKNOWN_ERROR",
    error instanceof Error
      ? error.message
      : "An unexpected error occurred."
  );
}