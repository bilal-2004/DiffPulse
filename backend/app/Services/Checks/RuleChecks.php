<?php

namespace App\Services\Checks;

/**
 * The list of rule-based checks the pipeline runs (F16 to F19).
 * To add a new check later: write a RuleCheck child class and add it here.
 */
class RuleChecks
{
    /** @return RuleCheck[] */
    public function all(): array
    {
        return [
            new SecretLeakCheck,
            new DebugLeftoverCheck,
            new MissingTestsCheck,
            new LargeFileCheck,
        ];
    }
}
