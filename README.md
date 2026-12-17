# DiffPulse

**Human-controlled pull request review and changelog platform**

DiffPulse checks a GitHub pull request with predictable rule-based checks and an AI review, then lets **people** accept or dismiss every finding. Only accepted findings reach the review report and the changelog.

*The AI suggests. People decide.*

![Release](https://img.shields.io/badge/release-v1.0-6254B8)
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.2%2B-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Tests](https://img.shields.io/badge/tests-170%20backend%20%7C%209%20frontend%20passing-2EA44F)

</div>

---

## Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone the repository](#1-clone-the-repository)
  - [2. Database](#2-database)
  - [3. Backend](#3-backend)
  - [4. Frontend](#4-frontend)
- [Environment Variables](#environment-variables)
- [Running the Tests](#running-the-tests)
- [Project Structure](#project-structure)
- [API Overview](#api-overview)
- [Bug Log](#bug-log)
- [Team and Contributions](#team-and-contributions)
- [Release](#release)

---

## About the Project

Small software teams lose time on pull request reviews that still miss simple but costly mistakes: an API key pasted into the code, a forgotten `console.log`, a feature with no tests, or one huge change nobody reads properly. Fully automatic AI reviewers catch more, but they are trusted too much: their suggestions can be wrong, and nobody records which ones a person actually checked.

DiffPulse fixes this by combining **rule checks** that behave the same way every time with **AI suggestions** (Anthropic Claude). A person accepts or dismisses each finding, so the team keeps a record of what was decided and why.

This project was built for **SEL-311 Software Construction** (BSE-5, Fall 2026) at **Bahria University Islamabad Campus**, under the supervision of **Engr. Saad Mazhar Khan**.

| Member | Enrollment |
|---|---|
| Ali Ahmed Mansoor | 01-131222-009 |
| Muhammad Bilal Masood | 01-131222-030 |

---

## Features

**Accounts and roles**
- Sign up, log in and log out with token authentication (Laravel Sanctum). Repeated wrong logins are throttled.
- Roles are set **per repository**: the user who adds a repository becomes its **Maintainer**, and other members are **Developers**.

**Repositories and members**
- Add a public GitHub repository by its URL. Private or missing repositories are rejected with a clear message.
- Maintainers add members by email and remove them. A repository always keeps at least one Maintainer.

**Pull request analysis**
- Paste a pull request link. DiffPulse fetches the PR and its changed files from GitHub and skips noise such as lock files, build output and images.
- The analysis runs in a background queue with live progress: queued → fetching → filtering → checking → summarizing → done.
- The same PR commit is never analysed twice: a repeat submission reuses the existing analysis.

**Rule-based checks**

| Check | Finds | Severity |
|---|---|---|
| Secret leak | API keys, tokens, passwords or a real `.env` file in added lines | High |
| Missing tests | Code changes with no test file changed | Medium |
| Debug leftover | `console.log`, `dd()`, `var_dump()`, `print_r()` | Low |
| Large file change | A single file with more than 400 changed lines | Low |

**AI review**
- Claude reviews the diff and returns findings and a short summary of each file.
- PRs under 300 changed lines are reviewed in one pass. Larger PRs are reviewed one file at a time (the 20 largest files), then summarised.
- If the AI fails, the rule findings stay visible and **Retry AI** reruns only the AI step.

**Human triage**
- Every finding is **accepted** or **dismissed**. A dismissal needs a reason of at least 10 characters.
- Developers cannot decide findings on their own pull request, and every decision is final.

**Review report and changelog**
- The review report is built from accepted findings. You can copy it or download it as `.md`.
- The changelog draft is grouped into Added / Changed / Fixed / Removed / Security. The Maintainer can edit it in a Markdown editor with a live preview, then approve it.
- A changelog **cannot be approved while any High finding is still pending**.

---

## Screenshots

| Login | Sign up |
|---|---|
| ![Login page](docs/screenshots/login.png) | ![Sign up page](docs/screenshots/signup.png) |

| Dashboard | Add a repository |
|---|---|
| ![Dashboard](docs/screenshots/home.png) | ![Add a repository](docs/screenshots/add-repository.png) |

| Repository page | Analyzing a pull request |
|---|---|
| ![Repository page](docs/screenshots/repository.png) | ![Analyzing a pull request](docs/screenshots/analyzing.png) |

| Findings | Review report |
|---|---|
| ![Findings tab](docs/screenshots/findings.png) | ![Review report tab](docs/screenshots/review-report.png) |

| Changelog |
|---|
| ![Changelog tab](docs/screenshots/changelog.png) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Axios, react-markdown, lucide-react |
| Backend | PHP 8.2+, Laravel 12, Laravel Sanctum 4, database queue |
| Database | MySQL 8 (SQLite in memory for the tests) |
| External services | GitHub REST API, Anthropic Claude API (official `anthropic-ai/sdk` PHP SDK) |
| Testing | PHPUnit (backend), Vitest and React Testing Library (frontend) |

---

## Architecture

```
┌──────────────────────┐   HTTPS + Bearer token   ┌───────────────────────────────────────────┐
│  React SPA (Vite)    │ ───────────────────────► │  Laravel REST API                         │
│  pages, components,  │ ◄─────────────────────── │  Controllers → Form Requests → Policies   │
│  ApiClient, polling  │        JSON              │            → Services → Eloquent Models   │
└──────────────────────┘                          └───────────────┬───────────────────────────┘
                                                                  │ dispatch
                                                                  ▼
                                                  ┌───────────────────────────────────────────┐
                                                  │  Queue worker: ProcessAnalysis job        │
                                                  │  AnalysisPipeline: fetch → filter →       │
                                                  │  rule checks → AiReviewStep → done        │
                                                  └──────┬──────────────────────┬─────────────┘
                                                         │                      │
                                              GitHubClient            AiReviewer (ClaudeReviewer)
                                                         ▼                      ▼
                                                  GitHub REST API      Anthropic Claude API
                                                         
                                                  MySQL: users, repositories, repository_members,
                                                         analyses, findings, changelogs
```

- **Thin controllers.** Input is validated by Form Requests, permissions are checked by Policies, and the business rules live in Services.
- **Background work.** Submitting a PR queues a job, so the request returns at once while the browser polls for progress.
- **Swappable external services.** GitHub is reached only through `GitHubClient`, and the AI only through the `AiReviewer` interface. The tests use `FakeAiReviewer` and `Http::fake()` instead.
- **One error shape.** Every error is returned as `{ "error": { "code", "message", "fields" } }`. Expected failures are `ApiException` subclasses, and `ApiExceptionRenderer` handles everything else.

---

## Getting Started

### Prerequisites

| Tool | Version |
|---|---|
| PHP | 8.2 or newer, with the `pdo_mysql`, `mbstring`, `openssl` and `curl` extensions |
| Composer | 2.x |
| MySQL | 8.x |
| Node.js | 20 or newer, with npm |
| Git | any recent version |

**Optional:**
- A GitHub personal access token (no scopes needed). It raises the GitHub limit from 60 to 5,000 requests an hour.
- An Anthropic API key, needed for the AI review. Without one, the rule checks still work and the AI step shows as failed with a Retry button.

### 1. Clone the repository

```bash
git clone https://github.com/bilal-2004/DiffPulse.git
cd DiffPulse
```

### 2. Database

Create an empty MySQL database:

```sql
CREATE DATABASE diffpulse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

You can create the tables with Laravel migrations (step 3 below). You can also import the ready-made script at `backend/database/sql/diffpulse.sql` into the `diffpulse` database.

### 3. Backend

```bash
cd backend
composer install
cp .env.example .env          # on Windows: copy .env.example .env
php artisan key:generate
```

Open `backend/.env` and switch the database to MySQL. The example file uses SQLite by default, so remove the `#` in front of the `DB_` lines and set:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=diffpulse
DB_USERNAME=root
DB_PASSWORD=
```

Optionally add `GITHUB_TOKEN` and `ANTHROPIC_API_KEY` (see [Environment Variables](#environment-variables)). Then create the tables and start the API:

```bash
php artisan migrate           # skip if you imported diffpulse.sql
php artisan serve             # API on http://localhost:8000
```

In a **second terminal**, start the queue worker, which runs the analyses:

```bash
cd backend
php artisan queue:work
```

> If you change `.env` later, run `php artisan config:clear` and restart `queue:work`.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev                   # app on http://localhost:5173
```

The frontend reads `frontend/.env.development`, which points it at the backend on `http://localhost:8000`. Open http://localhost:5173, create an account and add a public GitHub repository.

To build for production, run `npm run build`, then `npm run preview` to try the build locally.

---

## Environment Variables

Only the variable names are listed here. Put your own values in `backend/.env`, and **never commit `.env`**.

**Backend (`backend/.env`)**

| Variable | Purpose |
|---|---|
| `APP_KEY` | Laravel encryption key, created by `php artisan key:generate` |
| `APP_URL` | URL of the API (default `http://localhost:8000`) |
| `FRONTEND_URL` | URL of the React app that may call the API (CORS). Separate several URLs with commas |
| `SANCTUM_EXPIRATION_MINUTES` | How long a login token lasts |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Database connection |
| `QUEUE_CONNECTION` | Queue driver (`database`) |
| `DB_QUEUE_RETRY_AFTER` | Seconds before a queued job counts as lost. Keep it above the 900-second job timeout (the example uses 960) |
| `GITHUB_TOKEN` | Optional GitHub personal access token for a higher rate limit |
| `ANTHROPIC_API_KEY` | Anthropic API key for the AI review. Leave it empty to run without AI |
| `AI_MODEL` | Claude model used for the review |
| `AI_EFFORT` | AI effort level |

**Frontend (`frontend/.env.development`)**

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API |
| `VITE_USE_MOCKS` | `true` runs the frontend against built-in mock data with no backend; `false` uses the real API |

---

## Running the Tests

Neither suite needs network access or API keys. GitHub is faked with `Http::fake()`, the AI with `FakeAiReviewer`, and the backend tests use an in-memory SQLite database.

**Backend (PHPUnit): 170 tests, 493 assertions, all passing**

```bash
cd backend
php artisan test
php artisan test --filter=FindingTest      # run one test class
```

**Frontend (Vitest): 9 test files, 9 tests, all passing**

```bash
cd frontend
npm test
npm run test:verbose                       # list every test
```

**Lint and type check (frontend)**

```bash
npm run lint
npm run build                              # runs tsc -b before the Vite build
```

---

## Project Structure

```
DiffPulse/
├── backend/                          Laravel 12 REST API
│   ├── app/
│   │   ├── Enums/                    AiStatus, AnalysisStatus, Role, Severity, ...
│   │   ├── Exceptions/               ApiException and its 15 subclasses, ApiExceptionRenderer
│   │   ├── Http/
│   │   │   ├── Controllers/Api/      Auth, Repository, Member, Analysis, Finding, ReviewReport, Changelog
│   │   │   ├── Requests/             Form Request validation
│   │   │   └── Resources/            JSON resources
│   │   ├── Jobs/                     ProcessAnalysis, RetryAiReview
│   │   ├── Models/                   User, Repository, RepositoryMember, Analysis, Finding, Changelog
│   │   ├── Policies/                 RepositoryPolicy, AnalysisPolicy, FindingPolicy
│   │   ├── Services/
│   │   │   ├── Ai/                   AiReviewer interface, ClaudeReviewer
│   │   │   ├── Analysis/             AnalysisPipeline, AiReviewStep, NoiseFilter
│   │   │   ├── Checks/               RuleCheck and the four rule checks
│   │   │   ├── GitHub/               GitHubClient, PullRequest, ChangedFile
│   │   │   └── Reports/              ReviewReportBuilder, ChangelogDraftBuilder
│   │   └── Support/                  GitHubRepositoryUrl, GitHubPullRequestUrl
│   ├── database/
│   │   ├── migrations/
│   │   └── sql/diffpulse.sql         full MySQL script
│   ├── routes/api.php
│   ├── tests/                        Feature/ and Unit/ (PHPUnit), Fakes/FakeAiReviewer
│   └── .env.example
├── frontend/                         React + TypeScript SPA
│   ├── src/
│   │   ├── api/                      ApiClient, ApiError, mocks
│   │   ├── components/               dialogs, analysis progress and results, tabs, toasts
│   │   ├── context/                  AuthContext
│   │   ├── hooks/                    useAuth, useAnalysisStatus
│   │   ├── pages/                    Login, Register, Dashboard, Repository, Analysis, NotFound
│   │   ├── test/                     Vitest tests
│   │   ├── types/                    models.ts
│   │   └── utils/                    validators, download
│   └── .env.development
├── BUG_LOG.md
└── README.md
```

---

## API Overview

All routes start with `/api`. Every route except register and login needs a `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Accounts |
| GET | `/me` | Current user |
| GET, POST | `/repositories` | List or add repositories |
| GET | `/repositories/{id}` | Repository details |
| GET, POST, DELETE | `/repositories/{id}/members[/{user}]` | Manage members |
| GET, POST | `/repositories/{id}/analyses` | History or submit a PR |
| GET | `/analyses/{id}` | Analysis status and result |
| POST | `/analyses/{id}/retry-ai` | Retry the AI review |
| GET | `/analyses/{id}/findings` | List findings |
| PATCH | `/findings/{id}` | Accept or dismiss a finding |
| GET | `/analyses/{id}/review[/download]` | Review report (JSON or `.md`) |
| GET, PUT | `/analyses/{id}/changelog` | View or edit the changelog |
| POST | `/analyses/{id}/changelog/approve` | Approve the changelog |

---

## Bug Log

The real faults found during development are recorded in [BUG_LOG.md](BUG_LOG.md). Each entry gives the cause, how the fault was found, the fix and its commit.

---

## Team and Contributions

| Member | Role | Main work |
|---|---|---|
| **Ali Ahmed Mansoor** | Backend developer | The complete Laravel backend: database schema, authentication, repositories and roles, PR analysis pipeline, rule checks, AI review and Retry AI, findings, review report, changelog, and the 170 backend tests |
| **Muhammad Bilal Masood** | Frontend developer | The complete React + TypeScript frontend: Aurora UI theme, all screens, API client and mock mode, role-based interface, error handling, and the frontend tests |

Each backend feature was built on its own branch, opened as a pull request and merged into `main` after review.

---

## Release

### v1.0: Final submission (17 December 2026)

The first complete release of DiffPulse, submitted for SEL-311 Software Construction, Assignment 4.

- Full human-controlled review workflow: rule checks, AI review, accept and dismiss with reasons, review report and changelog approval
- Per-repository Maintainer and Developer roles
- Background analysis with live progress, caching by commit and Retry AI
- 170 backend tests and 9 frontend tests, all passing
- MySQL script with the final schema at `backend/database/sql/diffpulse.sql`

---

<div align="center">

Built by Ali Ahmed Mansoor and Muhammad Bilal Masood · Bahria University Islamabad Campus · Fall 2026

</div>



