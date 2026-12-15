<?php

namespace Tests\Unit\Checks;

use App\Enums\Severity;
use App\Services\Checks\DebugLeftoverCheck;
use PHPUnit\Framework\TestCase;

/** F17 debug leftover check. */
class DebugLeftoverCheckTest extends TestCase
{
    use CheckTestHelpers;

    public function test_each_kind_of_debug_statement_is_found_as_low(): void
    {
        $findings = (new DebugLeftoverCheck)->inspectFile($this->fileAdding('src/app.php', [
            'console.log("here");',   // 1
            'dd($user);',             // 2
            'var_dump($order);',      // 3
            'print_r($items);',       // 4
            '$total = add(1, 2);',    // 5: add( is not dd(
        ]));

        $this->assertSame([1, 2, 3, 4], $this->lines($findings));
        $this->assertSame(Severity::Low, $findings[0]->severity);
    }

    public function test_commented_out_debug_statements_are_ignored(): void
    {
        $findings = (new DebugLeftoverCheck)->inspectFile($this->fileAdding('src/app.js', [
            '// console.log("old");',
            '# var_dump($x);',
        ]));

        $this->assertSame([], $findings);
    }
}
