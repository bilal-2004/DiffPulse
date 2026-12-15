<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Enums\ChangelogStatus;
use App\Enums\Role;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 5: the AI review (F20) and Retry AI.
 * The AI is the FakeAiReviewer from TestCase, never the real one.
 */
class AiReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $maintainer;

    private User $developer;

    private Repository $repository;

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();

        $this->maintainer = User::factory()->create();
        $this->developer = User::factory()->create();
        $this->repository = Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);
        $this->repository->members()->attach($this->maintainer->id, ['role' => Role::Maintainer->value]);
        $this->repository->members()->attach($this->developer->id, ['role' => Role::Developer->value]);
    }

    /** Pretend GitHub has PR #5 with these files: [path => changed lines]. */
    private function fakeGitHub(array $files): void
    {
        $items = [];
        foreach ($files as $path => $lines) {
            $items[] = ['filename' => $path, 'status' => 'modified', 'additions' => $lines, 'deletions' => 0, 'patch' => "@@ -1,1 +1,2 @@\n context\n+\$x = 1;"];
        }

        Http::fake([
            'api.github.com/repos/acme/shop/pulls/5/files*' => Http::response($items),
            'api.github.com/repos/acme/shop/pulls/5' => Http::response(['title' => 'Checkout', 'head' => ['sha' => 'abc']]),
        ]);
    }

    private function submitAs(User $user): int
    {
        Sanctum::actingAs($user);

        return $this->postJson("/api/repositories/{$this->repository->id}/analyses", ['pr_url' => 'https://github.com/acme/shop/pull/5'])
            ->assertCreated()->json('id');
    }

    // ---------------- The AI review in the pipeline ----------------

    public function test_a_small_pr_gets_one_ai_call_and_its_findings_and_summary_are_saved(): void
    {
        $this->fakeGitHub(['src/cart.php' => 10, 'tests/CartTest.php' => 5]);
        $this->fakeAi->findings = [['src/cart.php', 2, 'medium', 'bug', 'Total can be negative.']];

        $id = $this->submitAs($this->maintainer);

        $this->getJson("/api/analyses/{$id}")
            ->assertJsonPath('status', 'done')
            ->assertJsonPath('ai_status', 'completed')
            ->assertJsonPath('ai_error', null)
            ->assertJsonPath('can_retry_ai', false);

        $this->assertCount(1, $this->fakeAi->reviewCalls); // single pass = one request
        $finding = Finding::where('source', 'ai_review')->sole();
        $this->assertSame(['src/cart.php', 2, 'medium', '[bug] Total can be negative.'],
            [$finding->file_path, $finding->line, $finding->severity->value, $finding->message]);
        $this->assertStringContainsString('Fake summary of 2 file(s).', Analysis::find($id)->summary);
    }

    public function test_a_large_pr_is_reviewed_file_by_file_then_summarized(): void
    {
        $this->fakeGitHub(['src/a.php' => 200, 'src/b.php' => 150, 'tests/ATest.php' => 10]);

        $id = $this->submitAs($this->maintainer);

        $this->assertSame('map_reduce', Analysis::find($id)->strategy->value);
        $this->assertSame([['src/a.php'], ['src/b.php'], ['tests/ATest.php']], $this->fakeAi->reviewCalls); // map, biggest first
        $this->assertSame(1, $this->fakeAi->summarizeCalls);                                              // reduce
        $this->assertStringStartsWith('Fake overall summary.', Analysis::find($id)->summary);
    }

    public function test_ai_findings_about_files_not_in_the_pr_are_ignored(): void
    {
        $this->fakeGitHub(['src/cart.php' => 10, 'tests/CartTest.php' => 5]);
        $this->fakeAi->findings = [['not/in/pr/ghost.php', 1, 'high', 'bug', 'Made up.']];

        $this->submitAs($this->maintainer);

        $this->assertSame(0, Finding::where('source', 'ai_review')->count());
    }

    public function test_when_the_ai_fails_the_rule_findings_still_appear_and_retry_is_offered(): void
    {
        $this->fakeGitHub(['src/cart.php' => 10]); // no tests changed -> a missing_tests rule finding
        $this->fakeAi->failWith = 'AI review is not set up yet: add ANTHROPIC_API_KEY to backend/.env.';

        $id = $this->submitAs($this->developer);

        $this->getJson("/api/analyses/{$id}")
            ->assertJsonPath('status', 'done')
            ->assertJsonPath('ai_status', 'failed')
            ->assertJsonPath('ai_error.code', 'AI_UNAVAILABLE')
            ->assertJsonPath('can_retry_ai', true); // the developer submitted it

        $this->assertSame(1, Finding::where('analysis_id', $id)->where('source', 'missing_tests')->count());
    }

    // ---------------- Retry AI ----------------

    public function test_retry_runs_only_the_ai_again(): void
    {
        $this->fakeGitHub(['src/cart.php' => 10]);
        $this->fakeAi->failWith = 'Down.';
        $id = $this->submitAs($this->maintainer);
        $ruleFindings = Finding::where('analysis_id', $id)->count();

        $this->fakeAi->failWith = null; // the AI works again
        $this->fakeAi->findings = [['src/cart.php', 2, 'low', 'code_smell', 'Name is unclear.']];

        $this->postJson("/api/analyses/{$id}/retry-ai")->assertOk();

        $this->getJson("/api/analyses/{$id}")->assertJsonPath('ai_status', 'completed')->assertJsonPath('ai_error', null);
        $this->assertSame($ruleFindings + 1, Finding::where('analysis_id', $id)->count()); // rule findings not repeated
    }

    public function test_retry_is_refused_when_the_ai_did_not_fail(): void
    {
        $analysis = $this->analysisWith(AiStatus::Completed, $this->maintainer);
        Sanctum::actingAs($this->maintainer);

        $this->postJson("/api/analyses/{$analysis->id}/retry-ai")
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'AI_RETRY_NOT_ALLOWED');
    }

    public function test_retry_is_refused_while_the_ai_is_running(): void
    {
        $analysis = $this->analysisWith(AiStatus::Running, $this->maintainer);
        Sanctum::actingAs($this->maintainer);

        $this->postJson("/api/analyses/{$analysis->id}/retry-ai")
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'AI_RETRY_IN_PROGRESS');
    }

    public function test_a_developer_cannot_retry_someone_elses_analysis(): void
    {
        $analysis = $this->analysisWith(AiStatus::Failed, $this->maintainer);
        Sanctum::actingAs($this->developer);

        $this->getJson("/api/analyses/{$analysis->id}")->assertJsonPath('can_retry_ai', false);
        $this->postJson("/api/analyses/{$analysis->id}/retry-ai")->assertJsonPath('error.code', 'AI_RETRY_NOT_ALLOWED');
    }

    public function test_retry_is_refused_once_the_changelog_is_approved(): void
    {
        $analysis = $this->analysisWith(AiStatus::Failed, $this->maintainer);
        Changelog::factory()->create(['analysis_id' => $analysis->id, 'status' => ChangelogStatus::Approved]);
        Sanctum::actingAs($this->maintainer);

        $this->getJson("/api/analyses/{$analysis->id}")->assertJsonPath('can_retry_ai', false);
        $this->postJson("/api/analyses/{$analysis->id}/retry-ai")->assertStatus(409);
    }

    private function analysisWith(AiStatus $aiStatus, User $submitter): Analysis
    {
        return Analysis::factory()->create([
            'repository_id' => $this->repository->id,
            'submitted_by' => $submitter->id,
            'status' => AnalysisStatus::Done,
            'ai_status' => $aiStatus,
        ]);
    }
}
