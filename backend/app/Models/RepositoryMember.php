<?php

namespace App\Models;

use App\Enums\Role;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * One row of the repository_members link table: "user X is a
 * <role> in repository Y" (F4, F7, F8).
 *
 * It extends Pivot (a special kind of Model for link tables) so that
 * $user->repositories and $repository->members can read the role
 * as a proper Role enum.
 */
class RepositoryMember extends Pivot
{
    protected $table = 'repository_members';

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = ['repository_id', 'user_id', 'role'];

    /** Our link table has its own "id" column, so tell Laravel to use it. */
    public $incrementing = true;

    protected function casts(): array
    {
        return [
            'role' => Role::class, // 'maintainer' in the DB <-> Role::Maintainer in PHP
        ];
    }

    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
