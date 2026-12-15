<?php

namespace App\Exceptions;

/** GitHub has no pull request with this number in this repository (F10). */
class PrNotFoundException extends ApiException
{
    public function __construct(string $message = 'This pull request was not found on GitHub.')
    {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'PR_NOT_FOUND';
    }

    public function status(): int
    {
        return 404;
    }
}
