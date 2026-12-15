<?php

namespace App\Exceptions;

/** Retry AI was asked for when it is not allowed (the AI did not fail, or the changelog is approved). */
class AiRetryNotAllowedException extends ApiException
{
    public function __construct(string $message = 'The AI review can only be retried after it has failed.')
    {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'AI_RETRY_NOT_ALLOWED';
    }

    public function status(): int
    {
        return 409; // 409 = "conflicts with the current state"
    }
}
