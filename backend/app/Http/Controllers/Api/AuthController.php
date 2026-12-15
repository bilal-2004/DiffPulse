<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * The account endpoints (F1, F2, F3).
 *
 * Each method is short on purpose: the FormRequest has already checked
 * the input, and AuthService does the real work. The controller only
 * connects HTTP to the service and shapes the response.
 */
class AuthController extends Controller
{
    /** Laravel creates the AuthService and passes it in ("dependency injection"). */
    public function __construct(private readonly AuthService $auth) {}

    /** POST /api/auth/register  ->  201 { token, user } */
    public function register(RegisterRequest $request): JsonResponse
    {
        $result = $this->auth->register($request->validated());

        return $this->tokenResponse($result['user'], $result['token'], 201);
    }

    /** POST /api/auth/login  ->  200 { token, user }, or 401 UNAUTHENTICATED */
    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->auth->login($request->validated('email'), $request->validated('password'));

        return $this->tokenResponse($result['user'], $result['token']);
    }

    /** POST /api/auth/logout  ->  204 (no content) */
    public function logout(Request $request): Response
    {
        $this->auth->logout($request->user());

        return response()->noContent();
    }

    /** GET /api/me  ->  200 { id, name, email } */
    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    /** The { token, user } shape the frontend's AuthResponse type expects. */
    private function tokenResponse(User $user, string $token, int $status = 200): JsonResponse
    {
        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
        ], $status);
    }
}
