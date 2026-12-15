<?php

namespace App\Models;

use App\Enums\Role;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * A person with a DiffPulse account (F1).
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    // HasApiTokens (from Sanctum) adds createToken(), tokens() and currentAccessToken()
    use HasApiTokens, HasFactory, Notifiable;

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = ['name', 'email', 'password'];

    /** Never sent to the frontend. */
    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed', // Laravel hashes the password automatically on save
        ];
    }

    // ------------------------------------------------------------------
    // Relationships
    // ------------------------------------------------------------------

    /** Repositories this user is a member of, with their role in each. */
    public function repositories(): BelongsToMany
    {
        return $this->belongsToMany(Repository::class, 'repository_members')
            ->using(RepositoryMember::class)
            ->withPivot('role')
            ->withTimestamps();
    }

    /** The raw membership rows (one per repository the user belongs to). */
    public function memberships(): HasMany
    {
        return $this->hasMany(RepositoryMember::class);
    }

    /** Analyses this user submitted (F15 "who submitted it"). */
    public function submittedAnalyses(): HasMany
    {
        return $this->hasMany(Analysis::class, 'submitted_by');
    }

    /** Findings this user accepted or dismissed (F21). */
    public function reviewedFindings(): HasMany
    {
        return $this->hasMany(Finding::class, 'reviewed_by');
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** This user's role in the given repository, or null if not a member. */
    public function roleIn(Repository $repository): ?Role
    {
        return $this->memberships()
            ->where('repository_id', $repository->id)
            ->first()
            ?->role;
    }

    public function isMaintainerOf(Repository $repository): bool
    {
        return $this->roleIn($repository) === Role::Maintainer;
    }

    public function isMemberOf(Repository $repository): bool
    {
        return $this->roleIn($repository) !== null;
    }
}
