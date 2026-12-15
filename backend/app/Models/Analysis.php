<?php

namespace App\Models;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Enums\AnalysisStrategy;
use App\Enums\FindingStatus;
use App\Enums\Severity;
use Database\Factories\AnalysisFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * One run of DiffPulse over one pull request (F9 to F15).
 */
class Analysis extends Model
{
    /** @use HasFactory<AnalysisFactory> */
    use HasFactory;

    protected $table = 'analyses';

    /** Columns that may be filled in one go, e.g. Model::create([...]). */
    protected $fillable = [
        'repository_id', 'submitted_by',
        'pr_url', 'pr_number', 'pr_title', 'head_sha',
        'status', 'strategy', 'files_total', 'files_done', 'changed_files',
        'error_code', 'error_message',
        'ai_status', 'ai_error_code', 'ai_error_message',
        'summary', 'finished_at',
    ];

    /** Values used when a new Analysis is created in PHP before saving. */
    protected $attributes = [
        'status' => 'queued',
        'ai_status' => 'pending',
        'files_total' => 0,
        'files_done' => 0,
    ];

    protected function casts(): array
    {
        return [
            'status' => AnalysisStatus::class,
            'strategy' => AnalysisStrategy::class,
            'ai_status' => AiStatus::class,
            'pr_number' => 'integer',
            'files_total' => 'integer',
            'files_done' => 'integer',
            'changed_files' => 'array', // saved as JSON, read back as a PHP array
            'finished_at' => 'datetime',
        ];
    }

    // ------------------------------------------------------------------
    // Relationships
    // ------------------------------------------------------------------

    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    /** The user who submitted the PR link. */
    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function findings(): HasMany
    {
        return $this->hasMany(Finding::class);
    }

    public function changelog(): HasOne
    {
        return $this->hasOne(Changelog::class);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** How many High findings are still undecided (blocks changelog approval, F24). */
    public function pendingHighFindingsCount(): int
    {
        return $this->findings()
            ->where('status', FindingStatus::Pending->value)
            ->where('severity', Severity::High->value)
            ->count();
    }

    public function isFinished(): bool
    {
        return $this->status->isFinished();
    }
}
