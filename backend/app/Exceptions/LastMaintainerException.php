<?php

namespace App\Exceptions;

/**
 * Thrown when someone tries to remove the only Maintainer of a repository (F8).
 * Without a Maintainer nobody could add members or approve changelogs.
 */
class LastMaintainerException extends ApiException
{
    public function __construct()
    {
        parent::__construct('A repository must have at least one Maintainer.');
    }

    public function errorCode(): string
    {
        return 'LAST_MAINTAINER';
    }

    public function status(): int
    {
        return 422;
    }

    /** The frontend's Remove dialog shows the message stored under "member". */
    public function fields(): array
    {
        return ['member' => [$this->getMessage()]];
    }
}
