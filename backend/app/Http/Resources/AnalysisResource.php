<?php

namespace App\Http\Resources;

use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\RepositoryMember;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Matches the frontend's interface Analysis in types/models.ts.
 *
 * @mixin Analysis
 */
class AnalysisResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'repository_id' => $this->repository_id,
            'pr_number' => $this->pr_number,
            'pr_title' => $this->pr_title ?? "Pull request #{$this->pr_number}", // until GitHub is read
            'status' => $this->status->value,
            'files_total' => $this->files_total,
            'files_done' => $this->files_done,
            'strategy' => $this->strategy?->value, // null until the files are counted
            'submitted_by' => new UserResource($this->submitter),
            'error' => $this->error_code ? ['code' => $this->error_code, 'message' => $this->error_message] : null,
            'created_at' => $this->created_at?->toJSON(),

            // The AI review has its own status: it can fail while the rule checks succeed (F20).
            'ai_status' => $this->ai_status->value,
            'ai_error' => $this->ai_error_code ? ['code' => $this->ai_error_code, 'message' => $this->ai_error_message] : null,
            'can_retry_ai' => $this->canRetry($request),
        ];
    }

    private function canRetry(Request $request): bool
    {
        $user = $request->user();
        $role = RepositoryMember::where('repository_id', $this->repository_id)->where('user_id', $user->id)->first();
        if (! ($role && $role->role->value == 'maintainer') && $this->submitted_by != $user->id) {
            return false;
        }

        $changelog = Changelog::where('analysis_id', $this->id)->first();
        if ($this->status->value != 'done' || $this->ai_status->value != 'failed' || ($changelog && $changelog->status->value == 'approved')) {
            return false;
        }

        return true;
    }
}
