<?php

use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChangelogController;
use App\Http\Controllers\Api\FindingController;
use App\Http\Controllers\Api\MemberController;
use App\Http\Controllers\Api\RepositoryController;
use App\Http\Controllers\Api\ReviewReportController;
use Illuminate\Support\Facades\Route;

/*
| API routes. Laravel adds "/api" in front of every path in this file,
| so 'auth/login' below is reached at  POST /api/auth/login
*/

// ---- Public: no token needed ----
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);

    // "throttle:login" = at most 5 tries per minute for the same email + IP
    // (the limit itself is defined in AppServiceProvider)
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
});

// ---- Protected: a valid "Authorization: Bearer <token>" header is required (F3) ----
// Without one, the API answers 401 UNAUTHENTICATED and the frontend goes to /login.
Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);

    // Repositories (F4, F5, F6):
    //   GET  /api/repositories        list my repositories (dashboard)
    //   POST /api/repositories        add a repository by URL
    //   GET  /api/repositories/{id}   one repository's details
    Route::apiResource('repositories', RepositoryController::class)->only(['index', 'store', 'show']);

    // Members (F7, F8):
    //   GET    /api/repositories/{id}/members            list members (any member)
    //   POST   /api/repositories/{id}/members            add a member by email (Maintainer)
    //   DELETE /api/repositories/{id}/members/{userId}   remove a member (Maintainer)
    Route::get('repositories/{repository}/members', [MemberController::class, 'index']);
    Route::post('repositories/{repository}/members', [MemberController::class, 'store']);
    Route::delete('repositories/{repository}/members/{user}', [MemberController::class, 'destroy']);

    // Analyses (F9, F13, F15):
    //   GET  /api/repositories/{id}/analyses   history, newest first (any member)
    //   POST /api/repositories/{id}/analyses   submit a PR link (any member)
    //   GET  /api/analyses/{id}                one analysis; polled every 2 seconds for progress
    Route::get('repositories/{repository}/analyses', [AnalysisController::class, 'index']);
    Route::post('repositories/{repository}/analyses', [AnalysisController::class, 'store']);
    Route::get('analyses/{analysis}', [AnalysisController::class, 'show']);

    // AI review (F20):
    //   POST /api/analyses/{id}/retry-ai   run only the AI review again after it failed
    Route::post('analyses/{analysis}/retry-ai', [AnalysisController::class, 'retryAi']);

    // Findings (F21):
    //   GET   /api/analyses/{id}/findings   the findings of a finished analysis (any member)
    //   PATCH /api/findings/{id}            accept or dismiss { decision, reason? }
    Route::get('analyses/{analysis}/findings', [FindingController::class, 'index']);
    Route::patch('findings/{finding}', [FindingController::class, 'update']);

    // Review report (F22):
    //   GET /api/analyses/{id}/review            { markdown_body }
    //   GET /api/analyses/{id}/review/download   the same report as a .md file
    Route::get('analyses/{analysis}/review', [ReviewReportController::class, 'show']);
    Route::get('analyses/{analysis}/review/download', [ReviewReportController::class, 'download']);

    // Changelog (F23, F24):
    //   GET  /api/analyses/{id}/changelog           the grouped draft (any member)
    //   PUT  /api/analyses/{id}/changelog           save edits { markdown_body } (Maintainer)
    //   POST /api/analyses/{id}/changelog/approve   approve; then it is read-only (Maintainer)
    Route::get('analyses/{analysis}/changelog', [ChangelogController::class, 'show']);
    Route::put('analyses/{analysis}/changelog', [ChangelogController::class, 'update']);
    Route::post('analyses/{analysis}/changelog/approve', [ChangelogController::class, 'approve']);
});
