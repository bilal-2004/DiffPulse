<?php

namespace App\Policies;

use App\Models\Analysis;
use App\Models\User;

/**
 * Who may do what with one analysis.
 */
class AnalysisPolicy
{
    /** Members of the analysis's repository can open it. */
    public function view(User $user, Analysis $analysis): bool
    {
        return $user->isMemberOf($analysis->repository);
    }

    /** The repository's Maintainer, or the person who submitted the PR, may retry the AI review (F20). */
    public function retryAi(User $user, Analysis $analysis): bool
    {
        return $user->isMaintainerOf($analysis->repository)
            || $analysis->submitted_by === $user->id;
    }
}
