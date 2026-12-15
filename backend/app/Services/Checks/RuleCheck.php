<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Enums\Severity;
use App\Services\GitHub\ChangedFile;

/**
 * The parent class of every rule-based check (F16 to F19).
 *
 * A check looks at ONE file (inspectFile), or at the whole pull request
 * at once (inspectPullRequest), or both. Each child class overrides the
 * method it needs. The pipeline calls both on every check without knowing
 * which check it is: that is polymorphism.
 */
abstract class RuleCheck
{
    /** Which check this is, e.g. CheckSource::SecretLeak. */
    abstract public function source(): CheckSource;

    /**
     * Problems in one changed file. Default: none.
     *
     * @return FindingDraft[]
     */
    public function inspectFile(ChangedFile $file): array
    {
        return [];
    }

    /**
     * Problems that need ALL the files at once. Default: none.
     *
     * @param  ChangedFile[]  $files
     * @return FindingDraft[]
     */
    public function inspectPullRequest(array $files): array
    {
        return [];
    }

    /** The severity from the brief, kept in the CheckSource enum. */
    public function severity(): Severity
    {
        return $this->source()->defaultSeverity();
    }

    /** Shortcut for the child classes to build a finding. */
    protected function finding(string $filePath, ?int $line, string $message): FindingDraft
    {
        return new FindingDraft($filePath, $line, $this->severity(), $this->source(), $message);
    }
}
