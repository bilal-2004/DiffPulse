<?php

namespace App\Http\Resources;

use App\Models\Finding;
use App\Services\FindingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One finding, in the shape of the frontend's Finding type (F21):
 * { id, file_path, line, severity, source, message, status,
 *   dismiss_reason, reviewed_by, can_triage }
 *
 * @mixin Finding
 */
class FindingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'file_path' => $this->file_path,
            'line' => $this->line, // null = about the whole file
            'severity' => $this->severity->value,
            'source' => $this->source->value,
            'message' => $this->message,
            'status' => $this->status->value,
            'dismiss_reason' => $this->dismiss_reason,
            'reviewed_by' => $this->reviewer ? new UserResource($this->reviewer) : null,
            // True only when the Accept and Dismiss buttons would work for THIS user.
            'can_triage' => app(FindingService::class)->canDecide($this->resource)
                && $request->user()->can('triage', $this->resource),
        ];
    }
}
