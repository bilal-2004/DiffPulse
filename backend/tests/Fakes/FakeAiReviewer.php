<?php

namespace Tests\Fakes;

use App\Exceptions\AiUnavailableException;
use App\Services\Ai\AiReviewer;
use App\Services\Ai\Output\AiFindingOutput;
use App\Services\Ai\Output\AiReviewOutput;
use App\Services\Ai\Output\FileSummaryOutput;
use App\Services\GitHub\ChangedFile;

/**
 * A pretend AI for tests. A test tells it what to answer (or to fail),
 * and can check afterwards how it was called.
 */
class FakeAiReviewer implements AiReviewer
{
    /** Findings to return: each is [file_path, line, severity, category, message]. */
    public array $findings = [];

    /** When set, every call fails with this message. */
    public ?string $failWith = null;

    /** How it was called, for checking map-reduce: one list of file paths per review() call. */
    public array $reviewCalls = [];

    public int $summarizeCalls = 0;

    public function review(string $prTitle, array $files): AiReviewOutput
    {
        if ($this->failWith !== null) {
            throw new AiUnavailableException($this->failWith);
        }

        $paths = array_map(fn (ChangedFile $f) => $f->path, $files);
        $this->reviewCalls[] = $paths;

        $output = new AiReviewOutput;
        $output->summary = 'Fake summary of '.count($files).' file(s).';
        $output->file_summaries = array_map(function (string $path) {
            $item = new FileSummaryOutput;
            $item->file_path = $path;
            $item->summary = "Changes {$path}.";

            return $item;
        }, $paths);

        // Return the findings for files in this call, like the real AI would.
        // Paths starting with "not/in/pr/" are always returned, to test that
        // DiffPulse ignores AI findings about files that are not in the PR.
        $output->findings = [];
        foreach ($this->findings as [$path, $line, $severity, $category, $message]) {
            if (in_array($path, $paths, true) || str_starts_with($path, 'not/in/pr/')) {
                $finding = new AiFindingOutput;
                $finding->file_path = $path;
                $finding->line = $line;
                $finding->severity = $severity;
                $finding->category = $category;
                $finding->message = $message;
                $output->findings[] = $finding;
            }
        }

        return $output;
    }

    public function summarize(string $prTitle, array $fileSummaries): string
    {
        if ($this->failWith !== null) {
            throw new AiUnavailableException($this->failWith);
        }

        $this->summarizeCalls++;

        return 'Fake overall summary.';
    }
}
