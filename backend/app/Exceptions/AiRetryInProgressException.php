<?php

namespace App\Exceptions;

/** The AI review is already running, so a second retry would do the same work twice. */
class AiRetryInProgressException extends ApiException
{
    public function __construct()
    {
        parent::__construct('The AI review is already running. Please wait for it to finish.');
    }

    public function errorCode(): string
    {
        return 'AI_RETRY_IN_PROGRESS';
    }

    public function status(): int
    {
        return 409;
    }
}
