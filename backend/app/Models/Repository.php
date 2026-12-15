<?php

namespace App\Models;

use App\Enums\FindingStatus;
use App\Enums\Role;
use Database\Factories\RepositoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * A public GitHub repository added to DiffPulse (F5, F6).
 */
class Repository extends Model
{
    /** @use HasFactory<RepositoryFactory> */
    use HasFactory;

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = ['owner', 'name', 'url', 'created_by'];

    // ------------------------------------------------------------------
    // Relationships
    // ------------------------------------------------------------------

    /** The user who added this repository. */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** All members, each with ->pivot->role (Maintainer or Developer). */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'repository_members')
            ->using(RepositoryMember::class)
            ->withPivot('role')
            ->withTimestamps();
    }

    /** Only the Maintainers (used for "the last Maintainer cannot be removed", F8). */
    public function maintainers(): BelongsToMany
    {
        return $this->members()->wherePivot('role', Role::Maintainer->value);
    }

    /** The raw membership rows. */
    public function memberships(): HasMany
    {
        return $this->hasMany(RepositoryMember::class);
    }

    /** All analyses run on this repository (F15). */
    public function analyses(): HasMany
    {
        return $this->hasMany(Analysis::class);
    }

    /** The most recent analysis (for "last analysis date" on the dashboard, F6). */
    public function latestAnalysis(): HasOne
    {
        return $this->hasOne(Analysis::class)->latestOfMany('created_at');
    }

    /**
     * Every finding from every analysis of this repository.
     * "Has many through" = repository -> analyses -> findings.
     */
    public function findings(): HasManyThrough
    {
        return $this->hasManyThrough(Finding::class, Analysis::class);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** Number of findings still waiting for a decision (F6 dashboard). */
    public function pendingFindingsCount(): int
    {
        return $this->findings()->where('findings.status', FindingStatus::Pending->value)->count();
    }
}
