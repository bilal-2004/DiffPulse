<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/**
 * The parent class for every error DiffPulse sends back on purpose.
 *
 * Every API error must have the same JSON shape (from the brief):
 *   { "error": { "code": "...", "message": "...", "fields": {...} } }
 *
 * Each child class only says WHICH code and HTTP status it uses, by
 * overriding errorCode() and status(). render() is written once, here,
 * and works for all of them. This is inheritance plus polymorphism:
 * Laravel calls render() without knowing which child class it has.
 */
abstract class ApiException extends Exception
{
    /** The machine-readable code the frontend switches on, e.g. "UNAUTHENTICATED". */
    abstract public function errorCode(): string;

    /** The HTTP status code, e.g. 401. */
    abstract public function status(): int;

    /**
     * Field errors, e.g. ['email' => ['This email is already registered.']].
     * Most errors have none, so the default is an empty list.
     *
     * @return array<string, array<int, string>>
     */
    public function fields(): array
    {
        return [];
    }

    /** Laravel calls this automatically when the exception is thrown. */
    public function render(): JsonResponse
    {
        return ApiErrorResponse::make($this->errorCode(), $this->getMessage(), $this->status(), $this->fields());
    }
}
