<?php

namespace Tests\Unit;

use App\Exceptions\AiUnavailableException;
use App\Services\Ai\ClaudeReviewer;
use App\Services\GitHub\ChangedFile;
use Tests\TestCase;

/**
 * The real reviewer, WITHOUT calling the AI: only what happens with no key,
 * and how the diff is numbered for the AI.
 */
class ClaudeReviewerTest extends TestCase
{
    public function test_without_a_key_it_fails_with_a_clear_message_and_calls_nothing(): void
    {
        config(['services.anthropic.key' => null]);

        $this->expectException(AiUnavailableException::class);
        $this->expectExceptionMessage('add ANTHROPIC_API_KEY to backend/.env');

        (new ClaudeReviewer)->review('Title', [new ChangedFile('a.php', 'modified', 1, 0, "@@ -1 +1 @@\n+x")]);
    }

    public function test_the_diff_is_sent_with_new_file_line_numbers(): void
    {
        $file = new ChangedFile('a.php', 'modified', 1, 1, "@@ -7,2 +7,2 @@\n keep\n-old\n+new");

        $this->assertSame("@@ -7,2 +7,2 @@\n    7   keep\n      - old\n    8 + new", $file->numberedPatch());
    }
}
