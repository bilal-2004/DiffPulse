<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;

/**
 * Builds the one JSON error shape the frontend expects, in one place:
 *   { "error": { "code": "...", "message": "...", "fields": {...} } }
 *
 * "fields" is only included when there are field errors.
 */
class ApiErrorResponse
{
    /**
     * @param  array<string, array<int, string>>  $fields
     */
    public static function make(string $code, string $message, int $status, array $fields = []): JsonResponse
    {
        $error = ['code' => $code, 'message' => $message];

        if ($fields !== []) {
            $error['fields'] = $fields;
        }

        return response()->json(['error' => $error], $status);
    }
}
