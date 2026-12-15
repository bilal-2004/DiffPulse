<?php

namespace Tests\Unit\Checks;

use App\Enums\Severity;
use App\Services\Checks\LargeFileCheck;
use App\Services\GitHub\ChangedFile;
use PHPUnit\Framework\TestCase;

/** F19 large file check: more than 400 changed lines. */
class LargeFileCheckTest extends TestCase
{
    public function test_a_file_with_more_than_400_changed_lines_is_flagged_as_low(): void
    {
        $findings = (new LargeFileCheck)->inspectFile(new ChangedFile('src/big.php', 'modified', 300, 101, null));

        $this->assertCount(1, $findings);
        $this->assertNull($findings[0]->line);
        $this->assertSame(Severity::Low, $findings[0]->severity);
        $this->assertStringContainsString('401 lines', $findings[0]->message);
    }

    public function test_exactly_400_changed_lines_is_fine(): void
    {
        $this->assertSame([], (new LargeFileCheck)->inspectFile(new ChangedFile('src/ok.php', 'modified', 400, 0, null)));
    }
}
