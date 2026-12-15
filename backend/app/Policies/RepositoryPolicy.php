<?php

namespace App\Policies;

use App\Models\Repository;
use App\Models\User;

/**
 * Who may do what inside a repository (F4, F7, F8, F9, F23, F24).
 *
 * Laravel finds this class automatically because of its name
 * (Repository model -> RepositoryPolicy). If a method returns false,
 * Laravel stops the request and the API answers 403 FORBIDDEN.
 *
 * All the Maintainer / Developer rules live here, in one place, so a
 * controller only has to ask "may this user do X?".
 */
class RepositoryPolicy
{
    /** Members (Maintainer or Developer) can open a repository and see its members. */
    public function view(User $user, Repository $repository): bool
    {
        return $user->isMemberOf($repository);
    }

    /** Only a Maintainer can add or remove members (F7, F8). */
    public function manageMembers(User $user, Repository $repository): bool
    {
        return $user->isMaintainerOf($repository);
    }

    /** Any member can submit a pull request for analysis (F9). Used in Part 3. */
    public function submitAnalysis(User $user, Repository $repository): bool
    {
        return $user->isMemberOf($repository);
    }

    /** Only a Maintainer can edit and approve the changelog (F23, F24). Used in Part 8. */
    public function manageChangelog(User $user, Repository $repository): bool
    {
        return $user->isMaintainerOf($repository);
    }
}
