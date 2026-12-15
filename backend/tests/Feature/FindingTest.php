<?php

namespace Tests\Feature;

use App\Enums\FindingStatus;
use App\Enums\Role;
use App\Models\Analysis;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 7: listing findings and accepting or dismissing them (F21).
 *
 * The cast: a Maintainer, Dev A who submitted the PR, and Dev B, another Developer.
 */
class FindingTest extends TestCase
{
    use RefreshDatabase;

    private User $maintainer;

    private User $devA;

    private User $devB;

    private Analysis $analysis;

    private Finding $finding;

    protected function setUp(): void
    {
        parent::setUp();

        $this->maintainer = User::factory()->create();
        $this->devA = User::factory()->create();
        $this->devB = User::factory()->create();

        $repository = Repository::factory()->create();
        $repository->members()->attach($this->maintainer->id, ['role' => Role::Maintainer->value]);
        $repository->members()->attach($this->devA->id, ['role' => Role::Developer->value]);
        $repository->members()->attach($this->devB->id, ['role' => Role::Developer->value]);

        $this->analysis = Analysis::factory()->done()->create(['repository_id' => $repository->id, 'submitted_by' => $this->devA->id]);
        $this->finding = Finding::factory()->create(['analysis_id' => $this->analysis->id]);
    }

    private function decide(User $user, string $decision, ?string $reason = null, ?Finding $finding = null)
    {
        Sanctum::actingAs($user);

        return $this->patchJson('/api/findings/'.($finding ?? $this->finding)->id, array_filter(['decision' => $decision, 'reason' => $reason]));
    }

    // ---------------- Listing ----------------

    public function test_members_see_the_findings_ordered_by_file_and_line(): void
    {
        Finding::factory()->create(['analysis_id' => $this->analysis->id, 'file_path' => 'a.php', 'line' => 9]);
        Finding::factory()->create(['analysis_id' => $this->analysis->id, 'file_path' => 'a.php', 'line' => 2]);
        Sanctum::actingAs($this->devB);

        $this->getJson("/api/analyses/{$this->analysis->id}/findings")
            ->assertOk()
            ->assertJsonCount(3)
            ->assertJsonPath('0.file_path', 'a.php')
            ->assertJsonPath('0.line', 2)
            ->assertJsonPath('1.line', 9)
            ->assertJsonStructure([['id', 'file_path', 'line', 'severity', 'source', 'message', 'status', 'dismiss_reason', 'reviewed_by', 'can_triage']]);
    }

    public function test_can_triage_follows_the_role_rules(): void
    {
        foreach ([[$this->maintainer, true], [$this->devB, true], [$this->devA, false]] as [$user, $expected]) {
            Sanctum::actingAs($user);
            $this->getJson("/api/analyses/{$this->analysis->id}/findings")->assertJsonPath('0.can_triage', $expected);
        }
    }

    public function test_findings_of_an_unfinished_analysis_are_not_listed(): void
    {
        $this->analysis->update(['status' => 'checking']);
        Sanctum::actingAs($this->devB);

        $this->getJson("/api/analyses/{$this->analysis->id}/findings")
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'ANALYSIS_NOT_FINISHED');
    }

    public function test_a_non_member_cannot_list_findings(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/analyses/{$this->analysis->id}/findings")->assertForbidden();
    }

    // ---------------- Deciding ----------------

    public function test_another_developer_can_accept_a_finding(): void
    {
        $this->decide($this->devB, 'accepted')
            ->assertOk()
            ->assertJsonPath('status', 'accepted')
            ->assertJsonPath('dismiss_reason', null)
            ->assertJsonPath('reviewed_by.id', $this->devB->id)
            ->assertJsonPath('can_triage', false);

        $this->assertNotNull($this->finding->fresh()->reviewed_at);
    }

    public function test_dismissing_saves_the_reason(): void
    {
        $this->decide($this->maintainer, 'dismissed', '  This is a test fixture, not a real key.  ')
            ->assertOk()
            ->assertJsonPath('status', 'dismissed')
            ->assertJsonPath('dismiss_reason', 'This is a test fixture, not a real key.');
    }

    public function test_dismissing_needs_a_reason_of_at_least_10_characters(): void
    {
        $this->decide($this->devB, 'dismissed', 'too short')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonPath('error.fields.reason.0', 'Dismissal reason must contain at least 10 characters.');

        $this->decide($this->devB, 'dismissed')->assertStatus(422)->assertJsonPath('error.fields.reason.0', 'Dismissal reason must contain at least 10 characters.');
        $this->assertSame(FindingStatus::Pending, $this->finding->fresh()->status);
    }

    public function test_an_unknown_decision_is_rejected(): void
    {
        $this->decide($this->devB, 'maybe')->assertStatus(422)->assertJsonPath('error.fields.decision.0', 'Choose accepted or dismissed.');
    }

    public function test_a_developer_cannot_decide_on_their_own_pull_request(): void
    {
        $this->decide($this->devA, 'accepted')->assertForbidden()->assertJsonPath('error.code', 'FORBIDDEN');

        $this->assertSame(FindingStatus::Pending, $this->finding->fresh()->status);
    }

    public function test_a_maintainer_can_decide_on_their_own_pull_request(): void
    {
        $this->analysis->update(['submitted_by' => $this->maintainer->id]);

        $this->decide($this->maintainer, 'accepted')->assertOk();
    }

    public function test_a_non_member_cannot_decide(): void
    {
        $this->decide(User::factory()->create(), 'accepted')->assertForbidden();
    }

    public function test_a_decided_finding_cannot_be_decided_again(): void
    {
        $this->decide($this->devB, 'accepted')->assertOk();

        $this->decide($this->maintainer, 'dismissed', 'Changed my mind about it.')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'FINDING_ALREADY_DECIDED')
            ->assertJsonPath('error.fields.status.0', 'This finding has already been decided.');

        $this->assertSame(FindingStatus::Accepted, $this->finding->fresh()->status);
    }

    public function test_deciding_lowers_the_pending_count_on_the_dashboard(): void
    {
        $this->decide($this->devB, 'accepted')->assertOk();

        $this->getJson('/api/repositories')->assertJsonPath('0.pending_findings', 0);
    }
}
