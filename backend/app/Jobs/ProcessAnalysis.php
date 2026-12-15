<?php

namespace App\Jobs;

use App\Enums\AnalysisStatus;
use App\Models\Analysis;
use App\Services\Analysis\AnalysisPipeline;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

/**
 * Runs one analysis in the BACKGROUND, so the "Analyze" button answers
 * at once and the frontend can show live progress (F13).
 *
 * The job waits in the "jobs" database table until a queue worker picks
 * it up. Start the worker with:  php artisan queue:work
 * (in tests the queue is "sync", so the job runs straight away).
 */
class ProcessAnalysis implements ShouldQueue
{
    use Queueable;

    /** Run once only: a failed analysis is shown as failed, the user can submit again. */
    public int $tries = 1;

    /** Give up after 15 minutes. */
    public int $timeout = 900; // the AI review can take a few minutes

    public function __construct(public readonly Analysis $analysis) {}

    /** Laravel passes in the pipeline for us (dependency injection). */
    public function handle(AnalysisPipeline $pipeline): void
    {
        $pipeline->run($this->analysis);
    }

    /**
     * Called by Laravel if the job itself dies (for example after the 15 minute limit),
     * so the analysis never stays "in progress" forever.
     */
    public function failed(?Throwable $e): void
    {
        $this->analysis->update([
            'status' => AnalysisStatus::Failed,
            'error_code' => 'SERVER_ERROR',
            'error_message' => 'The analysis took too long or stopped unexpectedly. Please try again.',
            'finished_at' => now(),
        ]);
    }
}
