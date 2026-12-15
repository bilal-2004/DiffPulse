import { describe, it, expect } from "vitest";
import { validatePullRequestUrl } from "../utils/validators";

describe("TC-01: Pull Request URL Validation", () => {
  it("accepts valid GitHub PR links and rejects invalid links", () => {
    // Valid GitHub pull request
    expect(
      validatePullRequestUrl(
        "https://github.com/bilal-2004/DiffPulse/pull/12"
      ).isValid
    ).toBe(true);

    // Non-GitHub link
    expect(
      validatePullRequestUrl(
        "https://gitlab.com/bilal-2004/DiffPulse/pull/12"
      ).isValid
    ).toBe(false);

    // Missing pull request number
    expect(
      validatePullRequestUrl(
        "https://github.com/bilal-2004/DiffPulse/pull/"
      ).isValid
    ).toBe(false);
  });
});