<?php

namespace App\Exceptions;

/** The pull request link is not valid (F9). */
class InvalidPrUrlException extends ApiException
{
    public function __construct(string $message = 'The link must be a pull request in this repository, like https://github.com/owner/repo/pull/12.')
    {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'INVALID_PR_URL';
    }

    public function status(): int
    {
        return 422;
    }

    /** Shown right under the PR link box on the Analyses tab. */
    public function fields(): array
    {
        return ['pr_url' => [$this->getMessage()]];
    }
}
