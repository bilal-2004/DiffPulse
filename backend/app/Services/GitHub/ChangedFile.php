<?php

namespace App\Services\GitHub;

/**
 * One file changed by a pull request, as GitHub describes it (F10).
 */
final class ChangedFile
{
    public function __construct(
        public readonly string $path,       // e.g. "src/app.js"
        public readonly string $status,     // added, modified, removed, renamed ...
        public readonly int $additions,
        public readonly int $deletions,
        public readonly ?string $patch,     // the changed lines (the "diff"); null for binary or huge files
    ) {}

    /** Builds one from an item of GitHub's "list pull request files" answer. */
    public static function fromGitHub(array $item): self
    {
        return new self(
            path: $item['filename'],
            status: $item['status'] ?? 'modified',
            additions: (int) ($item['additions'] ?? 0),
            deletions: (int) ($item['deletions'] ?? 0),
            patch: $item['patch'] ?? null,
        );
    }

    /** Added plus removed lines: used for the strategy (F12) and the large file check (F19). */
    public function changedLines(): int
    {
        return $this->additions + $this->deletions;
    }

    /** Lowercase file name without folders, e.g. "package-lock.json". */
    public function fileName(): string
    {
        return strtolower(basename($this->path));
    }
}
