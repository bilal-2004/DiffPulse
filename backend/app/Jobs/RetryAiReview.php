<?php

namespace App\Jobs;

use App\Exceptions\ApiException;
use App\Models\Analysis;
use App\Services\Ai\AiReviewer;
use App\Services\Analysis\NoiseFilter;
use App\Services\GitHub\GitHubClient;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Runs the AI review again after it failed.
 */
class RetryAiReview implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 900;

    public function __construct(public readonly Analysis $analysis) {}

    public function handle(): void
    {
        $analysis = $this->analysis;
        $repository = $analysis->repository;

        try {
            $github = new GitHubClient;
            $files = (new NoiseFilter)->keepUseful($github->getPullRequestFiles($repository->owner, $repository->name, $analysis->pr_number));
        } catch (ApiException $e) {
            $analysis->update(['ai_status' => 'failed', 'ai_error_code' => $e->errorCode(), 'ai_error_message' => $e->getMessage()]);

            return;
        }

        // same as in AnalysisPipeline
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

    public function failed(?Throwable $e): void
    {
        $this->analysis->update(['ai_status' => 'failed', 'ai_error_code' => 'AI_UNAVAILABLE', 'ai_error_message' => 'The AI review took too long or stopped unexpectedly. Please try again.']);
    }
}
