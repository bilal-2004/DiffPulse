<?php

namespace App\Services;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Enums\ChangelogStatus;
use App\Exceptions\AnalysisNotFinishedException;
use App\Exceptions\ChangelogApprovedException;
use App\Exceptions\ChangelogBlockedException;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\User;
use App\Services\Reports\ChangelogDraftBuilder;

/**
 * The changelog of an analysis (F23, F24): the grouped draft, saving edits,
 * and approving it. WHO may edit and approve (Maintainers only) is checked
 * by RepositoryPolicy::manageChangelog; this class checks WHEN.
 */
class ChangelogService
{
    public function __construct(private readonly ChangelogDraftBuilder $drafts) {}

    /**
     * The changelog of a finished analysis. The first time anyone opens it,
     * the draft is written and saved (F23).
     *
     * @throws AnalysisNotFinishedException
     */
    public function get(Analysis $analysis): Changelog
    {
        if ($analysis->status !== AnalysisStatus::Done) {
            throw new AnalysisNotFinishedException;
        }

        $changelog = $analysis->changelog
            ?? $analysis->changelog()->create(['markdown_body' => $this->drafts->build($analysis)]);

        return $changelog->load('approver');
    }

    /**
     * Saves the Maintainer's edited Markdown.
     *
     * @throws ChangelogApprovedException when it is already approved
     */
    public function update(Analysis $analysis, string $markdown): Changelog
    {
        $changelog = $this->get($analysis);
        $this->ensureDraft($changelog);

        $changelog->update(['markdown_body' => $markdown]);

        return $changelog;
    }

    /**
     * Approves the changelog. After this it is read-only (F24).
     *
     * @throws ChangelogApprovedException when it is already approved
     * @throws ChangelogBlockedException when High findings are pending or the AI is still running
     */
    public function approve(Analysis $analysis, User $maintainer): Changelog
    {
        $changelog = $this->get($analysis);
        $this->ensureDraft($changelog);

        $reason = $this->approvalBlocker($analysis);
        if ($reason !== null) {
            throw new ChangelogBlockedException($reason);
        }

        $changelog->update([
            'status' => ChangelogStatus::Approved,
            'approved_by' => $maintainer->id,
            'approved_at' => now(),
        ]);

        return $changelog->load('approver');
    }

    /**
     * Why THIS user can't approve right now, or null when they can.
     * The frontend shows it beside the disabled Approve button.
     */
    public function blockingReason(Changelog $changelog, User $user): ?string
    {
        $analysis = $changelog->analysis;

        if ($changelog->isApproved()) {
            return 'This changelog has already been approved.';
        }

        if (! $user->can('manageChangelog', $analysis->repository)) {
            return 'Only Maintainers can approve changelogs.';
        }

        return $this->approvalBlocker($analysis);
    }

    /** The rules that block approval for everyone, Maintainers included. */
    private function approvalBlocker(Analysis $analysis): ?string
    {
        if (in_array($analysis->ai_status, [AiStatus::Pending, AiStatus::Running], true)) {
            return 'Wait until the AI review finishes, because it may add new findings.';
        }

        $highPending = $analysis->pendingHighFindingsCount();
        if ($highPending > 0) {
            return $highPending === 1
                ? '1 High finding still pending. Accept or dismiss it first.'
                : "{$highPending} High findings still pending. Accept or dismiss them first.";
        }

        return null;
    }

    private function ensureDraft(Changelog $changelog): void
    {
        if ($changelog->isApproved()) {
            throw new ChangelogApprovedException;
        }
    }
}
