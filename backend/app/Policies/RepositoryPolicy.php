<?php

namespace App\Policies;

use App\Models\Repository;
use App\Models\User;

/**
 * Who may do what with a repository.
 *
 * Laravel finds this class automatically because of its name
 * (Repository model -> RepositoryPolicy). If a method returns false,
 * Laravel stops the request and the API answers 403 FORBIDDEN.
 * Part 2 (members and roles) will add more methods here.
 */
class RepositoryPolicy
{
    /** Only members (Maintainer or Developer) can open a repository. */
    public function view(User $user, Repository $repository): bool
    {
        return $user->isMemberOf($repository);
    }
}
