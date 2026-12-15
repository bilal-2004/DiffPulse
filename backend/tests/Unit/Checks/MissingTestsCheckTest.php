<?php

namespace Tests\Unit\Checks;

use App\Enums\Severity;
use App\Services\Checks\MissingTestsCheck;
use App\Services\GitHub\ChangedFile;
use PHPUnit\Framework\TestCase;

/** F18 missing tests check. */
class MissingTestsCheckTest extends TestCase
{
    private function file(string $path, string $status = 'modified'): ChangedFile
    {
        return new ChangedFile($path, $status, 5, 0, '@@ -1 +1 @@');
    }

    public function test_source_changes_without_tests_give_one_medium_finding(): void
    {
        $findings = (new MissingTestsCheck)->inspectPullRequest([
            $this->file('app/Services/Cart.php'),
            $this->file('src/cart.ts'),
            $this->file('README.md'), // not source code
        ]);

        $this->assertCount(1, $findings);
        $this->assertSame(Severity::Medium, $findings[0]->severity);
        $this->assertSame(MissingTestsCheck::WHOLE_PR, $findings[0]->filePath);
        $this->assertSame('2 source files were changed, but no test file was added or changed.', $findings[0]->message);
    }

    public function test_no_finding_when_a_test_file_is_changed_too(): void
    {
        foreach (['tests/Feature/CartTest.php', 'src/cart.test.ts', 'src/__tests__/cart.js', 'test_cart.py'] as $testPath) {
            $findings = (new MissingTestsCheck)->inspectPullRequest([$this->file('app/Cart.php'), $this->file($testPath)]);
            $this->assertSame([], $findings, "{$testPath} should count as a test");
        }
    }

    public function test_no_finding_when_no_source_code_changed(): void
    {
        $this->assertSame([], (new MissingTestsCheck)->inspectPullRequest([
            $this->file('README.md'),
            $this->file('app/Old.php', 'removed'), // deleting code needs no new test
        ]));
    }
}
