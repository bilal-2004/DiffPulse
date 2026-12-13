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

## Bug Summary

| Metric | Count |
|---|---:|
| Total recorded issues | 7 |
| Resolved | 7 |
| Unresolved recorded issues | 0 |
| High severity | 0 |
| Medium severity | 3 |
| Low severity | 4 |

**Note:** These issues were identified during frontend development and manual verification. Real backend integration and automated testing remain pending. Additional integration defects will be recorded when encountered.