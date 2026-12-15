<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Services\GitHub\ChangedFile;

/**
 * F18: source files changed but no test file changed. Severity Medium.
 * This needs the whole pull request at once, so it uses inspectPullRequest().
 */
class MissingTestsCheck extends RuleCheck
{
    /** The finding is about the pull request, not one file, so it gets this label. */
    public const WHOLE_PR = '(whole pull request)';

    /** File types that count as program code. */
    private const SOURCE_EXTENSIONS = [
        'php', 'js', 'jsx', 'ts', 'tsx', 'vue', 'py', 'java', 'kt', 'rb', 'go', 'cs', 'c', 'cpp', 'swift', 'rs',
    ];

    public function source(): CheckSource
    {
        return CheckSource::MissingTests;
    }

    public function inspectPullRequest(array $files): array
    {
        $sourceFiles = array_filter($files, fn (ChangedFile $file) => $this->isSource($file));
        $testFiles = array_filter($files, fn (ChangedFile $file) => $this->isTest($file));

        if ($sourceFiles === [] || $testFiles !== []) {
            return []; // nothing to test, or tests were changed: fine
        }

        $count = count($sourceFiles);
        $noun = $count === 1 ? 'source file was' : 'source files were';

        return [$this->finding(self::WHOLE_PR, null, "{$count} {$noun} changed, but no test file was added or changed.")];
    }

    /** Code that is not a test and was not deleted. */
    private function isSource(ChangedFile $file): bool
    {
        $extension = strtolower(pathinfo($file->path, PATHINFO_EXTENSION));

        return in_array($extension, self::SOURCE_EXTENSIONS, true)
            && $file->status !== 'removed'
            && ! $this->isTest($file);
    }

    /** tests/ or __tests__/ folders, or names like UserTest.php, app.test.ts, login.spec.js, test_api.py */
    private function isTest(ChangedFile $file): bool
    {
        $path = strtolower($file->path);
        $name = $file->fileName();

        return (bool) preg_match('#(^|/)(tests?|__tests__|spec)/#', $path)
            || (bool) preg_match('/(test\.php|\.test\.|\.spec\.|_test\.)/', $name)
            || str_starts_with($name, 'test_');
    }
}
