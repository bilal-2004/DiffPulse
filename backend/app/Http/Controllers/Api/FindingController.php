<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Findings\DecideFindingRequest;
use App\Http\Resources\FindingResource;
use App\Models\Analysis;
use App\Models\Finding;
use App\Services\FindingService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

/**
 * The Findings tab endpoints (F21).
 */
class FindingController extends Controller
{
    public function __construct(private readonly FindingService $findings) {}

    /** GET /api/analyses/{id}/findings  ->  200 [ Finding, ... ] ordered by file (any member) */
    public function index(Analysis $analysis): AnonymousResourceCollection
    {
        Gate::authorize('view', $analysis);

        return FindingResource::collection($this->findings->list($analysis));
    }

    /**
     * PATCH /api/findings/{id}  { decision, reason? }  ->  200 Finding
     * DecideFindingRequest has already checked who may decide and the reason.
     */
    public function update(DecideFindingRequest $request, Finding $finding): FindingResource
    {
        $decided = $this->findings->decide($finding, $request->user(), $request->decision(), $request->reason());

        return new FindingResource($decided);
    }
}
