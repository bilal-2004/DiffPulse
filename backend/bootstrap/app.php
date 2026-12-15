<?php

use App\Exceptions\ApiExceptionRenderer;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // This is an API with no login page, so never redirect a logged-out user.
        // Returning null makes Laravel throw AuthenticationException instead,
        // which ApiExceptionRenderer turns into 401 UNAUTHENTICATED.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Every error from /api/... comes back as { "error": { code, message, fields? } }
        $exceptions->render(new ApiExceptionRenderer);
    })->create();
