<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Analysis;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 1: add a repository, list my repositories, repository details (F4, F5, F6).
 *
 * GitHub is never really called. Http::fake() answers instead, so the
 * tests work offline and always give the same result.
 */
class RepositoryTest extends TestCase
{
    use RefreshDatabase;

    private User $ali;

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests(); // fail loudly if a test forgets to fake GitHub
        $this->ali = User::factory()->create();
        Sanctum::actingAs($this->ali); // log in as Ali for every request
    }

    /** Pretend GitHub has this public repository. */
    private function fakePublicRepo(string $owner = 'laravel', string $name = 'framework'): void
    {
        Http::fake([
            'api.github.com/repos/*' => Http::response([
                'name' => $name,
                'private' => false,
                'html_url' => "https://github.com/{$owner}/{$name}",
                'owner' => ['login' => $owner],
            ]),
        ]);
    }

    /** Make a repository where $user has $role. */
    private function repoWith(User $user, Role $role, array $attributes = []): Repository
    {
        $repository = Repository::factory()->create($attributes);
        $repository->members()->attach($user->id, ['role' => $role->value]);

        return $repository;
    }

    // ---------------- Add a repository (F4, F5) ----------------

    public function test_a_user_can_add_a_public_repository_and_becomes_its_maintainer(): void
    {
        $this->fakePublicRepo();

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework'])
            ->assertCreated()
            ->assertExactJson([
                'id' => Repository::first()->id,
                'owner' => 'laravel',
                'name' => 'framework',
                'url' => 'https://github.com/laravel/framework',
                'my_role' => 'maintainer',
                'pending_findings' => 0,
                'last_analysis_at' => null,
            ]);

        $this->assertTrue($this->ali->isMaintainerOf(Repository::first()));
    }

    public function test_the_names_are_saved_the_way_github_spells_them(): void
    {
        $this->fakePublicRepo('Laravel', 'Framework');

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework.git/'])
            ->assertCreated()
            ->assertJsonPath('owner', 'Laravel')
            ->assertJsonPath('url', 'https://github.com/Laravel/Framework');
    }

    public function test_an_invalid_link_is_rejected_without_asking_github(): void
    {
        Http::fake();

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework/pull/12'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonStructure(['error' => ['fields' => ['url']]]);

        Http::assertNothingSent();
    }

    public function test_a_private_or_missing_repository_is_rejected(): void
    {
        Http::fake(['api.github.com/*' => Http::response(['message' => 'Not Found'], 404)]);

        $this->postJson('/api/repositories', ['url' => 'https://github.com/someone/secret'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'PRIVATE_REPOSITORY')
            ->assertJsonPath('error.fields.url.0', 'This repository is private or does not exist on GitHub.');

        $this->assertDatabaseCount('repositories', 0);
    }

    public function test_a_repository_cannot_be_added_twice(): void
    {
        Repository::factory()->create(['owner' => 'laravel', 'name' => 'framework']);
        Http::fake();

        $this->postJson('/api/repositories', ['url' => 'https://github.com/Laravel/Framework'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonPath('error.fields.url.0', 'This repository is already registered. Ask its Maintainer to add you as a member.');

        Http::assertNothingSent();
    }

    public function test_github_rate_limit_is_reported_as_rate_limited(): void
    {
        Http::fake(['api.github.com/*' => Http::response(['message' => 'API rate limit exceeded'], 403, ['X-RateLimit-Remaining' => '0'])]);

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework'])
            ->assertStatus(429)
            ->assertJsonPath('error.code', 'RATE_LIMITED');
    }

    public function test_githubs_short_slow_down_limit_is_also_reported_as_rate_limited(): void
    {
        Http::fake(['api.github.com/*' => Http::response(['message' => 'secondary rate limit'], 403, ['Retry-After' => '60'])]);

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework'])
            ->assertStatus(429)
            ->assertJsonPath('error.code', 'RATE_LIMITED');
    }

    public function test_a_github_error_is_reported_as_unavailable_under_the_url_field(): void
    {
        Http::fake(['api.github.com/*' => Http::response('Server error', 500)]);

        $this->postJson('/api/repositories', ['url' => 'https://github.com/laravel/framework'])
            ->assertStatus(502)
            ->assertJsonPath('error.code', 'GITHUB_UNAVAILABLE')
            ->assertJsonPath('error.fields.url.0', 'GitHub could not be reached. Please try again in a moment.');
    }

    // ---------------- Dashboard list (F6) ----------------

    public function test_the_dashboard_lists_only_my_repositories_with_role_pending_count_and_last_analysis(): void
    {
        $mine = $this->repoWith($this->ali, Role::Developer);
        $this->repoWith(User::factory()->create(), Role::Maintainer); // someone else's: must not appear

        $analysis = Analysis::factory()->create(['repository_id' => $mine->id, 'created_at' => '2026-12-14 10:00:00']);
        Finding::factory()->count(2)->create(['analysis_id' => $analysis->id, 'status' => 'pending']);
        Finding::factory()->create(['analysis_id' => $analysis->id, 'status' => 'accepted']);

        $this->getJson('/api/repositories')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $mine->id)
            ->assertJsonPath('0.my_role', 'developer')
            ->assertJsonPath('0.pending_findings', 2)
            ->assertJsonPath('0.last_analysis_at', '2026-12-14T10:00:00.000000Z');
    }

    public function test_the_dashboard_is_an_empty_list_for_a_new_user(): void
    {
        $this->getJson('/api/repositories')->assertOk()->assertExactJson([]);
    }

    // ---------------- Repository details ----------------

    public function test_a_member_can_open_a_repository(): void
    {
        $repository = $this->repoWith($this->ali, Role::Maintainer);

        $this->getJson("/api/repositories/{$repository->id}")
            ->assertOk()
            ->assertJsonPath('id', $repository->id)
            ->assertJsonPath('my_role', 'maintainer');
    }

    public function test_a_non_member_gets_forbidden(): void
    {
        $repository = $this->repoWith(User::factory()->create(), Role::Maintainer);

        $this->getJson("/api/repositories/{$repository->id}")
            ->assertForbidden()
            ->assertJsonPath('error.code', 'FORBIDDEN');
    }

    public function test_a_missing_repository_gets_not_found(): void
    {
        $this->getJson('/api/repositories/999')
            ->assertNotFound()
            ->assertJsonPath('error.code', 'NOT_FOUND');
    }

    public function test_a_logged_out_visitor_cannot_see_repositories(): void
    {
        $this->app['auth']->forgetGuards(); // undo Sanctum::actingAs from setUp

        $this->getJson('/api/repositories')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'UNAUTHENTICATED');
    }
}
