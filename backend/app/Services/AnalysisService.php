<?php

namespace App\Services;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Exceptions\AiRetryInProgressException;
use App\Exceptions\AiRetryNotAllowedException;
use App\Jobs\ProcessAnalysis;
use App\Jobs\RetryAiReview;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use App\Support\GitHubPullRequestUrl;
use Illuminate\Support\Collection;

/**
 * Starting analyses, listing them and retrying the AI review (F9, F15, F20).
 * The actual work happens later, in the background (ProcessAnalysis job).
 */
class AnalysisService
{
    /** Saves a new "queued" analysis and hands it to the background queue (F9). */
    public function submit(Repository $repository, User $user, GitHubPullRequestUrl $link): Analysis
    {
        $analysis = $repository->analyses()->create([
            'submitted_by' => $user->id,
            'pr_url' => $link->url(),
            'pr_number' => $link->number,
        ]);

        ProcessAnalysis::dispatch($analysis);

        return $analysis->refresh(); // read it again: with the "sync" queue it may already be done
    }

    /**
     * A repository's analyses, newest first, with who submitted each (F15).
     *
     * @return Collection<int, Analysis>
     */
    public function history(Repository $repository): Collection
    {
        return $repository->analyses()
            ->with('submitter')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();
    }

    /**
     * Starts the AI review again in the background (F20). Who may do it is
     * checked by AnalysisPolicy::retryAi; this checks the analysis is in
     * a state where a retry makes sense.
     *
     * @throws AiRetryInProgressException when the AI is already running
     * @throws AiRetryNotAllowedException when the AI did not fail, or the changelog is approved
     */
    public function retryAi(Analysis $analysis): Analysis
    {
        if (in_array($analysis->ai_status, [AiStatus::Pending, AiStatus::Running], true) && $analysis->status === AnalysisStatus::Done) {
            throw new AiRetryInProgressException;
        }

        if (! $this->canRetryAi($analysis)) {
            throw new AiRetryNotAllowedException;
        }

        $analysis->update(['ai_status' => AiStatus::Pending, 'ai_error_code' => null, 'ai_error_message' => null]);

        RetryAiReview::dispatch($analysis);

        return $analysis->refresh();
    }

    /** The analysis itself finished, only the AI failed, and the changelog is not approved yet. */
    public function canRetryAi(Analysis $analysis): bool
    {
        return $analysis->status === AnalysisStatus::Done
            && $analysis->ai_status === AiStatus::Failed
            && ! ($analysis->changelog?->isApproved() ?? false);
    }
}
