<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Members\AddMemberRequest;
use App\Http\Resources\MemberResource;
use App\Models\Repository;
use App\Models\User;
use App\Services\MemberService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * The Members tab endpoints (F7, F8).
 * Each method first asks RepositoryPolicy whether the user is allowed,
 * then lets MemberService do the work.
 */
class MemberController extends Controller
{
    public function __construct(private readonly MemberService $members) {}

    /** GET /api/repositories/{id}/members  ->  200 [ { id, name, email, role }, ... ]  (any member) */
    public function index(Repository $repository): AnonymousResourceCollection
    {
        Gate::authorize('view', $repository);

        return MemberResource::collection($this->members->list($repository));
    }

    /** POST /api/repositories/{id}/members { email }  ->  201 { id, name, email, role }  (Maintainer only) */
    public function store(AddMemberRequest $request, Repository $repository): JsonResponse
    {
        // AddMemberRequest has already checked that this user is a Maintainer.
        $member = $this->members->add($repository, $request->validated('email'));

        return (new MemberResource($member))->response()->setStatusCode(201);
    }

    /** DELETE /api/repositories/{id}/members/{userId}  ->  204  (Maintainer only) */
    public function destroy(Repository $repository, User $user): Response
    {
        Gate::authorize('manageMembers', $repository);

        $this->members->remove($repository, $user);

        return response()->noContent();
    }
}
