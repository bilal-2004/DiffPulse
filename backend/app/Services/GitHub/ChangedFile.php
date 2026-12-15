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

    /**
     * The lines this PR ADDS, keyed by their line number in the new file.
     * Checks only look at added lines: a secret that was removed is good news.
     *
     * A patch looks like this:
     *
     *   @@ -10,3 +10,4 @@        <- "the new part starts at line 10"
     *    unchanged line          <- starts with a space: line 10
     *   -removed line            <- starts with "-": not in the new file
     *   +added line              <- starts with "+": line 11, this one is returned
     *
     * @return array<int, string> e.g. [11 => 'added line']
     */
    public function addedLines(): array
    {
        $added = [];
        $lineNumber = 0;

        foreach (preg_split('/\r\n|\n/', (string) $this->patch) as $line) {
            if (preg_match('/^@@ -\d+(?:,\d+)? \+(\d+)/', $line, $match)) {
                $lineNumber = (int) $match[1]; // a new section ("hunk") starts here
            } elseif (str_starts_with($line, '+')) {
                $added[$lineNumber] = substr($line, 1);
                $lineNumber++;
            } elseif (str_starts_with($line, ' ')) {
                $lineNumber++; // unchanged line, still part of the new file
            }
            // lines starting with "-" (removed) or "\" (no newline note) are skipped
        }

        return $added;
    }

    /**
     * The patch with each line's number in the NEW file written in front,
     * so the AI can say exactly which line it means:
     *
     *   @@ -10,3 +10,4 @@
     *     10   unchanged line
     *          - removed line
     *     11 + added line
     */
    public function numberedPatch(): string
    {
        $out = [];
        $lineNumber = 0;

        foreach (preg_split('/\r\n|\n/', (string) $this->patch) as $line) {
            if (preg_match('/^@@ -\d+(?:,\d+)? \+(\d+)/', $line, $match)) {
                $lineNumber = (int) $match[1];
                $out[] = $line;
            } elseif (str_starts_with($line, '+')) {
                $out[] = sprintf('%5d + %s', $lineNumber++, substr($line, 1));
            } elseif (str_starts_with($line, ' ')) {
                $out[] = sprintf('%5d   %s', $lineNumber++, substr($line, 1));
            } elseif (str_starts_with($line, '-')) {
                $out[] = '      - '.substr($line, 1);
            }
        }

        return implode("\n", $out);
    }
}
