<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Services\GitHub\ChangedFile;

/**
 * F19: one file with more than 400 changed lines. Severity Low.
 * Very large changes are hard to review properly.
 */
class LargeFileCheck extends RuleCheck
{
    public const MAX_CHANGED_LINES = 400;

    public function source(): CheckSource
    {
        return CheckSource::LargeFile;
    }

    public function inspectFile(ChangedFile $file): array
    {
        $lines = $file->changedLines();

        if ($lines <= self::MAX_CHANGED_LINES) {
            return [];
        }

        return [$this->finding($file->path, null, "This file changes {$lines} lines (more than ".self::MAX_CHANGED_LINES.'). Consider splitting it into smaller pull requests.')];
    }
}
