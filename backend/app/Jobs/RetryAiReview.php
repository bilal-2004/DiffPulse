<?php

namespace App\Jobs;

use App\Enums\AiStatus;
use App\Exceptions\ApiException;
use App\Models\Analysis;
use App\Services\Analysis\AiReviewStep;
use App\Services\Analysis\NoiseFilter;
use App\Services\GitHub\GitHubClient;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

/**
 * Runs ONLY the AI review again, in the background, after it failed.
 * The rule-based checks are not repeated, so their findings and any
 * decisions already made on them stay as they are.
 */
class RetryAiReview implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 900;

    public function __construct(public readonly Analysis $analysis) {}

    public function handle(GitHubClient $github, NoiseFilter $noiseFilter, AiReviewStep $aiReview): void
    {
        $repository = $this->analysis->repository;

        try {
            // The files are not stored, so read them from GitHub again.
            $files = $noiseFilter->keepUseful(
                $github->getPullRequestFiles($repository->owner, $repository->name, $this->analysis->pr_number)
            );
        } catch (ApiException $e) {
            $this->markFailed($e->errorCode(), $e->getMessage());

            return;
        }

        $aiReview->run($this->analysis, $files);
    }

    public function failed(?Throwable $e): void
    {
        $this->markFailed('AI_UNAVAILABLE', 'The AI review took too long or stopped unexpectedly. Please try again.');
    }

    private function markFailed(string $code, string $message): void
    {
        $this->analysis->update(['ai_status' => AiStatus::Failed, 'ai_error_code' => $code, 'ai_error_message' => $message]);
    }
}
