<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Jobs\ProcessAnalysis;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 3: submit a PR, fetch it from GitHub, skip noise files,
 * choose the strategy (F9 to F12), plus reading analyses (F13, F15).
 *
 * In tests the queue is "sync", so the background job runs straight away
 * inside the POST request. GitHub is faked with Http::fake().
 */
class AnalysisTest extends TestCase
{
    use RefreshDatabase;

    private User $member;

    private Repository $repository;

    private const PR_URL = 'https://github.com/acme/shop/pull/7';

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();

        $this->member = User::factory()->create();
        $this->repository = Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);
        $this->repository->members()->attach($this->member->id, ['role' => Role::Developer->value]);

        Sanctum::actingAs($this->member);
    }

    /** One item of GitHub's "files" answer. */
    private static function ghFile(string $name, int $additions, int $deletions = 0, ?string $patch = '@@ -1 +1 @@'): array
    {
        return ['filename' => $name, 'status' => 'modified', 'additions' => $additions, 'deletions' => $deletions, 'patch' => $patch];
    }

    /** Pretend GitHub has PR #7 with these files. */
    private function fakePullRequest(array $files): void
    {
        Http::fake([
            'api.github.com/repos/acme/shop/pulls/7/files*' => Http::response($files),
            'api.github.com/repos/acme/shop/pulls/7' => Http::response(['title' => 'Add checkout page', 'head' => ['sha' => str_repeat('a', 40)]]),
        ]);
    }

    private function submit(string $url = self::PR_URL)
    {
        return $this->postJson("/api/repositories/{$this->repository->id}/analyses", ['pr_url' => $url]);
    }

    // ---------------- Submit (F9) ----------------

    public function test_submitting_creates_a_queued_analysis_and_starts_the_background_job(): void
    {
        Queue::fake(); // keep the job waiting, to see the state right after submitting
        $this->fakePullRequest([self::ghFile('src/a.php', 3)]); // read once at submit, for the cache check (F14)

        $this->submit()
            ->assertCreated()
            ->assertJsonPath('status', 'queued')
            ->assertJsonPath('pr_number', 7)
            ->assertJsonPath('pr_title', 'Pull request #7')
            ->assertJsonPath('submitted_by.id', $this->member->id)
            ->assertJsonPath('error', null);

        Queue::assertPushed(ProcessAnalysis::class);
    }

    public function test_a_link_that_is_not_a_pull_request_is_rejected(): void
    {
        $this->submit('https://github.com/acme/shop')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'INVALID_PR_URL')
            ->assertJsonStructure(['error' => ['fields' => ['pr_url']]]);
    }

    public function test_a_pull_request_from_another_repository_is_rejected(): void
    {
        $this->submit('https://github.com/someone/else/pull/7')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'INVALID_PR_URL')
            ->assertJsonPath('error.fields.pr_url.0', 'This pull request is not in acme/shop.');

        $this->assertDatabaseCount('analyses', 0);
    }

    public function test_a_non_member_cannot_submit(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->submit()->assertForbidden();
    }

    // ---------------- Fetch, filter, strategy (F10, F11, F12) ----------------

    public function test_a_small_pr_is_fetched_filtered_and_finished_as_single_pass(): void
    {
        $this->fakePullRequest([
            self::ghFile('src/checkout.php', 40, 5),
            self::ghFile('composer.lock', 900),          // noise: lockfile
            self::ghFile('public/logo.png', 0, 0, null), // noise: image
        ]);

        $id = $this->submit()->assertCreated()->json('id');

        $this->getJson("/api/analyses/{$id}")
            ->assertOk()
            ->assertJsonPath('status', 'done')
            ->assertJsonPath('pr_title', 'Add checkout page')
            ->assertJsonPath('files_total', 1)   // only the PHP file is kept
            ->assertJsonPath('files_done', 1)
            ->assertJsonPath('strategy', 'single_pass');

        $this->assertSame(str_repeat('a', 40), Analysis::find($id)->head_sha);
    }

    public function test_a_pr_with_300_or_more_changed_lines_uses_map_reduce(): void
    {
        $this->fakePullRequest([self::ghFile('src/a.php', 200), self::ghFile('src/b.php', 50, 50)]);

        $id = $this->submit()->json('id');

        $this->assertSame('map_reduce', $this->getJson("/api/analyses/{$id}")->json('strategy'));
    }

    public function test_a_pr_with_only_noise_files_fails_with_empty_diff(): void
    {
        $this->fakePullRequest([self::ghFile('package-lock.json', 500)]);

        $id = $this->submit()->json('id');

        $this->getJson("/api/analyses/{$id}")
            ->assertJsonPath('status', 'failed')
            ->assertJsonPath('error.code', 'EMPTY_DIFF');
    }

    public function test_a_missing_pull_request_fails_with_pr_not_found(): void
    {
        Http::fake(['api.github.com/*' => Http::response(['message' => 'Not Found'], 404)]);

        $id = $this->submit()->json('id');

        $this->getJson("/api/analyses/{$id}")
            ->assertJsonPath('status', 'failed')
            ->assertJsonPath('error.code', 'PR_NOT_FOUND');
    }

    public function test_the_github_rate_limit_fails_the_analysis_with_rate_limited(): void
    {
        Http::fake(['api.github.com/*' => Http::response(['message' => 'rate limit'], 403, ['X-RateLimit-Remaining' => '0'])]);

        $id = $this->submit()->json('id');

        $this->getJson("/api/analyses/{$id}")->assertJsonPath('error.code', 'RATE_LIMITED');
    }

    public function test_the_useful_files_are_kept_for_the_changelog(): void
    {
        $this->fakePullRequest([
            ['filename' => 'src/new.php', 'status' => 'added', 'additions' => 5, 'deletions' => 0, 'patch' => '@@ -0,0 +1 @@'],
            ['filename' => 'package-lock.json', 'status' => 'modified', 'additions' => 900, 'deletions' => 0, 'patch' => '@@ -1 +1 @@'],
        ]);

        $id = $this->submit()->json('id');

        $this->assertSame(
            [['path' => 'src/new.php', 'status' => 'added', 'additions' => 5, 'deletions' => 0]],
            Analysis::find($id)->changed_files,
        );
    }

    public function test_files_are_read_page_by_page(): void
    {
        $page1 = array_map(fn ($i) => self::ghFile("src/f{$i}.php", 1), range(1, 100));
        Http::fake([
            'api.github.com/repos/acme/shop/pulls/7/files?per_page=100&page=1' => Http::response($page1),
            'api.github.com/repos/acme/shop/pulls/7/files?per_page=100&page=2' => Http::response([self::ghFile('src/last.php', 1)]),
            'api.github.com/repos/acme/shop/pulls/7' => Http::response(['title' => 'Big PR', 'head' => ['sha' => 'abc']]),
        ]);

        $id = $this->submit()->json('id');

        $this->assertSame(101, $this->getJson("/api/analyses/{$id}")->json('files_total'));
    }

    // ---------------- Reading analyses (F13, F15) ----------------

    public function test_the_history_is_newest_first(): void
    {
        $old = Analysis::factory()->create(['repository_id' => $this->repository->id, 'created_at' => now()->subDay()]);
        $new = Analysis::factory()->create(['repository_id' => $this->repository->id]);

        $this->getJson("/api/repositories/{$this->repository->id}/analyses")
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.id', $new->id)
            ->assertJsonPath('1.id', $old->id)
            ->assertJsonStructure([['submitted_by' => ['id', 'name', 'email']]]);
    }

    public function test_a_non_member_cannot_open_an_analysis(): void
    {
        $analysis = Analysis::factory()->create(['repository_id' => $this->repository->id]);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/analyses/{$analysis->id}")->assertForbidden();
    }
}
