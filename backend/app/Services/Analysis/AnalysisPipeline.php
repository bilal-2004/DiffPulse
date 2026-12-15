<?php

namespace App\Services\Analysis;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisStrategy;
use App\Exceptions\ApiException;
use App\Exceptions\EmptyDiffException;
use App\Models\Analysis;
use App\Services\Ai\AiReviewer;
use App\Services\Checks\FindingDraft;
use App\Services\Checks\RuleChecks;
use App\Services\GitHub\ChangedFile;
use App\Services\GitHub\GitHubClient;
use Illuminate\Support\Facades\DB;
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
 * the "summarizing" step.
 */
class AnalysisPipeline
{
    public function __construct(
        private readonly GitHubClient $github,
        private readonly NoiseFilter $noiseFilter,
        private readonly RuleChecks $ruleChecks,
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

        $analysis->update(['files_total' => count($useful), 'files_done' => 0]);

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
     * Step 5: the AI review.
     *
     * @param  ChangedFile[]  $files
     */
    private function summarize(Analysis $analysis, array $files): void
    {
        $this->moveTo($analysis, AnalysisStatus::Summarizing);
        $analysis->update(['ai_status' => 'running', 'ai_error_code' => null, 'ai_error_message' => null]);

        try {
            $ai = app(AiReviewer::class);
            $files2 = [];
            foreach ($files as $f) {
                if ($f->patch != null) {
                    $files2[] = $f;
                }
            }

            $findings = [];
            $fileSummaries = [];
            $skipped = [];
            if ($analysis->strategy->value == 'map_reduce') {
                usort($files2, function ($a, $b) {
                    return ($b->additions + $b->deletions) - ($a->additions + $a->deletions);
                });
                $skipped = array_slice($files2, 20);
                $files2 = array_slice($files2, 0, 20);
                foreach ($files2 as $f) {
                    $out = $ai->review($analysis->pr_title ?? '', [$f]);
                    foreach ($out->findings as $x) {
                        $findings[] = $x;
                    }
                    foreach ($out->file_summaries as $fs) {
                        if (! isset($fileSummaries[$fs->file_path])) {
                            $fileSummaries[$fs->file_path] = trim($fs->summary);
                        }
                    }
                }
                if (count($fileSummaries) == 0) {
                    $overall = 'No file in this pull request had a text diff the AI could read.';
                } else {
                    $overall = $ai->summarize($analysis->pr_title ?? '', $fileSummaries);
                }
            } else {
                if (count($files2) == 0) {
                    $overall = 'No file in this pull request had a text diff the AI could read.';
                } else {
                    $out = $ai->review($analysis->pr_title ?? '', $files2);
                    $findings = $out->findings;
                    foreach ($out->file_summaries as $fs) {
                        $fileSummaries[$fs->file_path] = trim($fs->summary);
                    }
                    $overall = $out->summary;
                }
            }

            $summary = trim($overall);
            if (count($fileSummaries) > 0) {
                $summary .= "\n\n**Changes per file**";
                foreach ($fileSummaries as $path => $t) {
                    $summary .= "\n- `".$path."`: ".$t;
                }
            }
            if (count($skipped) > 0) {
                $names = [];
                foreach ($skipped as $f) {
                    $names[] = $f->path;
                }
                $summary .= "\n\n_Not reviewed by the AI (only the 20 largest changes are): ".implode(', ', $names).'._';
            }

            $paths = [];
            foreach ($files2 as $f) {
                $paths[] = $f->path;
            }
            foreach ($skipped as $f) {
                $paths[] = $f->path;
            }

            DB::transaction(function () use ($analysis, $findings, $summary, $paths) {
                $analysis->findings()->where('source', 'ai_review')->delete();
                foreach ($findings as $x) {
                    if (trim($x->message) == '' || ! in_array($x->file_path, $paths)) {
                        continue;
                    }
                    $line = null;
                    if ($x->line != null && $x->line > 0) {
                        $line = $x->line;
                    }
                    $sev = $x->severity;
                    if ($sev != 'high' && $sev != 'medium' && $sev != 'low') {
                        $sev = 'low';
                    }
                    $analysis->findings()->create([
                        'file_path' => $x->file_path,
                        'line' => $line,
                        'severity' => $sev,
                        'source' => 'ai_review',
                        'message' => mb_substr('['.$x->category.'] '.trim($x->message), 0, 2000),
                    ]);
                }
                $analysis->update(['summary' => $summary, 'ai_status' => 'completed']);
            });
        } catch (ApiException $e) {
            $analysis->update(['ai_status' => 'failed', 'ai_error_code' => $e->errorCode(), 'ai_error_message' => $e->getMessage()]);
        } catch (Throwable $e) {
            Log::error('AI review crashed: '.$e->getMessage());
            $analysis->update(['ai_status' => 'failed', 'ai_error_code' => 'AI_UNAVAILABLE', 'ai_error_message' => 'The AI review stopped unexpectedly. Please try again.']);
        }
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
