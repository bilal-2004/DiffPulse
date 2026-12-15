<?php

namespace App\Models;

use App\Enums\CheckSource;
use App\Enums\FindingStatus;
use App\Enums\Severity;
use Database\Factories\FindingFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One problem raised by a check, plus the human decision on it (F16 to F21).
 */
class Finding extends Model
{
    /** @use HasFactory<FindingFactory> */
    use HasFactory;

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = [
        'analysis_id', 'file_path', 'line', 'severity', 'source', 'message',
        'status', 'dismiss_reason', 'reviewed_by', 'reviewed_at',
    ];

    protected $attributes = [
        'status' => 'pending',
    ];

    protected function casts(): array
    {
        return [
            'severity' => Severity::class,
            'source' => CheckSource::class,
            'status' => FindingStatus::class,
            'line' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(Analysis::class);
    }

    /** The user who accepted or dismissed this finding. */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /** A decided finding cannot be decided again (F21). */
    public function isDecided(): bool
    {
        return $this->status !== FindingStatus::Pending;
    }
}
