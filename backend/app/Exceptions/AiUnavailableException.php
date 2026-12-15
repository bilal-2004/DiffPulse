<?php

namespace App\Exceptions;

/** The AI review could not run or gave no usable answer (F20). The rule findings are not affected. */
class AiUnavailableException extends ApiException
{
    public function __construct(string $message = 'The AI review is temporarily unavailable. Please try again.')
    {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'AI_UNAVAILABLE';
    }

    public function status(): int
    {
        return 503;
    }
}
