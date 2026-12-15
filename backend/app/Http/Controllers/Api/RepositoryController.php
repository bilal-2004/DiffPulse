<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Repositories\StoreRepositoryRequest;
use App\Http\Resources\RepositoryResource;
use App\Models\Repository;
use App\Services\RepositoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

/**
 * The repository endpoints (F4, F5, F6). Like AuthController, it only
 * connects HTTP to RepositoryService and shapes the response.
 */
class RepositoryController extends Controller
{
    public function __construct(private readonly RepositoryService $repositories) {}

    /** GET /api/repositories  ->  200 [ Repository, ... ]  (the dashboard) */
    public function index(Request $request): AnonymousResourceCollection
    {
        return RepositoryResource::collection($this->repositories->listFor($request->user()));
    }

    /** POST /api/repositories { url }  ->  201 Repository */
    public function store(StoreRepositoryRequest $request): JsonResponse
    {
        $repository = $this->repositories->add($request->user(), $request->githubUrl());

        return (new RepositoryResource($repository))->response()->setStatusCode(201);
    }

    /** GET /api/repositories/{id}  ->  200 Repository, 403 if not a member, 404 if missing */
    public function show(Repository $repository): RepositoryResource
    {
        Gate::authorize('view', $repository); // runs RepositoryPolicy::view()

        return new RepositoryResource($this->repositories->withDashboardStats($repository));
    }
}
