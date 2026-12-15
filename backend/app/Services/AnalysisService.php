<?php

namespace App\Services;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Exceptions\AiRetryInProgressException;
use App\Exceptions\AiRetryNotAllowedException;
use App\Exceptions\ApiException;
use App\Jobs\ProcessAnalysis;
use App\Jobs\RetryAiReview;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use App\Services\GitHub\GitHubClient;
use App\Support\GitHubPullRequestUrl;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;

/**
 * Starting analyses, listing them and retrying the AI review (F9, F14, F15, F20).
 * The actual work happens later, in the background (ProcessAnalysis job).
 */
class AnalysisService
{
    public function __construct(private readonly GitHubClient $github) {}

    /**
     * Starts an analysis of a pull request (F9), unless the same pull request
     * at the same commit was already analyzed or is being analyzed now (F14).
     * Then that analysis is returned instead, and nothing new is started.
     * Check $analysis->wasRecentlyCreated to know which one happened.
     */
    public function submit(Repository $repository, User $user, GitHubPullRequestUrl $link): Analysis
    {
        $headSha = $this->latestCommit($repository, $link->number);

        if ($headSha !== null) {
            $earlier = $this->findReusable($repository, $link->number, $headSha);

            if ($earlier !== null) {
                return $earlier;
            }
        }

        $analysis = $repository->analyses()->create([
            'submitted_by' => $user->id,
            'pr_url' => $link->url(),
            'pr_number' => $link->number,
            'head_sha' => $headSha,
        ]);

        ProcessAnalysis::dispatch($analysis);

        return $analysis->refresh(); // read it again: with the "sync" queue it may already be done
    }

    /**
     * The pull request's latest commit (its "head SHA"), read from GitHub.
     * Returns null when GitHub can't answer right now (not found, rate limit,
     * offline). Then no cache check is made: the analysis starts as normal and
     * the background job reports the GitHub problem, exactly as before.
     */
    private function latestCommit(Repository $repository, int $prNumber): ?string
    {
        try {
            $sha = $this->github->getPullRequest($repository->owner, $repository->name, $prNumber)->headSha;

            return $sha !== '' ? $sha : null;
        } catch (ApiException $e) {
            Log::info("Cache check skipped for PR #{$prNumber}: {$e->getMessage()}");

            return null;
        }
    }

    /**
     * The newest analysis of this PR at this commit that finished or is still
     * running (F14). Failed analyses don't count, so submitting again after a
     * failure starts a fresh one.
     */
    private function findReusable(Repository $repository, int $prNumber, string $headSha): ?Analysis
    {
        return $repository->analyses()
            ->where('pr_number', $prNumber)
            ->where('head_sha', $headSha)
            ->where('status', '!=', AnalysisStatus::Failed)
            ->latest('id')
            ->first();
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
