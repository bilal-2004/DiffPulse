<?php

namespace Tests\Unit;

use App\Services\GitHub\ChangedFile;
use PHPUnit\Framework\TestCase;

/** Unit tests for reading the added lines out of a GitHub patch. */
class ChangedFileTest extends TestCase
{
    public function test_added_lines_are_returned_with_their_line_numbers_in_the_new_file(): void
    {
        $patch = implode("\n", [
            '@@ -10,3 +10,4 @@ class User',
            ' unchanged line',   // line 10
            '-removed line',     // not in the new file
            '+first added',      // line 11
            '+second added',     // line 12
            ' another unchanged', // line 13
            '@@ -40,1 +41,2 @@',
            ' context',          // line 41
            '+third added',      // line 42
            '\ No newline at end of file',
        ]);

        $file = new ChangedFile('app/User.php', 'modified', 3, 1, $patch);

        $this->assertSame([11 => 'first added', 12 => 'second added', 42 => 'third added'], $file->addedLines());
    }

    public function test_a_file_without_a_patch_has_no_added_lines(): void
    {
        $this->assertSame([], (new ChangedFile('logo.png', 'added', 0, 0, null))->addedLines());
    }
}
