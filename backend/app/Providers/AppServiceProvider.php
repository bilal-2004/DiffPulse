<?php

namespace App\Providers;

use App\Services\Ai\AiReviewer;
use App\Services\Ai\ClaudeReviewer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // "When a class asks for an AiReviewer, give it a ClaudeReviewer."
        // Tests swap this for a fake reviewer, so they never call the real AI.
        $this->app->bind(AiReviewer::class, ClaudeReviewer::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Send resources as plain JSON ({ "id": 1, ... }) instead of
        // wrapping them in { "data": ... }, because the frontend expects that.
        JsonResource::withoutWrapping();

        // Login limit: 5 attempts per minute per email + IP address.
        // Slows down anyone trying to guess passwords.
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip());
        });
    }
}
