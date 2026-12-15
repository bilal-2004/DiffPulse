<?php

namespace App\Exceptions;

/**
 * Findings and the review report only exist once the analysis is "done"
 * (F21, F22). Asking earlier gives 422 with the message under "analysis".
 */
class AnalysisNotFinishedException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This analysis is not finished yet. Wait until it is done.');
    }

    public function errorCode(): string
    {
        return 'ANALYSIS_NOT_FINISHED';
    }

    public function status(): int
    {
        return 422;
    }

    public function fields(): array
    {
        return ['analysis' => [$this->getMessage()]];
    }
}
