<?php

namespace App\Services;

use App\Enums\AnalysisStatus;
use App\Enums\FindingStatus;
use App\Exceptions\AnalysisNotFinishedException;
use App\Exceptions\FindingAlreadyDecidedException;
use App\Models\Analysis;
use App\Models\Finding;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Listing findings and accepting or dismissing them (F21).
 * WHO may decide is FindingPolicy's job; this class checks WHEN a
 * decision makes sense and saves it.
 */
class FindingService
{
    /**
     * The findings of a finished analysis, ordered by file and line, so the
     * Findings tab can group them by file.
     *
     * @return Collection<int, Finding>
     *
     * @throws AnalysisNotFinishedException
     */
    public function list(Analysis $analysis): Collection
    {
        $this->ensureFinished($analysis);

        return $analysis->findings()
            ->with(['reviewer', 'analysis'])
            ->orderBy('file_path')
            ->orderBy('line')
            ->orderBy('id')
            ->get();
    }

    /**
     * Accepts or dismisses a pending finding and records who did it.
     *
     * @throws AnalysisNotFinishedException
     * @throws FindingAlreadyDecidedException
     */
    public function decide(Finding $finding, User $reviewer, string $decision, ?string $reason): Finding
    {
        $this->ensureFinished($finding->analysis);

        if ($finding->isDecided()) {
            throw new FindingAlreadyDecidedException;
        }

        $finding->update([
            'status' => FindingStatus::from($decision),
            'dismiss_reason' => $decision === FindingStatus::Dismissed->value ? $reason : null,
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
        ]);

        return $finding->load('reviewer');
    }

    /** The analysis is finished and nobody has decided this finding yet. */
    public function canDecide(Finding $finding): bool
    {
        return $finding->analysis->status === AnalysisStatus::Done && ! $finding->isDecided();
    }

    private function ensureFinished(Analysis $analysis): void
    {
        if ($analysis->status !== AnalysisStatus::Done) {
            throw new AnalysisNotFinishedException;
        }
    }
}
