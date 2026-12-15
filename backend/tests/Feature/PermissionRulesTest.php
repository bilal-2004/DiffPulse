<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Analysis;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Tests for the Maintainer / Developer rules in RepositoryPolicy and
 * FindingPolicy (F4, F21, F24). Some are used by later parts, so they
 * are checked here directly with $user->can(...).
 */
class PermissionRulesTest extends TestCase
{
    use RefreshDatabase;

    private User $maintainer;

    private User $developer;

    private User $outsider;

    private Repository $repository;

    protected function setUp(): void
    {
        parent::setUp();

        [$this->maintainer, $this->developer, $this->outsider] = User::factory()->count(3)->create()->all();

        $this->repository = Repository::factory()->create();
        $this->repository->members()->attach($this->maintainer->id, ['role' => Role::Maintainer->value]);
        $this->repository->members()->attach($this->developer->id, ['role' => Role::Developer->value]);
    }

    /** A finding on an analysis submitted by $submitter. */
    private function findingSubmittedBy(User $submitter): Finding
    {
        $analysis = Analysis::factory()->create([
            'repository_id' => $this->repository->id,
            'submitted_by' => $submitter->id,
        ]);

        return Finding::factory()->create(['analysis_id' => $analysis->id]);
    }

    public function test_repository_rules_for_each_role(): void
    {
        // [ability, maintainer?, developer?, outsider?]
        $rules = [
            ['view', true, true, false],
            ['manageMembers', true, false, false],
            ['submitAnalysis', true, true, false],
            ['manageChangelog', true, false, false],
        ];

        foreach ($rules as [$ability, $forMaintainer, $forDeveloper, $forOutsider]) {
            $this->assertSame($forMaintainer, $this->maintainer->can($ability, $this->repository), "maintainer: {$ability}");
            $this->assertSame($forDeveloper, $this->developer->can($ability, $this->repository), "developer: {$ability}");
            $this->assertSame($forOutsider, $this->outsider->can($ability, $this->repository), "outsider: {$ability}");
        }
    }

    public function test_a_maintainer_can_triage_findings_on_any_analysis(): void
    {
        $this->assertTrue($this->maintainer->can('triage', $this->findingSubmittedBy($this->maintainer)));
        $this->assertTrue($this->maintainer->can('triage', $this->findingSubmittedBy($this->developer)));
    }

    public function test_a_developer_can_triage_only_analyses_submitted_by_someone_else(): void
    {
        $this->assertTrue($this->developer->can('triage', $this->findingSubmittedBy($this->maintainer)));
        $this->assertFalse($this->developer->can('triage', $this->findingSubmittedBy($this->developer)));
    }

    public function test_an_outsider_can_never_triage(): void
    {
        $this->assertFalse($this->outsider->can('triage', $this->findingSubmittedBy($this->maintainer)));
    }
}
