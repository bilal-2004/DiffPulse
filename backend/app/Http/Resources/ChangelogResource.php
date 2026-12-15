<?php

namespace App\Http\Resources;

use App\Models\Changelog;
use App\Services\ChangelogService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The changelog, in the shape of the frontend's Changelog type (F23, F24):
 * { markdown_body, status, approved_by, approved_at, can_approve, blocking_reason }
 *
 * @mixin Changelog
 */
class ChangelogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $blockingReason = app(ChangelogService::class)->blockingReason($this->resource, $request->user());

        return [
            'markdown_body' => $this->markdown_body,
            'status' => $this->status->value,
            'approved_by' => $this->approver ? new UserResource($this->approver) : null,
            'approved_at' => $this->approved_at?->toJSON(),
            // The Approve button is enabled only when there is nothing blocking it for THIS user.
            'can_approve' => $blockingReason === null,
            'blocking_reason' => $blockingReason,
        ];
    }
}
