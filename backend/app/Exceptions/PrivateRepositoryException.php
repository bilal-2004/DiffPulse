<?php

namespace App\Exceptions;

/** The repository is private or does not exist on GitHub (F5, F10). */
class PrivateRepositoryException extends ApiException
{
    /**
     * @param  string  $field  the form field the message belongs under, so the
     *                         frontend shows it right below that input
     */
    public function __construct(private readonly string $field = 'url')
    {
        parent::__construct('This repository is private or does not exist on GitHub.');
    }

    /** Shown under the URL input, e.g. { "url": ["This repository is private..."] } */
    public function fields(): array
    {
        return [$this->field => [$this->getMessage()]];
    }

    public function errorCode(): string
    {
        return 'PRIVATE_REPOSITORY';
    }

    public function status(): int
    {
        return 422;
    }
}
