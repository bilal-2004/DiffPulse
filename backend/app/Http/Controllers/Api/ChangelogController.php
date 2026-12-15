<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Changelogs\UpdateChangelogRequest;
use App\Http\Resources\ChangelogResource;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Services\ChangelogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * The Changelog tab endpoints (F23, F24).
 */
class ChangelogController extends Controller
{
    public function __construct(private readonly ChangelogService $changelogs) {}

    /** GET /api/analyses/{id}/changelog  ->  200 Changelog (any member; the draft is written on first open) */
    public function show(Analysis $analysis): JsonResponse
    {
        Gate::authorize('view', $analysis);

        return $this->respond($this->changelogs->get($analysis));
    }

    /** PUT /api/analyses/{id}/changelog  { markdown_body }  ->  200 Changelog (Maintainer) */
    public function update(UpdateChangelogRequest $request, Analysis $analysis): JsonResponse
    {
        return $this->respond($this->changelogs->update($analysis, $request->validated('markdown_body')));
    }

    /** POST /api/analyses/{id}/changelog/approve  ->  200 Changelog with status "approved" (Maintainer) */
    public function approve(Analysis $analysis): JsonResponse
    {
        Gate::authorize('manageChangelog', $analysis->repository);

        return $this->respond($this->changelogs->approve($analysis, request()->user()));
    }

    /**
     * Always 200: the draft may have been created during this request, and
     * Laravel would then answer 201, but to the user it is simply "the changelog".
     */
    private function respond(Changelog $changelog): JsonResponse
    {
        return (new ChangelogResource($changelog))->response()->setStatusCode(200);
    }
}
