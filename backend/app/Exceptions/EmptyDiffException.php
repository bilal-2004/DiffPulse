<?php

namespace App\Exceptions;

/** The pull request changes nothing we can check, after skipping noise files (F10, F11). */
class EmptyDiffException extends ApiException
{
    public function __construct(string $message = 'This pull request has no changes we can check (only noise files such as lockfiles or images).')
    {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'EMPTY_DIFF';
    }

    public function status(): int
    {
        return 422;
    }
}
