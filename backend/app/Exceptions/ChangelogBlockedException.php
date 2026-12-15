<?php

namespace App\Exceptions;

/**
 * Approving is not possible right now (F24), for example because High
 * findings are still pending. The Changelog tab shows the message stored
 * under "changelog".
 */
class ChangelogBlockedException extends ApiException
{
    public function errorCode(): string
    {
        return 'CHANGELOG_BLOCKED';
    }

    public function status(): int
    {
        return 422;
    }

    public function fields(): array
    {
        return ['changelog' => [$this->getMessage()]];
    }
}
