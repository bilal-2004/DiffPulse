<?php

namespace App\Exceptions;

/** An approved changelog is read-only: it cannot be edited or approved again (F24). */
class ChangelogApprovedException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This changelog has already been approved and can no longer be changed.');
    }

    public function errorCode(): string
    {
        return 'CHANGELOG_APPROVED';
    }

    public function status(): int
    {
        return 409;
    }

    public function fields(): array
    {
        return ['changelog' => [$this->getMessage()]];
    }
}
