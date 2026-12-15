<?php

namespace App\Exceptions;

/** GitHub could not be reached or answered with an unexpected error. */
class GitHubUnavailableException extends ApiException
{
    /**
     * @param  string  $field  the form field the message belongs under, so the
     *                         frontend shows it right below that input
     */
    public function __construct(private readonly string $field = 'url')
    {
        parent::__construct('GitHub could not be reached. Please try again in a moment.');
    }

    /** Shown under the URL input, e.g. { "url": ["This repository is private..."] } */
    public function fields(): array
    {
        return [$this->field => [$this->getMessage()]];
    }

    public function errorCode(): string
    {
        return 'GITHUB_UNAVAILABLE';
    }

    public function status(): int
    {
        return 502; // 502 = "a server we depend on failed"
    }
}
