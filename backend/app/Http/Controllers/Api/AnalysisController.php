<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\AiRetryNotAllowedException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Analyses\SubmitAnalysisRequest;
use App\Http\Resources\AnalysisResource;
use App\Models\Analysis;
use App\Models\Repository;
use App\Services\AnalysisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

/**
 * The analysis endpoints (F9, F13, F15, F20).
 */
class AnalysisController extends Controller
{
    public function __construct(private readonly AnalysisService $analyses) {}

    /** GET /api/repositories/{id}/analyses  ->  200 [ Analysis, ... ] newest first (any member) */
    public function index(Repository $repository): AnonymousResourceCollection
    {
        Gate::authorize('view', $repository);

        return AnalysisResource::collection($this->analyses->history($repository));
    }

    /**
     * POST /api/repositories/{id}/analyses { pr_url }
     *   ->  201 Analysis (status "queued") for a new analysis
     *   ->  200 Analysis when the same PR at the same commit was already analyzed (F14)
     */
    public function store(SubmitAnalysisRequest $request, Repository $repository): JsonResponse
    {
        // SubmitAnalysisRequest has already checked membership and the link.
        $analysis = $this->analyses->submit($repository, $request->user(), $request->pullRequestUrl());

        return (new AnalysisResource($analysis->load('submitter')))
            ->response()
            ->setStatusCode($analysis->wasRecentlyCreated ? 201 : 200);
    }

    /** GET /api/analyses/{id}  ->  200 Analysis. The progress screen asks this every 2 seconds (F13). */
    public function show(Analysis $analysis): AnalysisResource
    {
        Gate::authorize('view', $analysis); // members of its repository only (AnalysisPolicy)

        return new AnalysisResource($analysis->load('submitter'));
    }

    /** POST /api/analyses/{id}/retry-ai  ->  200 Analysis with ai_status "pending" (Maintainer or submitter) */
    public function retryAi(Analysis $analysis): AnalysisResource
    {
        Gate::authorize('view', $analysis);

        if (! request()->user()->can('retryAi', $analysis)) {
            throw new AiRetryNotAllowedException('Only the Maintainer or the person who submitted this pull request can retry the AI review.');
        }

        return new AnalysisResource($this->analyses->retryAi($analysis)->load('submitter'));
    }
}
