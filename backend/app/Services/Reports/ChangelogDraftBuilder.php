<?php

namespace App\Services\Reports;

use App\Enums\CheckSource;
use App\Enums\FindingStatus;
use App\Models\Analysis;
use App\Models\Finding;
use App\Support\MarkdownText;

/**
 * Writes the first draft of the changelog (F23), grouped as
 * Added, Changed, Fixed, Removed and Security. A Maintainer edits it
 * before approving, so the draft only has to be a good starting point.
 *
 *   Added    files the PR created
 *   Changed  files the PR modified or renamed
 *   Fixed    the PR title, when it says it fixes something, and changed
 *            files whose AI summary talks about a fix
 *   Removed  files the PR deleted
 *   Security accepted security findings (secret leaks, AI security issues)
 */
class ChangelogDraftBuilder
{
    public const SECTIONS = ['Added', 'Changed', 'Fixed', 'Removed', 'Security'];

    private const FIX_WORDS = '/\b(fix|fixes|fixed|bug|bugs|resolve|resolves|resolved|patch)\b/i';

    public function build(Analysis $analysis): string
    {
        $analysis->loadMissing('findings');

        $sections = array_fill_keys(self::SECTIONS, []);
        $fileSummaries = $this->fileSummaries($analysis->summary);
        $title = $analysis->pr_title ?? "Pull request #{$analysis->pr_number}";

        if (preg_match(self::FIX_WORDS, $title)) {
            $sections['Fixed'][] = MarkdownText::plain($title);
        }

        foreach ($analysis->changed_files ?? [] as $file) {
            $summary = $fileSummaries[$file['path']] ?? null;
            $section = $this->sectionFor($file['status'], $summary);
            $sections[$section][] = $this->fileEntry($file['path'], $summary);
        }

        foreach ($this->securityFindings($analysis) as $finding) {
            $sections['Security'][] = MarkdownText::plain($finding->message).' in '.$this->code($finding->file_path);
        }

        return $this->render($analysis, $title, $sections);
    }

    /** Which section a file goes in, from GitHub's status and its AI summary. */
    private function sectionFor(string $status, ?string $summary): string
    {
        return match (true) {
            $status === 'added' => 'Added',
            $status === 'removed' => 'Removed',
            $summary !== null && preg_match(self::FIX_WORDS, $summary) === 1 => 'Fixed',
            default => 'Changed',
        };
    }

    private function fileEntry(string $path, ?string $summary): string
    {
        return $summary === null
            ? $this->code($path)
            : $this->code($path).': '.MarkdownText::plain($summary);
    }

    /** @return iterable<Finding> */
    private function securityFindings(Analysis $analysis): iterable
    {
        return $analysis->findings
            ->where('status', FindingStatus::Accepted)
            ->filter(fn (Finding $f) => $f->source === CheckSource::SecretLeak
                || ($f->source === CheckSource::AiReview && str_starts_with($f->message, '[security]')))
            ->sortBy('id');
    }

    /**
     * Reads the per-file lines that Part 5 writes into the AI summary:
     *   - `src/a.php`: what changed in this file
     *
     * @return array<string, string> path => summary
     */
    private function fileSummaries(?string $summary): array
    {
        preg_match_all('/^- `([^`]+)`: (.+)$/m', (string) $summary, $matches, PREG_SET_ORDER);

        $result = [];
        foreach ($matches as [, $path, $text]) {
            $result[$path] = trim($text);
        }

        return $result;
    }

    /** @param array<string, string[]> $sections */
    private function render(Analysis $analysis, string $title, array $sections): string
    {
        $lines = ["# Changelog: PR #{$analysis->pr_number}", '', MarkdownText::plain($title), ''];

        foreach ($sections as $name => $entries) {
            $lines[] = "## {$name}";
            $lines[] = '';

            if ($entries === []) {
                $lines[] = '- Nothing in this pull request.';
            }
            foreach ($entries as $entry) {
                $lines[] = "- {$entry}";
            }
            $lines[] = '';
        }

        return implode("\n", $lines);
    }

    /** A file path shown as `code`. Backticks inside the name are removed so they can't break out. */
    private function code(string $path): string
    {
        return '`'.str_replace('`', '', $path).'`';
    }
}
