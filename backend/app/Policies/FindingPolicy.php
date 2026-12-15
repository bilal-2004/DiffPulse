<?php

namespace App\Policies;

use App\Models\Finding;
use App\Models\User;

/**
 * Who may accept or dismiss a finding (F21). Used in Part 7.
 *
 *  - A Maintainer may decide findings on ANY analysis.
 *  - A Developer may decide findings only on analyses submitted by SOMEONE ELSE,
 *    so nobody approves their own pull request.
 *  - Non-members may not decide anything.
 */
class FindingPolicy
{
    public function triage(User $user, Finding $finding): bool
    {
        $analysis = $finding->analysis;

        if ($user->isMaintainerOf($analysis->repository)) {
            return true;
        }

        return $user->isMemberOf($analysis->repository)
            && $analysis->submitted_by !== $user->id;
    }
}
