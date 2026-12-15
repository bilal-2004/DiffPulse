<?php

namespace App\Services;

use App\Enums\FindingStatus;
use App\Enums\Role;
use App\Models\Repository;
use App\Models\User;
use App\Services\GitHub\GitHubClient;
use App\Support\GitHubRepositoryUrl;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The repository rules (F4, F5, F6), kept out of the controller.
 */
class RepositoryService
{
    public function __construct(private readonly GitHubClient $github) {}

    /**
     * Adds a public GitHub repository. The user who adds it becomes its Maintainer (F4).
     *
     * @throws ValidationException when it was already added
     */
    public function add(User $user, GitHubRepositoryUrl $link): Repository
    {
        // Check our own database first: no need to ask GitHub about a duplicate.
        $this->ensureNotAddedYet($link->owner, $link->name);

        // Throws PRIVATE_REPOSITORY / RATE_LIMITED / GITHUB_UNAVAILABLE if needed.
        $found = $this->github->getRepository($link->owner, $link->name);

        // GitHub may spell the names differently (e.g. "Laravel" vs "laravel"), so check again.
        $this->ensureNotAddedYet($found['owner'], $found['name']);

        // A transaction means: save both rows, or neither if something fails half way.
        $repository = DB::transaction(function () use ($user, $found) {
            $repository = Repository::create([
                'owner' => $found['owner'],
                'name' => $found['name'],
                'url' => $found['url'],
                'created_by' => $user->id,
            ]);

            $repository->members()->attach($user->id, ['role' => Role::Maintainer->value]);

            return $repository;
        });

        return $this->withDashboardStats($repository);
    }

    /**
     * The dashboard list: only repositories I am a member of, newest first (F6).
     *
     * @return Collection<int, Repository>
     */
    public function listFor(User $user): Collection
    {
        return $user->repositories()
            ->withCount(['findings as pending_findings_count' => $this->onlyPending()])
            ->withMax('analyses', 'created_at')
            ->orderByDesc('repositories.created_at')
            ->orderByDesc('repositories.id')
            ->get();
    }

    /** Adds the pending findings count and last analysis date to one repository. */
    public function withDashboardStats(Repository $repository): Repository
    {
        return $repository
            ->loadCount(['findings as pending_findings_count' => $this->onlyPending()])
            ->loadMax('analyses', 'created_at');
    }

    /** "Count only findings that still wait for a decision." Shared by both methods above. */
    private function onlyPending(): Closure
    {
        return fn (Builder $query) => $query->where('findings.status', FindingStatus::Pending->value);
    }

    /** Names are compared without caring about upper or lower case. */
    private function ensureNotAddedYet(string $owner, string $name): void
    {
        $exists = Repository::query()
            ->whereRaw('lower(owner) = ?', [strtolower($owner)])
            ->whereRaw('lower(name) = ?', [strtolower($name)])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'url' => 'This repository is already registered. Ask its Maintainer to add you as a member.',
            ]);
        }
    }
}
