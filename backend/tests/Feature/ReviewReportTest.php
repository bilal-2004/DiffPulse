<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\FindingStatus;
use App\Enums\Role;
use App\Enums\Severity;
use App\Models\Analysis;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 7: the review report (F22), built only from accepted
 * findings plus the PR summary.
 */
class ReviewReportTest extends TestCase
{
    use RefreshDatabase;

    private User $member;

    private User $reviewer;

    private Analysis $analysis;

    protected function setUp(): void
    {
        parent::setUp();

        $this->member = User::factory()->create(['name' => 'Dev A']);
        $this->reviewer = User::factory()->create(['name' => 'Bilal']);

        $repository = Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);
        $repository->members()->attach($this->member->id, ['role' => Role::Developer->value]);

        $this->analysis = Analysis::factory()->done()->create([
            'repository_id' => $repository->id,
            'submitted_by' => $this->member->id,
            'pr_number' => 7,
            'pr_url' => 'https://github.com/acme/shop/pull/7',
            'pr_title' => 'Add checkout page',
            'summary' => "Adds a checkout page.\n\n**Changes per file**\n- `src/Checkout.php`: new page.",
        ]);

        Sanctum::actingAs($this->member);
    }

    private function finding(FindingStatus $status, Severity $severity, string $message): Finding
    {
        return Finding::factory()->create([
            'analysis_id' => $this->analysis->id, 'status' => $status, 'severity' => $severity,
            'message' => $message, 'reviewed_by' => $status === FindingStatus::Pending ? null : $this->reviewer->id,
        ]);
    }

    private function report(): string
    {
        return $this->getJson("/api/analyses/{$this->analysis->id}/review")->assertOk()->json('markdown_body');
    }

    public function test_the_report_has_the_pr_details_and_the_ai_summary(): void
    {
        $markdown = $this->report();

        $this->assertStringContainsString('# Pull Request Review: PR #7', $markdown);
        $this->assertStringContainsString('acme/shop', $markdown);
        $this->assertStringContainsString('Add checkout page', $markdown);
        $this->assertStringContainsString('Dev A', $markdown);
        $this->assertStringContainsString('Adds a checkout page.', $markdown);
        $this->assertStringContainsString('- `src/Checkout.php`: new page.', $markdown);
    }

    public function test_only_accepted_findings_are_listed_highest_severity_first(): void
    {
        $this->finding(FindingStatus::Accepted, Severity::Low, 'Low accepted');
        $this->finding(FindingStatus::Accepted, Severity::High, 'High accepted');
        $this->finding(FindingStatus::Dismissed, Severity::High, 'Dismissed one');
        $this->finding(FindingStatus::Pending, Severity::Medium, 'Pending one');

        $markdown = $this->report();

        $this->assertStringNotContainsString('Dismissed one', $markdown);
        $this->assertStringNotContainsString('Pending one', $markdown);
        $this->assertLessThan(strpos($markdown, 'Low accepted'), strpos($markdown, 'High accepted'));
        $this->assertStringContainsString('**Accepted by:** Bilal', $markdown);
        $this->assertStringContainsString('| Accepted | 2 |', $markdown);
        $this->assertStringContainsString('| Pending | 1 |', $markdown);
        $this->assertStringContainsString('| Dismissed | 1 |', $markdown);
    }

    public function test_with_nothing_accepted_the_report_says_so(): void
    {
        $this->finding(FindingStatus::Pending, Severity::High, 'Pending one');

        $this->assertStringContainsString('No findings have been accepted by a reviewer yet.', $this->report());
    }

    public function test_a_failed_ai_review_is_mentioned(): void
    {
        $this->analysis->update(['ai_status' => AiStatus::Failed, 'summary' => null]);

        $markdown = $this->report();

        $this->assertStringContainsString('The AI review did not complete', $markdown);
        $this->assertStringContainsString('No AI summary is available', $markdown);
    }

    public function test_text_from_the_pull_request_cannot_add_links_images_or_html(): void
    {
        $this->analysis->update([
            'pr_title' => '<script>alert(1)</script>',
            'summary' => 'Looks fine ![x](https://evil.example/t.png) [click](https://evil.example)',
        ]);
        $this->finding(FindingStatus::Accepted, Severity::High, 'See [here](https://evil.example) <b>now</b>');

        $markdown = $this->report();

        $this->assertStringNotContainsString('<script>', $markdown);
        $this->assertStringNotContainsString('<b>', $markdown);
        $this->assertStringNotContainsString('](https://evil', $markdown);
        $this->assertStringNotContainsString('![x]', $markdown);
    }

    public function test_the_report_can_be_downloaded_as_a_md_file(): void
    {
        $response = $this->get("/api/analyses/{$this->analysis->id}/review/download")->assertOk();

        $this->assertStringStartsWith('text/markdown', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('review-acme-shop-pr-7.md', $response->headers->get('Content-Disposition'));
        $this->assertStringContainsString('# Pull Request Review: PR #7', $response->getContent());
    }

    public function test_an_unfinished_analysis_has_no_report(): void
    {
        $this->analysis->update(['status' => 'summarizing']);

        $this->getJson("/api/analyses/{$this->analysis->id}/review")
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'ANALYSIS_NOT_FINISHED');
    }

    public function test_a_non_member_cannot_read_the_report(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/analyses/{$this->analysis->id}/review")->assertForbidden();
        $this->getJson("/api/analyses/{$this->analysis->id}/review/download")->assertForbidden();
    }
}
