<?php

namespace App\Enums;

/**
 * The stages an analysis moves through (F13 live progress).
 * The frontend shows these as a stepper: Queued -> Fetching -> Filtering
 * -> Checking -> Summarizing -> Done (or Failed at any point).
 */
enum AnalysisStatus: string
{
    case Queued = 'queued';
    case Fetching = 'fetching';
    case Filtering = 'filtering';
    case Checking = 'checking';
    case Summarizing = 'summarizing';
    case Done = 'done';
    case Failed = 'failed';

    /** True when the analysis has stopped and will not change any more. */
    public function isFinished(): bool
    {
        return $this === self::Done || $this === self::Failed;
    }
}
