<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\ChangelogStatus;
use App\Enums\CheckSource;
use App\Enums\FindingStatus;
use App\Enums\Role;
use App\Enums\Severity;
use App\Models\Analysis;
use App\Models\Changelog;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 8: the grouped changelog draft (F23) and Maintainer
 * approval with its blocking rules (F24).
 */
class ChangelogTest extends TestCase
{
    use RefreshDatabase;

    private User $maintainer;

    private User $developer;

    private Analysis $analysis;

    protected function setUp(): void
    {
        parent::setUp();

        $this->maintainer = User::factory()->create(['name' => 'Ali']);
        $this->developer = User::factory()->create();

        $repository = Repository::factory()->create();
        $repository->members()->attach($this->maintainer->id, ['role' => Role::Maintainer->value]);
        $repository->members()->attach($this->developer->id, ['role' => Role::Developer->value]);

        $this->analysis = Analysis::factory()->done()->create([
            'repository_id' => $repository->id,
            'submitted_by' => $this->developer->id,
            'pr_number' => 7,
            'pr_title' => 'Add checkout page',
            'summary' => "Adds checkout.\n\n**Changes per file**\n- `src/Checkout.php`: new checkout page.\n- `src/Cart.php`: fixes the total when the cart is empty.",
            'changed_files' => [
                ['path' => 'src/Checkout.php', 'status' => 'added', 'additions' => 40, 'deletions' => 0],
                ['path' => 'src/Cart.php', 'status' => 'modified', 'additions' => 3, 'deletions' => 1],
                ['path' => 'src/Router.php', 'status' => 'modified', 'additions' => 2, 'deletions' => 2],
                ['path' => 'src/OldCart.php', 'status' => 'removed', 'additions' => 0, 'deletions' => 50],
            ],
        ]);
    }

    private function as(User $user): static
    {
        Sanctum::actingAs($user);

        return $this;
    }

    private function url(string $suffix = ''): string
    {
        return "/api/analyses/{$this->analysis->id}/changelog{$suffix}";
    }

    /** The lines under one "## Section" heading of the draft. */
    private function section(string $markdown, string $name): string
    {
        preg_match("/## {$name}\n\n(.*?)(?=\n## |\z)/s", $markdown, $m);

        return $m[1] ?? '';
    }

    // ---------------- The draft (F23) ----------------

    public function test_the_draft_is_grouped_in_the_five_sections(): void
    {
        $markdown = $this->as($this->developer)->getJson($this->url())
            ->assertOk()
            ->assertJsonPath('status', 'draft')
            ->assertJsonPath('approved_by', null)
            ->json('markdown_body');

        $this->assertStringContainsString('# Changelog: PR #7', $markdown);
        $this->assertStringContainsString('`src/Checkout.php`: new checkout page.', $this->section($markdown, 'Added'));
        $this->assertStringContainsString('`src/Router.php`', $this->section($markdown, 'Changed'));
        $this->assertStringContainsString('`src/Cart.php`: fixes the total', $this->section($markdown, 'Fixed'));
        $this->assertStringContainsString('`src/OldCart.php`', $this->section($markdown, 'Removed'));
        $this->assertStringContainsString('Nothing in this pull request.', $this->section($markdown, 'Security'));
    }

    public function test_accepted_security_findings_go_under_security(): void
    {
        Finding::factory()->create(['analysis_id' => $this->analysis->id, 'source' => CheckSource::SecretLeak,
            'severity' => Severity::High, 'status' => FindingStatus::Accepted, 'message' => 'Possible API key added', 'file_path' => 'config/keys.php']);
        Finding::factory()->create(['analysis_id' => $this->analysis->id, 'source' => CheckSource::SecretLeak,
            'severity' => Severity::High, 'status' => FindingStatus::Dismissed, 'message' => 'Dismissed key', 'dismiss_reason' => 'Test fixture only.']);

        $security = $this->section($this->as($this->developer)->getJson($this->url())->json('markdown_body'), 'Security');

        $this->assertStringContainsString('Possible API key added in `config/keys.php`', $security);
        $this->assertStringNotContainsString('Dismissed key', $security);
    }

    public function test_the_draft_is_written_once_and_then_kept(): void
    {
        $this->as($this->developer)->getJson($this->url())->assertOk();
        $this->as($this->developer)->getJson($this->url())->assertOk();

        $this->assertSame(1, Changelog::count());
    }

    public function test_an_unfinished_analysis_has_no_changelog(): void
    {
        $this->analysis->update(['status' => 'checking']);

        $this->as($this->maintainer)->getJson($this->url())->assertStatus(422)->assertJsonPath('error.code', 'ANALYSIS_NOT_FINISHED');
    }

    public function test_a_non_member_cannot_read_it(): void
    {
        $this->as(User::factory()->create())->getJson($this->url())->assertForbidden();
    }

    // ---------------- Editing ----------------

    public function test_a_maintainer_can_save_edits(): void
    {
        $this->as($this->maintainer)->putJson($this->url(), ['markdown_body' => "# Changelog\n\n## Added\n\n- Checkout page"])
            ->assertOk()
            ->assertJsonPath('markdown_body', "# Changelog\n\n## Added\n\n- Checkout page");
    }

    public function test_a_developer_cannot_edit(): void
    {
        $this->as($this->developer)->putJson($this->url(), ['markdown_body' => 'Mine now'])->assertForbidden();
    }

    public function test_an_empty_changelog_cannot_be_saved(): void
    {
        $this->as($this->maintainer)->putJson($this->url(), ['markdown_body' => '   '])
            ->assertStatus(422)
            ->assertJsonPath('error.fields.markdown_body.0', 'Enter changelog content before saving.');
    }

    // ---------------- Approving (F24) ----------------

    public function test_a_maintainer_can_approve_and_then_it_is_read_only(): void
    {
        $this->as($this->maintainer)->postJson($this->url('/approve'))
            ->assertOk()
            ->assertJsonPath('status', 'approved')
            ->assertJsonPath('approved_by.id', $this->maintainer->id)
            ->assertJsonPath('can_approve', false)
            ->assertJsonPath('blocking_reason', 'This changelog has already been approved.');

        $this->as($this->maintainer)->putJson($this->url(), ['markdown_body' => 'Too late'])
            ->assertStatus(409)->assertJsonPath('error.code', 'CHANGELOG_APPROVED');
        $this->as($this->maintainer)->postJson($this->url('/approve'))
            ->assertStatus(409)->assertJsonPath('error.code', 'CHANGELOG_APPROVED');

        $this->assertNotNull(Changelog::first()->approved_at);
    }

    public function test_pending_high_findings_block_approval(): void
    {
        Finding::factory()->count(2)->secretLeak()->create(['analysis_id' => $this->analysis->id]);

        $this->as($this->maintainer)->getJson($this->url())
            ->assertJsonPath('can_approve', false)
            ->assertJsonPath('blocking_reason', '2 High findings still pending. Accept or dismiss them first.');

        $this->as($this->maintainer)->postJson($this->url('/approve'))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'CHANGELOG_BLOCKED')
            ->assertJsonPath('error.fields.changelog.0', '2 High findings still pending. Accept or dismiss them first.');

        $this->assertSame(ChangelogStatus::Draft, Changelog::first()->status);
    }

    public function test_decided_high_findings_and_pending_lower_ones_do_not_block(): void
    {
        Finding::factory()->secretLeak()->create(['analysis_id' => $this->analysis->id, 'status' => FindingStatus::Dismissed, 'dismiss_reason' => 'Test fixture only.']);
        Finding::factory()->create(['analysis_id' => $this->analysis->id, 'severity' => Severity::Medium]);

        $this->as($this->maintainer)->getJson($this->url())->assertJsonPath('can_approve', true)->assertJsonPath('blocking_reason', null);
        $this->as($this->maintainer)->postJson($this->url('/approve'))->assertOk();
    }

    public function test_a_running_ai_review_blocks_approval(): void
    {
        $this->analysis->update(['ai_status' => AiStatus::Running]);

        $this->as($this->maintainer)->postJson($this->url('/approve'))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'CHANGELOG_BLOCKED');
    }

    public function test_a_developer_sees_why_and_cannot_approve(): void
    {
        $this->as($this->developer)->getJson($this->url())
            ->assertJsonPath('can_approve', false)
            ->assertJsonPath('blocking_reason', 'Only Maintainers can approve changelogs.');

        $this->as($this->developer)->postJson($this->url('/approve'))->assertForbidden();
    }

    public function test_an_approved_changelog_stops_the_ai_retry(): void
    {
        $this->analysis->update(['ai_status' => AiStatus::Failed, 'ai_error_code' => 'AI_UNAVAILABLE', 'ai_error_message' => 'Down.']);
        $this->as($this->maintainer)->postJson($this->url('/approve'))->assertOk();

        $this->as($this->maintainer)->getJson("/api/analyses/{$this->analysis->id}")->assertJsonPath('can_retry_ai', false);
    }
}
