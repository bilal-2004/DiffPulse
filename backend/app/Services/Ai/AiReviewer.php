<?php

namespace App\Services\Ai;

use App\Exceptions\AiUnavailableException;
use App\Services\Ai\Output\AiReviewOutput;
use App\Services\GitHub\ChangedFile;

/**
 * "Something that can review code with AI" (F20).
 *
 * This is an interface: it only lists WHAT a reviewer can do, not HOW.
 * ClaudeReviewer is the real one. The tests use a fake one, so they
 * never call the real AI. AppServiceProvider says which one to use.
 */
interface AiReviewer
{
    /**
     * Reviews these files of a pull request in one call.
     *
     * @param  ChangedFile[]  $files
     *
     * @throws AiUnavailableException
     */
    public function review(string $prTitle, array $files): AiReviewOutput;

    /**
     * Writes the overall summary from the per-file summaries (the "reduce" step of map-reduce).
     *
     * @param  array<string, string>  $fileSummaries  file path => summary
     *
     * @throws AiUnavailableException
     */
    public function summarize(string $prTitle, array $fileSummaries): string;
}
