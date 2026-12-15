<?php

namespace App\Exceptions;

/** GitHub refused because we made too many requests this hour (F10). */
class GitHubRateLimitedException extends ApiException
{
    public function __construct()
    {
        parent::__construct('GitHub is limiting requests right now. Please try again later.');
    }

    public function errorCode(): string
    {
        return 'RATE_LIMITED';
    }

    public function status(): int
    {
        return 429;
    }
}
