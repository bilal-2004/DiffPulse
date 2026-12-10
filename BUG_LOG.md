
# DiffPulse — Bug Log

## BUG-001: Testing Dependency Conflict

- Date: 10 December 2026
- Reported by: Muhammad Bilal Masood
- Module: Frontend
- Category: Dependency Configuration
- Severity: Medium
- Status: Resolved

### Description

The installation of frontend testing dependencies failed
with an npm ERESOLVE error.

### Root Cause

The latest version of @testing-library/jest-dom (8.0.0)
required Vitest 5, while the project was configured
to use Vitest 3.

### Resolution

Pinned @testing-library/jest-dom to version 6.6.3
to maintain compatibility with Vitest 3.

### Verification

Successfully verified the installed versions using npm list:

- Vitest: 3.2.7
- React Testing Library: 16.3.3
- Jest DOM: 6.6.3

### Fix Commit

Pending initial frontend setup commit.
