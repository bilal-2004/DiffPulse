<?php

namespace App\Services\Analysis;

use App\Enums\AiStatus;
use App\Enums\AnalysisStrategy;
use App\Enums\CheckSource;
use App\Enums\Severity;
use App\Exceptions\ApiException;
use App\Models\Analysis;
use App\Services\Ai\AiReviewer;
use App\Services\Ai\Output\AiFindingOutput;
use App\Services\Ai\Output\AiReviewOutput;
use App\Services\GitHub\ChangedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * The AI review of one analysis (F12, F20). Used by the pipeline (the
 * "summarizing" stage) and by the Retry AI job.
 *
 * It NEVER throws: if the AI fails, only ai_status becomes "failed".
 * The rule-based findings are already saved and stay visible.
 */
class AiReviewStep
{
    /** In map-reduce mode, review at most this many files (the biggest changes first), to keep the time and cost sensible. */
    public const MAX_FILES = 20;

    public function __construct(private readonly AiReviewer $reviewer) {}

    /** @param  ChangedFile[]  $files */
    public function run(Analysis $analysis, array $files): void
    {
        $analysis->update(['ai_status' => AiStatus::Running, 'ai_error_code' => null, 'ai_error_message' => null]);

        try {
            $reviewable = array_values(array_filter($files, fn (ChangedFile $f) => $f->patch !== null));

            [$findings, $summary] = $analysis->strategy === AnalysisStrategy::MapReduce
                ? $this->mapReduce($analysis, $reviewable)
                : $this->singlePass($analysis, $reviewable);

            $this->save($analysis, $findings, $summary, $reviewable);
        } catch (ApiException $e) {
            $this->fail($analysis, $e->errorCode(), $e->getMessage());
        } catch (Throwable $e) {
            Log::error("AI review of analysis {$analysis->id} crashed: {$e->getMessage()}", ['exception' => $e]);
            $this->fail($analysis, 'AI_UNAVAILABLE', 'The AI review stopped unexpectedly. Please try again.');
        }
    }

    /**
     * Under 300 changed lines: the whole diff in ONE request.
     *
     * @param  ChangedFile[]  $files
     * @return array{0: AiFindingOutput[], 1: string}
     */
    private function singlePass(Analysis $analysis, array $files): array
    {
        if ($files === []) {
            return [[], 'No file in this pull request had a text diff the AI could read.'];
        }

        $output = $this->reviewer->review($analysis->pr_title ?? '', $files);

        return [$output->findings, $this->markdownSummary($output->summary, $this->fileSummaries($output))];
    }

    /**
     * 300 lines or more: "map" = one request per file, then "reduce" = one
     * request that writes the overall summary from the per-file summaries.
     *
     * @param  ChangedFile[]  $files
     * @return array{0: AiFindingOutput[], 1: string}
     */
    private function mapReduce(Analysis $analysis, array $files): array
    {
        usort($files, fn (ChangedFile $a, ChangedFile $b) => $b->changedLines() <=> $a->changedLines());
        $reviewed = array_slice($files, 0, self::MAX_FILES);
        $skipped = array_slice($files, self::MAX_FILES);

        $findings = [];
        $fileSummaries = [];

        foreach ($reviewed as $file) {                                    // map
            $output = $this->reviewer->review($analysis->pr_title ?? '', [$file]);
            array_push($findings, ...$output->findings);
            $fileSummaries += $this->fileSummaries($output);
        }

        $overall = $fileSummaries === []
            ? 'No file in this pull request had a text diff the AI could read.'
            : $this->reviewer->summarize($analysis->pr_title ?? '', $fileSummaries); // reduce

        $summary = $this->markdownSummary($overall, $fileSummaries);

        if ($skipped !== []) {
            $summary .= "\n\n_Not reviewed by the AI (only the ".self::MAX_FILES.' largest changes are): '
                .implode(', ', array_map(fn (ChangedFile $f) => $f->path, $skipped)).'._';
        }

        return [$findings, $summary];
    }

    /**
     * Saves the AI findings and summary. Anything the AI got wrong (a file that
     * is not in the PR, a line below 1, an empty message) is corrected or skipped.
     *
     * @param  AiFindingOutput[]  $findings
     * @param  ChangedFile[]  $files
     */
    private function save(Analysis $analysis, array $findings, string $summary, array $files): void
    {
        $knownPaths = array_map(fn (ChangedFile $f) => $f->path, $files);

        DB::transaction(function () use ($analysis, $findings, $summary, $knownPaths) {
            // A retry replaces any earlier AI findings instead of adding duplicates.
            $analysis->findings()->where('source', CheckSource::AiReview->value)->delete();

            foreach ($findings as $finding) {
                $message = trim($finding->message);

                if ($message === '' || ! in_array($finding->file_path, $knownPaths, true)) {
                    continue;
                }

                $analysis->findings()->create([
                    'file_path' => $finding->file_path,
                    'line' => ($finding->line !== null && $finding->line > 0) ? $finding->line : null,
                    'severity' => Severity::tryFrom($finding->severity) ?? Severity::Low,
                    'source' => CheckSource::AiReview,
                    'message' => mb_substr("[{$finding->category}] {$message}", 0, 2000),
                ]);
            }

            $analysis->update(['summary' => $summary, 'ai_status' => AiStatus::Completed]);
        });
    }

    /** @return array<string, string>  file path => summary */
    private function fileSummaries(AiReviewOutput $output): array
    {
        $result = [];
        foreach ($output->file_summaries as $item) {
            $result[$item->file_path] = trim($item->summary);
        }

        return $result;
    }

    /** The PR summary stored on the analysis, later used by the review report (F22). */
    private function markdownSummary(string $overall, array $fileSummaries): string
    {
        $lines = [trim($overall)];

        if ($fileSummaries !== []) {
            $lines[] = '';
            $lines[] = '**Changes per file**';
            foreach ($fileSummaries as $path => $text) {
                $lines[] = "- `{$path}`: {$text}";
            }
        }

        return implode("\n", $lines);
    }

    private function fail(Analysis $analysis, string $code, string $message): void
    {
        $analysis->update(['ai_status' => AiStatus::Failed, 'ai_error_code' => $code, 'ai_error_message' => $message]);
    }
}
