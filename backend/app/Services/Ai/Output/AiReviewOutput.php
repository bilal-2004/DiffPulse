<?php

namespace App\Services\Ai\Output;

use Anthropic\Lib\Attributes\Constrained;
use Anthropic\Lib\Concerns\StructuredOutputModelTrait;
use Anthropic\Lib\Contracts\StructuredOutputModel;

/** The whole answer of one AI review call. */
class AiReviewOutput implements StructuredOutputModel
{
    use StructuredOutputModelTrait;

    #[Constrained(description: 'Two to four plain sentences: what this change does overall')]
    public string $summary;

    #[Constrained(description: 'One entry per reviewed file', itemClass: FileSummaryOutput::class)]
    public array $file_summaries;

    #[Constrained(description: 'Problems found. Empty if the change looks fine.', itemClass: AiFindingOutput::class)]
    public array $findings;
}
