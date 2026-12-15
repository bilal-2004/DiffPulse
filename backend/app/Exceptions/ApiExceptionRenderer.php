<?php

namespace App\Exceptions;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

/**
 * Turns Laravel's OWN built-in errors (failed validation, missing token,
 * page not found, too many requests, crashes) into our one error shape.
 *
 * Our own ApiException classes render themselves, so they are skipped here.
 * It is registered in bootstrap/app.php and only runs for /api/... URLs.
 */
class ApiExceptionRenderer
{
    public function __invoke(Throwable $e, Request $request): ?JsonResponse
    {
        if (! $request->is('api/*') || $e instanceof ApiException) {
            return null; // null = "let Laravel handle it normally"
        }

        return match (true) {
            $e instanceof ValidationException => ApiErrorResponse::make(
                'VALIDATION_FAILED', 'Please correct the highlighted fields.', 422, $e->errors()
            ),
            $e instanceof AuthenticationException => ApiErrorResponse::make(
                'UNAUTHENTICATED', 'Please log in to continue.', 401
            ),
            $e instanceof AuthorizationException, $e instanceof AccessDeniedHttpException => ApiErrorResponse::make(
                'FORBIDDEN', 'You do not have permission to do this.', 403
            ),
            $e instanceof ModelNotFoundException, $e instanceof NotFoundHttpException => ApiErrorResponse::make(
                'NOT_FOUND', 'The requested item was not found.', 404
            ),
            $e instanceof MethodNotAllowedHttpException => ApiErrorResponse::make(
                'METHOD_NOT_ALLOWED', 'This action is not supported on this address.', 405
            ),
            $e instanceof ThrottleRequestsException => ApiErrorResponse::make(
                'RATE_LIMITED', 'Too many attempts. Please wait a minute and try again.', 429
            ),
            $e instanceof HttpExceptionInterface => ApiErrorResponse::make(
                'HTTP_ERROR', $e->getMessage() ?: 'The request could not be completed.', $e->getStatusCode()
            ),
            // Anything else is a bug. Never show the real error (it can leak file
            // paths or SQL), unless APP_DEBUG=true on a developer's computer.
            default => ApiErrorResponse::make(
                'SERVER_ERROR',
                config('app.debug') ? $e->getMessage() : 'Something went wrong on the server.',
                500
            ),
        };
    }
}
