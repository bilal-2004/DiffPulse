<?php

namespace App\Services\Analysis;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisStrategy;
use App\Exceptions\ApiException;
use App\Exceptions\EmptyDiffException;
use App\Models\Analysis;
use App\Services\Checks\FindingDraft;
use App\Services\Checks\RuleChecks;
use App\Services\GitHub\ChangedFile;
use App\Services\GitHub\GitHubClient;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * The steps of one analysis, in order (F10 to F13):
 *
 *   queued -> fetching -> filtering -> checking -> summarizing -> done
 *                (or failed at any step, with an error code and message)
 *
 * Each step saves the new status, so the frontend, which asks every
 * 2 seconds, can show where the analysis is.
 * The rule-based checks run inside checkFiles(). The AI review runs in
 * the "summarizing" step; if only the AI fails, the analysis still ends
 * "done" with ai_status "failed", so the rule findings stay visible (F20).
 */
class AnalysisPipeline
{
    public function __construct(
        private readonly GitHubClient $github,
        private readonly NoiseFilter $noiseFilter,
        private readonly RuleChecks $ruleChecks,
        private readonly AiReviewStep $aiReview,
    ) {}

    public function run(Analysis $analysis): void
    {
        try {
            $files = $this->fetch($analysis);
            $files = $this->filter($analysis, $files);
            $this->chooseStrategy($analysis, $files);
            $this->checkFiles($analysis, $files);
            $this->summarize($analysis, $files);
            $this->finish($analysis);
        } catch (ApiException $e) {
            // An expected problem, e.g. PR_NOT_FOUND or RATE_LIMITED: show it to the user.
            $this->fail($analysis, $e->errorCode(), $e->getMessage());
        } catch (Throwable $e) {
            // A bug or crash: log the details, show a general message.
            Log::error("Analysis {$analysis->id} crashed: {$e->getMessage()}", ['exception' => $e]);
            $this->fail($analysis, 'SERVER_ERROR', 'Something went wrong while analyzing this pull request.');
        }
    }

    /**
     * Step 1: read the PR and its changed files from GitHub (F10).
     *
     * @return ChangedFile[]
     */
    private function fetch(Analysis $analysis): array
    {
        $this->moveTo($analysis, AnalysisStatus::Fetching);

        $repository = $analysis->repository;
        $pullRequest = $this->github->getPullRequest($repository->owner, $repository->name, $analysis->pr_number);

        $analysis->update(['pr_title' => $pullRequest->title, 'head_sha' => $pullRequest->headSha]);

        return $this->github->getPullRequestFiles($repository->owner, $repository->name, $analysis->pr_number);
    }

    /**
     * Step 2: skip noise files (F11). Nothing left means nothing to check.
     *
     * @param  ChangedFile[]  $files
     * @return ChangedFile[]
     */
    private function filter(Analysis $analysis, array $files): array
    {
        $this->moveTo($analysis, AnalysisStatus::Filtering);

        $useful = $this->noiseFilter->keepUseful($files);

        if ($useful === []) {
            throw new EmptyDiffException;
        }

        $analysis->update([
            'files_total' => count($useful),
            'files_done' => 0,
            // Kept for the changelog draft: which files were added, changed or removed (F23).
            'changed_files' => array_map(fn (ChangedFile $file) => [
                'path' => $file->path,
                'status' => $file->status,
                'additions' => $file->additions,
                'deletions' => $file->deletions,
            ], $useful),
        ]);

        return $useful;
    }

    /**
     * Step 3: under 300 changed lines -> single pass, otherwise file by file (F12).
     *
     * @param  ChangedFile[]  $files
     */
    private function chooseStrategy(Analysis $analysis, array $files): void
    {
        $changedLines = array_sum(array_map(fn (ChangedFile $file) => $file->changedLines(), $files));

        $analysis->update(['strategy' => AnalysisStrategy::forChangedLines($changedLines)]);
    }

    /**
     * Step 4: run the rule checks (F16 to F19) on each file and count
     * progress, "files 3 of 12" (F13). Findings are saved as soon as each
     * file is done. Checks that need the whole PR (missing tests) run last.
     *
     * @param  ChangedFile[]  $files
     */
    private function checkFiles(Analysis $analysis, array $files): void
    {
        $this->moveTo($analysis, AnalysisStatus::Checking);
        $checks = $this->ruleChecks->all();

        foreach ($files as $file) {
            foreach ($checks as $check) {
                $this->saveFindings($analysis, $check->inspectFile($file));
            }

            $analysis->increment('files_done');
        }

        foreach ($checks as $check) {
            $this->saveFindings($analysis, $check->inspectPullRequest($files));
        }
    }

    /** @param  FindingDraft[]  $drafts */
    private function saveFindings(Analysis $analysis, array $drafts): void
    {
        foreach ($drafts as $draft) {
            $analysis->findings()->create($draft->toAttributes());
        }
    }

    /**
     * Step 5: the AI review (F20). AiReviewStep never throws, it records
     * the AI's own status instead.
     *
     * @param  ChangedFile[]  $files
     */
    private function summarize(Analysis $analysis, array $files): void
    {
        $this->moveTo($analysis, AnalysisStatus::Summarizing);
        $this->aiReview->run($analysis, $files);
    }

    private function finish(Analysis $analysis): void
    {
        $analysis->update(['status' => AnalysisStatus::Done, 'finished_at' => now()]);
    }

    private function fail(Analysis $analysis, string $code, string $message): void
    {
        $analysis->update([
            'status' => AnalysisStatus::Failed,
            'error_code' => $code,
            'error_message' => $message,
            'finished_at' => now(),
        ]);
    }

    private function moveTo(Analysis $analysis, AnalysisStatus $status): void
    {
        $analysis->update(['status' => $status]);
    }
}
