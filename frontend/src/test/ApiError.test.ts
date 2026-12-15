import { describe, it, expect } from "vitest";

import {
  ValidationError,
  AuthError,
  RateLimitError,
} from "../api/ApiError";

describe("TC-08: User-Friendly Error Messages", () => {
  it("returns friendly messages for different API error types", () => {
    // Validation error

    const validationError = new ValidationError(
      "Invalid input"
    );

    expect(validationError.toUserMessage()).toBe(
      "Please correct the highlighted fields."
    );

    // Authentication error

    const authError = new AuthError(
      "Invalid credentials"
    );

    expect(authError.toUserMessage()).toBe(
      "Authentication failed. Please check your credentials or sign in again."
    );

    // Rate limit error

    const rateLimitError = new RateLimitError(
      "API request limit exceeded"
    );

    expect(rateLimitError.toUserMessage()).toBe(
      "Too many requests. Please wait a moment and try again."
    );
  });
});