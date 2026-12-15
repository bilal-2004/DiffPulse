<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Enums\Severity;

/**
 * A problem a check found, before it is saved as a Finding row.
 * Keeping it separate means the checks never touch the database,
 * which makes them simple to test.
 */
final class FindingDraft
{
    public function __construct(
        public readonly string $filePath,
        public readonly ?int $line,          // null = about the whole file
        public readonly Severity $severity,
        public readonly CheckSource $source,
        public readonly string $message,
    ) {}

    /** The columns for Finding::create() (status starts as "pending"). */
    public function toAttributes(): array
    {
        return [
            'file_path' => $this->filePath,
            'line' => $this->line,
            'severity' => $this->severity,
            'source' => $this->source,
            'message' => $this->message,
        ];
    }
}
