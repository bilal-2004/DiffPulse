<?php

namespace App\Enums;

/**
 * How the PR is processed (F12):
 * under 300 changed lines -> single pass, 300 or more -> file by file.
 */
enum AnalysisStrategy: string
{
    case SinglePass = 'single_pass';
    case MapReduce = 'map_reduce';

    /** The line count at which we switch to file-by-file processing. */
    public const LINE_THRESHOLD = 300;

    public static function forChangedLines(int $changedLines): self
    {
        return $changedLines < self::LINE_THRESHOLD ? self::SinglePass : self::MapReduce;
    }
}
