<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Analyses\SubmitAnalysisRequest;
use App\Http\Resources\AnalysisResource;
use App\Jobs\RetryAiReview;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\RepositoryMember;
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

    /** POST /api/repositories/{id}/analyses { pr_url }  ->  201 Analysis (status "queued") */
    public function store(SubmitAnalysisRequest $request, Repository $repository): JsonResponse
    {
        // SubmitAnalysisRequest has already checked membership and the link.
        $analysis = $this->analyses->submit($repository, $request->user(), $request->pullRequestUrl());

        return (new AnalysisResource($analysis->load('submitter')))->response()->setStatusCode(201);
    }

    /** GET /api/analyses/{id}  ->  200 Analysis. The progress screen asks this every 2 seconds (F13). */
    public function show(Analysis $analysis): AnalysisResource
    {
        Gate::authorize('view', $analysis->repository);

        return new AnalysisResource($analysis->load('submitter'));
    }

    /** POST /api/analyses/{id}/retry-ai */
    public function retryAi(Analysis $analysis)
    {
        Gate::authorize('view', $analysis->repository);
        $user = request()->user();

        $role = RepositoryMember::where('repository_id', $analysis->repository_id)->where('user_id', $user->id)->first();
        if (! ($role && $role->role->value == 'maintainer') && $analysis->submitted_by != $user->id) {
            return response()->json(['error' => ['code' => 'AI_RETRY_NOT_ALLOWED', 'message' => 'Only the Maintainer or the person who submitted this pull request can retry the AI review.']], 409);
        }

        if ($analysis->status->value == 'done' && ($analysis->ai_status->value == 'pending' || $analysis->ai_status->value == 'running')) {
            return response()->json(['error' => ['code' => 'AI_RETRY_IN_PROGRESS', 'message' => 'The AI review is already running. Please wait for it to finish.']], 409);
        }

        $changelog = Changelog::where('analysis_id', $analysis->id)->first();
        if ($analysis->status->value != 'done' || $analysis->ai_status->value != 'failed' || ($changelog && $changelog->status->value == 'approved')) {
            return response()->json(['error' => ['code' => 'AI_RETRY_NOT_ALLOWED', 'message' => 'The AI review can only be retried after it has failed.']], 409);
        }

        $analysis->update(['ai_status' => 'pending', 'ai_error_code' => null, 'ai_error_message' => null]);
        RetryAiReview::dispatch($analysis);

        return new AnalysisResource($analysis->refresh()->load('submitter'));
    }
}
