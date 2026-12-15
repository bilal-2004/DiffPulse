<?php

namespace App\Http\Resources;

use App\Enums\Role;
use App\Models\Repository;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * Matches the frontend's interface Repository
 *   { id, owner, name, url, my_role, pending_findings, last_analysis_at }
 *
 * The two numbers come from RepositoryService, which adds them to the
 * model as pending_findings_count and analyses_max_created_at.
 *
 * @mixin Repository
 */
class RepositoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'owner' => $this->owner,
            'name' => $this->name,
            'url' => $this->url,
            'my_role' => $this->myRole($request)?->value,
            'pending_findings' => (int) ($this->pending_findings_count ?? 0),
            'last_analysis_at' => $this->analyses_max_created_at
                ? Carbon::parse($this->analyses_max_created_at)->toJSON()
                : null,
        ];
    }

    /** In the dashboard list the role is already loaded (->pivot); otherwise look it up. */
    private function myRole(Request $request): ?Role
    {
        return $this->pivot?->role ?? $request->user()->roleIn($this->resource);
    }
}
