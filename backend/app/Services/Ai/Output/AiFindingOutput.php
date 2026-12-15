<?php

namespace App\Services\Ai\Output;

use Anthropic\Core\Attributes\Required;
use Anthropic\Lib\Attributes\Constrained;
use Anthropic\Lib\Concerns\StructuredOutputModelTrait;
use Anthropic\Lib\Contracts\StructuredOutputModel;

/**
 * One problem the AI found. The SDK turns this class into a JSON schema,
 * so the AI MUST answer in exactly this shape ("structured output").
 */
class AiFindingOutput implements StructuredOutputModel
{
    use StructuredOutputModelTrait;

    #[Constrained(description: 'Path of the file, exactly as given in the diff header')]
    public string $file_path;

    #[Constrained(description: 'Line number in the NEW file, from the numbers shown in the diff. Leave it out if the finding is about the whole file')]
    public ?int $line = null;

    #[Required(enum: ['high', 'medium', 'low'])]
    #[Constrained(description: 'high = likely bug or security hole that should block the merge; medium = should be fixed; low = minor')]
    public string $severity;

    #[Required(enum: ['bug', 'security', 'code_smell'])]
    public string $category;

    #[Constrained(description: 'One or two plain sentences: what is wrong and how to fix it')]
    public string $message;
}
