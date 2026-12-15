# DiffPulse - Bug Log

This log records real faults found while building DiffPulse. Each entry gives the cause, how it was found, the fix, and the commit that contains the fix. BUG-001 to BUG-004 are from the frontend and BUG-005 to BUG-008 are from the backend.

**Note on commits:** Several fixes were made while the feature was being written, so they are inside the feature's commit rather than in a separate "fix" commit. Each commit hash listed below has been checked and contains the fix described.

## BUG-001: Testing Dependency Conflict

- **Date:** 10 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Frontend
- **Category:** Dependency Configuration
- **Severity:** Medium
- **Status:** Resolved

### Description
Installation of frontend testing dependencies failed with an npm ERESOLVE error.

### How It Was Found
Found while running `npm install` for the new testing packages: npm stopped with an ERESOLVE error naming the conflicting packages.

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

## BUG-002: Incorrect Handling of Nonexistent Analysis

- **Reported by:** Muhammad Bilal Masood
- **Module:** PR Analysis
- **Category:** Error Handling
- **Severity:** Medium
- **Status:** Resolved

### Description
Accessing a nonexistent analysis displayed a generic error instead of the custom 404 page.

### How It Was Found
Found during manual testing by opening the address of an analysis that does not exist (`/analyses/99999`).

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

## BUG-003: Large Production JavaScript Chunk

- **Date:** 13 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Production Build
- **Category:** Performance Optimization
- **Severity:** Low
- **Status:** Resolved

### Description
The production build generated a JavaScript chunk of 594.64 KB, exceeding Vite's default warning threshold of 500 KB.

### How It Was Found
Found by running the production build (`npm run build`): Vite printed a warning that one chunk was larger than 500 KB.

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

## BUG-004: Native Dialog Compatibility in Test Environment

- **Date:** 14 December 2026
- **Reported by:** Muhammad Bilal Masood
- **Module:** Automated Component Testing
- **Category:** Test Environment Compatibility
- **Severity:** Low
- **Status:** Resolved

### Description
The simulated browser environment required compatibility support for native HTML dialog methods used by the finding dismissal component.

### How It Was Found
Found when the automated test TC-03 failed in the jsdom test environment because the dialog methods were missing.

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

## BUG-005: Backend Tests Fail to Start on a Fresh Clone

- **Date:** 15 December 2026
- **Reported by:** Ali Ahmed Mansoor
- **Module:** Backend Testing
- **Category:** Test Configuration
- **Severity:** Medium
- **Status:** Resolved

### Description
After cloning the repository and running `php artisan test`, PHPUnit stopped before running any test with the error "Test directory tests/Unit not found".

### How It Was Found
Found when running the backend test suite on a fresh clone of the repository at commit `b20920e`.

### Root Cause
`phpunit.xml` declares a "Unit" test suite in `tests/Unit`, but that folder was empty. Git does not store empty folders, so the folder did not exist in a fresh clone and PHPUnit refused to start.

### Resolution
Added the first unit test, `tests/Unit/GitHubRepositoryUrlTest.php`, which checks how GitHub repository URLs are read. The folder now contains a file, so Git keeps it.

### Verification
`php artisan test` runs both the Unit and Feature suites on a fresh clone, and all tests pass.

### Fix Commit
`da6a95d`

---

## BUG-006: "Too Many Requests" When Adding a Public Repository

- **Date:** 15 December 2026
- **Reported by:** Ali Ahmed Mansoor
- **Module:** Repositories (GitHub integration)
- **Category:** External Service Limit
- **Severity:** High
- **Status:** Resolved

### Description
Adding a public repository such as `https://github.com/bilal-2004/DiffPulse` with the real backend showed "Too many requests. Please wait a moment and try again.", even though the app had barely been used.

### How It Was Found
Found during manual testing with mock mode turned off. The backend log (`backend/storage/logs/laravel.log`) showed a "GitHub rate limit reached" warning with `using_token: false`.

### Root Cause
The backend called the GitHub API without a token. GitHub allows only 60 requests an hour per IP address without a token, and that limit is shared by everyone on the same network, so it was already used up.

### Resolution
- Added an optional `GITHUB_TOKEN` setting, which raises the limit to 5000 requests an hour.
- `GitHubClient` sends the token when it is set, and recognises both the hourly limit (`X-RateLimit-Remaining: 0`) and GitHub's short "slow down" limit (`Retry-After` header).
- The log now records when the limit resets, whether a token was used, and a clear warning when GitHub rejects the token.
- Private-repository and GitHub-unreachable errors are shown under the URL box instead of a vague message.

### Verification
With a token in `backend/.env`, the same repository was added successfully. `RepositoryTest` covers the rate-limit, private-repository and unreachable cases with faked GitHub answers.

### Fix Commits
- `1575ba7` (token support, rate-limit detection, logging and error messages in `GitHubClient` and the exception classes)
- `da6a95d` (`GITHUB_TOKEN` in `.env.example` and `config/services.php`, and the tests)

**Note:** The corrected code was committed together with the feature, so there is no separate commit containing the faulty version.

---

## BUG-007: AI Review Always "Unavailable" (Anthropic\Client Not Found)

- **Date:** 15 December 2026
- **Reported by:** Ali Ahmed Mansoor
- **Module:** AI Review
- **Category:** Dependency Installation / Error Reporting
- **Severity:** High
- **Status:** Resolved

### Description
Every analysis showed "AI review unavailable", even after a valid `ANTHROPIC_API_KEY` was added to `backend/.env`. Pressing Retry AI gave the same result.

### How It Was Found
The screen only showed the general message "The AI review stopped unexpectedly". The backend log showed the real error on every attempt: `AI review crashed: Class "Anthropic\Client" not found`. Checking the `vendor` folder showed that the `anthropic-ai` package was missing.

### Root Cause
Part 5 added the Anthropic PHP SDK (`anthropic-ai/sdk`) to `composer.json` and `composer.lock`, but `composer install` had not been run after the code was pulled, so the library was not installed. The AI code catches every unexpected error so that the rest of the analysis still finishes, which also meant the real cause appeared only in the log, never on the screen.

### Resolution
Ran `composer install` in `backend/` and restarted the queue worker (`php artisan queue:work`). No code change was needed to fix it. As a safeguard, the refactored `AiReviewStep` now writes the full error, including the analysis id and stack trace, to the log, so a similar failure can be found faster.

### Verification
After installing, a new analysis completed with AI status "completed" and AI findings and a summary were saved. `AiReviewTest` and `ClaudeReviewerTest` pass.

### Fix Commit
None. The fix was a setup step (`composer install`), not a code change.
- Dependency declared in: `5ef5d73`
- Clearer error logging added in: `ec2a339`

---

## BUG-008: Long AI Job Could Run Twice

- **Date:** 15 December 2026
- **Reported by:** Ali Ahmed Mansoor
- **Module:** AI Review (background queue)
- **Category:** Configuration
- **Severity:** Medium
- **Status:** Resolved (prevented)

### Description
An AI review can take several minutes, but the queue would treat a job that was still running after 90 seconds as lost and hand it out again. With more than one queue worker running, the same pull request could be reviewed twice, producing duplicate findings and paying for the AI call twice.

### How It Was Found
Found by inspection while checking the local `.env` file for the AI review setup. The analysis job allows up to 900 seconds (`ProcessAnalysis::$timeout`), but `config/queue.php` uses `DB_QUEUE_RETRY_AFTER`, which defaults to 90 seconds and was missing from `.env`. Laravel requires `retry_after` to be longer than the job timeout. The fault was caught before it caused a duplicate review.

### Root Cause
The queue's `retry_after` value (90 seconds) was shorter than the job's timeout (900 seconds).

### Resolution
Set `DB_QUEUE_RETRY_AFTER=960` in `.env.example` (longer than the 900 second timeout) and added the same line to the local `.env`.

### Verification
`php artisan config:show queue.connections.database.retry_after` shows 960, and long AI reviews finish once without being handed to another worker.

### Fix Commit
`5ef5d73`

---

## Bug Summary

| Metric | Count |
|---|---:|
| Total recorded issues | 8 |
| Resolved | 8 |
| Unresolved recorded issues | 0 |
| High severity | 2 |
| Medium severity | 4 |
| Low severity | 2 |
| Frontend issues | 4 |
| Backend issues | 4 |

## Final Verification

| Verification | Result |
|---|---|
| Automated frontend tests | 9/9 Passed |
| Automated backend tests | 127/127 Passed |
| ESLint errors | 0 |
| ESLint warnings | 0 |
| TypeScript compilation | Passed |
| Production build | Passed |

**Note:** These issues were identified during development, manual verification, automated testing and code inspection. Testing-related issues are distinguished from production application defects.
