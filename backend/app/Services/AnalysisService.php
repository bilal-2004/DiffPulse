<?php

namespace App\Services;

use App\Jobs\ProcessAnalysis;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use App\Support\GitHubPullRequestUrl;
use Illuminate\Support\Collection;

/**
 * Starting analyses and listing them (F9, F15).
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
}
