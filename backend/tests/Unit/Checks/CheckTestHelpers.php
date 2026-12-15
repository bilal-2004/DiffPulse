<?php

namespace Tests\Unit\Checks;

use App\Services\Checks\FindingDraft;
use App\Services\GitHub\ChangedFile;

/** Small helpers shared by the check tests. */
trait CheckTestHelpers
{
    /** A file whose patch ADDS these lines, starting at line 1. */
    private function fileAdding(string $path, array $lines): ChangedFile
    {
        $patch = '@@ -0,0 +1,'.count($lines)." @@\n+".implode("\n+", $lines);

        return new ChangedFile($path, 'added', count($lines), 0, $patch);
    }

    /** @param  FindingDraft[]  $findings */
    private function lines(array $findings): array
    {
        return array_map(fn (FindingDraft $f) => $f->line, $findings);
    }
}
