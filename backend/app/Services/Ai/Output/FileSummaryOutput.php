<?php

namespace App\Services\Ai\Output;

use Anthropic\Lib\Attributes\Constrained;
use Anthropic\Lib\Concerns\StructuredOutputModelTrait;
use Anthropic\Lib\Contracts\StructuredOutputModel;

/** What changed in one file, in one or two sentences (F20 "summary per file"). */
class FileSummaryOutput implements StructuredOutputModel
{
    use StructuredOutputModelTrait;

    public string $file_path;

    #[Constrained(description: 'One or two plain sentences describing what changed in this file')]
    public string $summary;
}
