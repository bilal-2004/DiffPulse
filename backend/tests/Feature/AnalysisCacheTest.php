<?php

namespace Tests\Feature;

use App\Enums\AnalysisStatus;
use App\Enums\Role;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 6: the same pull request at the same commit is not
 * analyzed twice (F14). GitHub is faked; the queue is "sync", so each
 * new analysis runs straight away inside the POST request.
 */
class AnalysisCacheTest extends TestCase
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

    /** Pretend GitHub has PR #7 whose latest commit is $sha. */
    private function fakePullRequestAt(string $sha): void
    {
        Http::fake([
            'api.github.com/repos/acme/shop/pulls/7/files*' => Http::response([
                ['filename' => 'src/a.php', 'status' => 'modified', 'additions' => 3, 'deletions' => 0, 'patch' => '@@ -1 +1 @@'],
            ]),
            'api.github.com/repos/acme/shop/pulls/7' => Http::response(['title' => 'Add checkout page', 'head' => ['sha' => $sha]]),
        ]);
    }

    private function submit()
    {
        return $this->postJson("/api/repositories/{$this->repository->id}/analyses", ['pr_url' => self::PR_URL]);
    }

    /** How many times the changed files were downloaded, i.e. how many analyses really ran. */
    private function fileDownloads(): int
    {
        return Http::recorded(fn (Request $request) => str_contains($request->url(), '/files'))->count();
    }

    public function test_the_same_commit_is_not_analyzed_twice(): void
    {
        $this->fakePullRequestAt(str_repeat('a', 40));

        $first = $this->submit()->assertCreated()->json('id');
        $second = $this->submit()->assertOk()->json('id');

        $this->assertSame($first, $second);
        $this->assertSame(1, Analysis::count());
        $this->assertSame(1, $this->fileDownloads());
    }

    public function test_the_saved_analysis_keeps_the_commit_it_was_made_for(): void
    {
        $this->fakePullRequestAt(str_repeat('b', 40));

        $id = $this->submit()->assertCreated()->json('id');

        $this->assertSame(str_repeat('b', 40), Analysis::find($id)->head_sha);
    }

    public function test_a_new_commit_is_analyzed_again(): void
    {
        Analysis::factory()->done()->create([
            'repository_id' => $this->repository->id, 'pr_number' => 7, 'head_sha' => str_repeat('a', 40),
        ]);
        $this->fakePullRequestAt(str_repeat('c', 40)); // someone pushed a new commit

        $this->submit()->assertCreated();

        $this->assertSame(2, Analysis::count());
    }

    public function test_an_analysis_that_is_still_running_is_reused(): void
    {
        $running = Analysis::factory()->create([
            'repository_id' => $this->repository->id, 'pr_number' => 7,
            'head_sha' => str_repeat('a', 40), 'status' => AnalysisStatus::Checking,
        ]);
        $this->fakePullRequestAt(str_repeat('a', 40));

        $this->submit()->assertOk()->assertJsonPath('id', $running->id);

        $this->assertSame(1, Analysis::count());
    }

    public function test_a_failed_analysis_is_not_reused(): void
    {
        Analysis::factory()->create([
            'repository_id' => $this->repository->id, 'pr_number' => 7,
            'head_sha' => str_repeat('a', 40), 'status' => AnalysisStatus::Failed,
        ]);
        $this->fakePullRequestAt(str_repeat('a', 40));

        $this->submit()->assertCreated();

        $this->assertSame(2, Analysis::count());
    }

    public function test_another_repositorys_analysis_of_the_same_commit_is_not_reused(): void
    {
        $other = Repository::factory()->create();
        Analysis::factory()->done()->create(['repository_id' => $other->id, 'pr_number' => 7, 'head_sha' => str_repeat('a', 40)]);
        $this->fakePullRequestAt(str_repeat('a', 40));

        $this->submit()->assertCreated();
    }

    public function test_when_github_cannot_answer_the_analysis_still_starts_and_reports_the_problem(): void
    {
        Queue::fake();
        Http::fake(['api.github.com/*' => Http::response(['message' => 'rate limit'], 403, ['X-RateLimit-Remaining' => '0'])]);

        $this->submit()->assertCreated()->assertJsonPath('status', 'queued');
    }
}
