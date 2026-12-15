<?php

namespace App\Models;

use App\Enums\ChangelogStatus;
use Database\Factories\ChangelogFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * The drafted changelog of one analysis (F23, F24).
 */
class Changelog extends Model
{
    /** @use HasFactory<ChangelogFactory> */
    use HasFactory;

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = ['analysis_id', 'markdown_body', 'status', 'approved_by', 'approved_at'];

    protected $attributes = [
        'status' => 'draft',
    ];

    protected function casts(): array
    {
        return [
            'status' => ChangelogStatus::class,
            'approved_at' => 'datetime',
        ];
    }

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(Analysis::class);
    }

    /** The Maintainer who approved it. */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /** Once approved, the changelog is read-only (F24). */
    public function isApproved(): bool
    {
        return $this->status === ChangelogStatus::Approved;
    }
}
