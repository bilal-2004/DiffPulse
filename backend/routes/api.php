<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\RepositoryController;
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

    // Next parts (members, analyses, findings, changelog) will be added here.
});
