<?php

namespace App\Services;

use App\Enums\Role;
use App\Exceptions\LastMaintainerException;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * The member rules (F7, F8), kept out of the controller.
 * WHO may call these is decided earlier, by RepositoryPolicy.
 */
class MemberService
{
    /**
     * Everyone in the repository: Maintainers first, then by name.
     *
     * @return Collection<int, User> each with ->pivot->role
     */
    public function list(Repository $repository): Collection
    {
        return $repository->members()
            ->orderByRaw('case when repository_members.role = ? then 0 else 1 end', [Role::Maintainer->value])
            ->orderBy('users.name')
            ->get();
    }

    /**
     * Adds a registered user as a Developer (F7).
     *
     * @throws ValidationException when the user is already a member
     */
    public function add(Repository $repository, string $email): User
    {
        $user = User::where('email', $email)->firstOrFail(); // the request already checked it exists

        if ($user->isMemberOf($repository)) {
            throw ValidationException::withMessages([
                'email' => 'This user is already a member of this repository.',
            ]);
        }

        // New members are always Developers. Only the person who added
        // the repository is a Maintainer (F4).
        $repository->members()->attach($user->id, ['role' => Role::Developer->value]);

        return $this->findMember($repository, $user);
    }

    /**
     * Removes a member (F8). The last Maintainer can never be removed.
     *
     * @throws NotFoundHttpException when the user is not a member
     * @throws LastMaintainerException when it would leave no Maintainer
     */
    public function remove(Repository $repository, User $user): void
    {
        // A transaction so that two removals at the same moment cannot
        // both pass the "is there another Maintainer?" check.
        DB::transaction(function () use ($repository, $user) {
            $role = $user->roleIn($repository);

            if ($role === null) {
                throw new NotFoundHttpException('This user is not a member of this repository.');
            }

            if ($role === Role::Maintainer && $repository->maintainers()->count() <= 1) {
                throw new LastMaintainerException;
            }

            $repository->members()->detach($user->id);
        });
    }

    /** The user loaded through the repository, so ->pivot->role is filled in. */
    private function findMember(Repository $repository, User $user): User
    {
        return $repository->members()->where('users.id', $user->id)->firstOrFail();
    }
}
