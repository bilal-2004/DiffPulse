# DiffPulse - Bug Log

## BUG-001: Testing Dependency Conflict

- **Date:** 10 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Frontend
- **Category:** Dependency Configuration
- **Severity:** Medium
- **Status:** Resolved

### Description
Installation of frontend testing dependencies failed with an npm ERESOLVE error.

### Root Cause
The installed dependency requirements for Jest DOM 8.0.0 conflicted with Vitest 3.

### Resolution
Pinned @testing-library/jest-dom to version 6.6.3.

### Verification
Successfully verified installed dependency versions:
- Vitest: 3.2.7
- React Testing Library: 16.3.3
- Jest DOM: 6.6.3

### Fix Commit
`184d3a7`

---

## BUG-002: Unsupported Icon Import

- **Reported by:** Muhammad Bilal Masood
- **Module:** Repository Dashboard
- **Category:** Dependency Compatibility
- **Severity:** Medium
- **Status:** Resolved

### Description
The frontend encountered an import error involving the Github icon from lucide-react.

### Root Cause
The requested icon export was unavailable in the installed package.

### Resolution
Replaced the unsupported icon import with GitBranch while retaining the correct GitHub labels in the interface.

### Verification
The dashboard rendered successfully without the icon import error.

### Fix Commit
`63ad76d`

---

## BUG-003: Incorrect Handling of Nonexistent Analysis

- **Reported by:** Muhammad Bilal Masood
- **Module:** PR Analysis
- **Category:** Error Handling
- **Severity:** Medium
- **Status:** Resolved

### Description
Accessing a nonexistent analysis displayed a generic error instead of the custom 404 page.

### Root Cause
The analysis status hook did not expose the API error code required to distinguish missing resources from other failures.

### Resolution
Added error-code handling to the analysis status hook and integrated the custom NotFound page.

### Verification
Accessing `/analyses/99999` displayed the custom 404 page.

### Fix Commits
- `5f9d90c`
- `808e26f`

---

## BUG-004: React Router Compatibility Warnings

- **Date:** 13 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Application Routing
- **Category:** Compatibility
- **Severity:** Low
- **Status:** Resolved

### Description
The browser console displayed React Router v7 future compatibility warnings.

### Root Cause
The recommended future compatibility flags were not enabled.

### Resolution
Enabled the v7_startTransition and v7_relativeSplatPath flags in BrowserRouter.

### Verification
The compatibility warnings no longer appeared in the browser console.

### Fix Commit
`808e26f`

---

## BUG-005: Missing Application Favicon

- **Date:** 13 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Application Branding
- **Category:** Missing Resource
- **Severity:** Low
- **Status:** Resolved

### Description
The browser requested a missing favicon resource, resulting in a 404 error.

### Root Cause
A valid application favicon was not configured.

### Resolution
Created a custom DiffPulse SVG favicon and referenced it in index.html.

### Verification
The custom favicon appeared in the browser tab.

### Fix Commit
`7e801d2`

---

## BUG-006: ESLint Regular Expression Errors

- **Date:** 13 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Mock Services and Download Utilities
- **Category:** Code Quality
- **Severity:** Low
- **Status:** Resolved

### Description
ESLint reported two errors:
- Unnecessary escape character in mocks.ts.
- Unexpected control characters in a regular expression in download.ts.

### Root Cause
Regular expression implementations violated the no-useless-escape and no-control-regex ESLint rules.

### Resolution
Removed the unnecessary escape character and replaced control-character regex matching with character-code validation.

### Verification
Executed npm run lint successfully with zero errors and zero warnings.

### Fix Commits
- `de9073a`
- `d9beb52`

---

## BUG-007: Large Production JavaScript Chunk

- **Date:** 13 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Production Build
- **Category:** Performance Optimization
- **Severity:** Low
- **Status:** Resolved

### Description
The production build generated a JavaScript chunk of 594.64 KB, exceeding Vite's default warning threshold of 500 KB.

### Root Cause
Application code and major dependencies were bundled into a single large JavaScript chunk.

### Resolution
Configured Rollup manualChunks to separate React, Markdown, icons and API dependencies.

### Verification
- Previous largest chunk: 594.64 KB
- Optimized largest chunk: 180.36 KB
- Largest chunk reduction: 69.7%
- Production build errors: 0
- Production build warnings: 0
- Production preview page loaded successfully.

### Fix Commit
`7e801d2`

---

## BUG-008: Incorrect Validation Test Property

- **Date:** 14 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Automated PR Validation Testing
- **Category:** Test Implementation
- **Severity:** Low
- **Status:** Resolved

### Description
The initial PR URL validation test referenced an incorrect property in the validation result.

### Root Cause
The test referenced the valid property, whereas the actual ValidationResult interface defines isValid.

### Resolution
Updated the test assertions to use the isValid property without modifying the production validation utility.

### Verification
TC-01 successfully verified valid GitHub PR URLs, non-GitHub URLs and URLs without a PR number.

### Fix Commit
`439267f`

---

## BUG-009: Native Dialog Compatibility in Test Environment

- **Date:** 14 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Automated Component Testing
- **Category:** Test Environment Compatibility
- **Severity:** Low
- **Status:** Resolved

### Description
The simulated browser environment required compatibility support for native HTML dialog methods used by the finding dismissal component.

### Root Cause
The jsdom environment does not provide complete native dialog functionality.

### Resolution
Added conditional implementations of HTMLDialogElement.showModal() and HTMLDialogElement.close() in the shared test setup.

The compatibility changes are restricted to the automated testing environment.

### Verification
TC-03 successfully verified that finding dismissal remains disabled until a valid reason is provided.

### Fix Commit
`7b45d31`

---

## BUG-010: Unsupported Testing Library Query Option

- **Date:** 14 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Automated Changelog Testing
- **Category:** TypeScript Compatibility
- **Severity:** Low
- **Status:** Resolved

### Description
The changelog approval test encountered a TypeScript TS2769 error when locating the approval button.

### Root Cause
The getByRole-compatible query options do not support the exact property used in the initial test implementation.

### Resolution
Replaced the unsupported exact option with an anchored regular expression matching the Approve button's accessible name.

### Verification
TC-04 successfully verified that approval is disabled and the blocking reason is displayed.

TypeScript compilation and the production build completed successfully.

### Fix Commit
`439267f`

---

## BUG-011: Unused Parameter in Markdown Download Test

- **Date:** 14 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Automated Review Report Testing
- **Category:** Code Quality
- **Severity:** Low
- **Status:** Resolved

### Description
ESLint reported an unused parameter error in ReviewReportTab.test.tsx at line 63.

### Root Cause
The mocked createObjectURL function declared a Blob parameter named _blob without using it inside the function.

The declaration violated the @typescript-eslint/no-unused-vars rule.

### Resolution
Replaced the function implementation with a typed Vitest mock and mockReturnValue.

This preserved the Blob parameter type and allowed the generated file content to be inspected without declaring an unused parameter.

### Verification
- ESLint errors: 0
- ESLint warnings: 0
- TC-09: Passed
- Total automated tests passed: 9 out of 9
- Production build: Successful
- Production build time: 11.11 seconds

### Fix Commit
`439267f`

---

## Bug Summary

| Metric | Count |
|---|---:|
| Total recorded issues | 11 |
| Resolved | 11 |
| Unresolved recorded issues | 0 |
| High severity | 0 |
| Medium severity | 3 |
| Low severity | 8 |
| Frontend development issues | 7 |
| Additional automated testing issues | 4 |

## Final Verification

| Verification | Result |
|---|---|
| Automated frontend tests | 9/9 Passed |
| Test success rate | 100% |
| ESLint errors | 0 |
| ESLint warnings | 0 |
| TypeScript compilation | Passed |
| Production build | Passed |

**Note:** These issues were identified during frontend development, manual verification and automated testing. Testing-related issues are distinguished from production application defects.

All recorded issues have been resolved. Automated frontend tests use mocked API responses and simulated browser functionality. Real backend integration and end-to-end testing remain pending. Additional integration defects will be documented when encountered.