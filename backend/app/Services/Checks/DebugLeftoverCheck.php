<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Services\GitHub\ChangedFile;

/**
 * F17: debug statements left in the code: console.log, dd(), var_dump, print_r. Severity Low.
 */
class DebugLeftoverCheck extends RuleCheck
{
    /** What it looks like => pattern. "\b" means "start of a word", so add( does not match dd(. */
    private const PATTERNS = [
        'console.log' => '/\bconsole\.(log|debug|trace)\s*\(/',
        'dd()' => '/\bdd\s*\(/',
        'var_dump()' => '/\bvar_dump\s*\(/',
        'print_r()' => '/\bprint_r\s*\(/',
        'debugger' => '/^\s*debugger\s*;?\s*$/',
    ];

    public function source(): CheckSource
    {
        return CheckSource::DebugLeftover;
    }

    public function inspectFile(ChangedFile $file): array
    {
        $findings = [];

        foreach ($file->addedLines() as $lineNumber => $text) {
            if ($this->isComment($text)) {
                continue; // a debug call that is commented out does nothing
            }

            foreach (self::PATTERNS as $name => $pattern) {
                if (preg_match($pattern, $text)) {
                    $findings[] = $this->finding($file->path, $lineNumber, "Debug statement {$name} left in the code. Remove it before merging.");
                    break; // one finding per line is enough
                }
            }
        }

        return $findings;
    }

    private function isComment(string $text): bool
    {
        $text = ltrim($text);

        return str_starts_with($text, '//') || str_starts_with($text, '#') || str_starts_with($text, '*') || str_starts_with($text, '/*');
    }
}
