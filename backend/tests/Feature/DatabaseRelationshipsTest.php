<?php

namespace Tests\Feature;

use App\Enums\AnalysisStrategy;
use App\Enums\CheckSource;
use App\Enums\FindingStatus;
use App\Enums\Role;
use App\Enums\Severity;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Checks that the tables, models and relationships from Step 1 work.
 * Run with:  php artisan test
 */
class DatabaseRelationshipsTest extends TestCase
{
    use RefreshDatabase; // gives every test a fresh, empty database

    public function test_a_user_can_have_different_roles_in_different_repositories(): void
    {
        $user = User::factory()->create();
        $repoA = Repository::factory()->create();
        $repoB = Repository::factory()->create();

        $repoA->members()->attach($user->id, ['role' => Role::Maintainer]);
        $repoB->members()->attach($user->id, ['role' => Role::Developer]);

        $this->assertSame(Role::Maintainer, $user->roleIn($repoA));
        $this->assertSame(Role::Developer, $user->roleIn($repoB));
        $this->assertCount(2, $user->repositories);
    }

    public function test_a_user_cannot_be_added_to_the_same_repository_twice(): void
    {
        $user = User::factory()->create();
        $repo = Repository::factory()->create();
        $repo->members()->attach($user->id, ['role' => Role::Developer]);

        $this->expectException(QueryException::class);
        $repo->members()->attach($user->id, ['role' => Role::Developer]);
    }

    public function test_the_same_github_repository_cannot_be_added_twice(): void
    {
        Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);

        $this->expectException(QueryException::class);
        Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);
    }

    public function test_user_emails_must_be_unique(): void
    {
        User::factory()->create(['email' => 'same@example.com']);

        $this->expectException(QueryException::class);
        User::factory()->create(['email' => 'same@example.com']);
    }

    public function test_maintainers_relationship_only_returns_maintainers(): void
    {
        $repo = Repository::factory()->create();
        $maintainer = User::factory()->create();
        $developer = User::factory()->create();
        $repo->members()->attach($maintainer->id, ['role' => Role::Maintainer]);
        $repo->members()->attach($developer->id, ['role' => Role::Developer]);

        $this->assertEquals([$maintainer->id], $repo->maintainers->pluck('id')->all());
    }

    public function test_a_new_analysis_starts_queued_with_ai_pending(): void
    {
        $analysis = Analysis::factory()->create()->fresh();

        $this->assertSame('queued', $analysis->status->value);
        $this->assertSame('pending', $analysis->ai_status->value);
        $this->assertSame(0, $analysis->files_done);
        $this->assertFalse($analysis->isFinished());
    }

    public function test_pending_high_findings_are_counted_for_changelog_approval(): void
    {
        $analysis = Analysis::factory()->done()->create();
        Finding::factory()->secretLeak()->create(['analysis_id' => $analysis->id]);
        Finding::factory()->secretLeak()->create([
            'analysis_id' => $analysis->id,
            'status' => FindingStatus::Accepted,
        ]);
        Finding::factory()->create(['analysis_id' => $analysis->id]); // a Low one

        $this->assertSame(1, $analysis->pendingHighFindingsCount());
    }

    public function test_repository_counts_pending_findings_across_all_its_analyses(): void
    {
        $repo = Repository::factory()->create();
        $first = Analysis::factory()->create(['repository_id' => $repo->id]);
        $second = Analysis::factory()->create(['repository_id' => $repo->id]);
        Finding::factory()->count(2)->create(['analysis_id' => $first->id]);
        Finding::factory()->create(['analysis_id' => $second->id]);
        Finding::factory()->create(['analysis_id' => $second->id, 'status' => FindingStatus::Dismissed]);

        $this->assertSame(3, $repo->pendingFindingsCount());
    }

    public function test_an_analysis_has_one_changelog_with_an_approver(): void
    {
        $maintainer = User::factory()->create();
        $changelog = Changelog::factory()->create([
            'status' => 'approved',
            'approved_by' => $maintainer->id,
            'approved_at' => now(),
        ]);

        $this->assertTrue($changelog->analysis->changelog->is($changelog));
        $this->assertTrue($changelog->approver->is($maintainer));
        $this->assertTrue($changelog->isApproved());
    }

    public function test_deleting_a_repository_deletes_its_analyses_findings_and_members(): void
    {
        $repo = Repository::factory()->create();
        $repo->members()->attach(User::factory()->create()->id, ['role' => Role::Maintainer]);
        $analysis = Analysis::factory()->create(['repository_id' => $repo->id]);
        Finding::factory()->create(['analysis_id' => $analysis->id]);
        Changelog::factory()->create(['analysis_id' => $analysis->id]);

        $repo->delete();

        $this->assertDatabaseCount('repository_members', 0);
        $this->assertDatabaseCount('analyses', 0);
        $this->assertDatabaseCount('findings', 0);
        $this->assertDatabaseCount('changelogs', 0);
    }

    public function test_enums_hold_the_rules_from_the_brief(): void
    {
        $this->assertSame(Severity::High, CheckSource::SecretLeak->defaultSeverity());
        $this->assertSame(Severity::Medium, CheckSource::MissingTests->defaultSeverity());
        $this->assertNull(CheckSource::AiReview->defaultSeverity());
        $this->assertSame(AnalysisStrategy::SinglePass, AnalysisStrategy::forChangedLines(299));
        $this->assertSame(AnalysisStrategy::MapReduce, AnalysisStrategy::forChangedLines(300));
    }

    public function test_the_demo_seeder_runs(): void
    {
        $this->seed();

        $repo = Repository::first();
        $this->assertCount(2, $repo->members);
        $this->assertSame(42, $repo->latestAnalysis->pr_number);
        $this->assertSame(3, $repo->pendingFindingsCount());
    }
}
