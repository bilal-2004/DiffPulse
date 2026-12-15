<?php

namespace Tests;

use App\Services\Ai\AiReviewer;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Tests\Fakes\FakeAiReviewer;

abstract class TestCase extends BaseTestCase
{
    /** The pretend AI used by every test (see setUp). */
    protected FakeAiReviewer $fakeAi;

    protected function setUp(): void
    {
        parent::setUp();

        // Tests must never call the real AI (it costs money and needs internet),
        // even if a real ANTHROPIC_API_KEY is in .env. Use the fake instead.
        $this->fakeAi = new FakeAiReviewer;
        $this->app->instance(AiReviewer::class, $this->fakeAi);
    }
}
