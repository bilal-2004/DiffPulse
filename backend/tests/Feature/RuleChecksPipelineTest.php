<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Finding;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Part 4 end to end: submitting a PR runs the four rule checks and saves
 * their findings, and the dashboard counts them as pending (F6, F16 to F19).
 */
class RuleChecksPipelineTest extends TestCase
{
    use RefreshDatabase;

    public function test_submitting_a_pr_saves_findings_from_every_rule_check(): void
    {
        $user = User::factory()->create();
        $repository = Repository::factory()->create(['owner' => 'acme', 'name' => 'shop']);
        $repository->members()->attach($user->id, ['role' => Role::Maintainer->value]);
        Sanctum::actingAs($user);

        $patch = "@@ -0,0 +1,3 @@\n+\$total = 0;\n+console.log(\$total);\n+\$password = \"".'Sup3rS3cret'.'Pass!";';

        Http::preventStrayRequests();
        Http::fake([
            'api.github.com/repos/acme/shop/pulls/3/files*' => Http::response([
                ['filename' => 'src/cart.php', 'status' => 'added', 'additions' => 3, 'deletions' => 0, 'patch' => $patch],
                ['filename' => 'src/huge.php', 'status' => 'modified', 'additions' => 450, 'deletions' => 0, 'patch' => null],
            ]),
            'api.github.com/repos/acme/shop/pulls/3' => Http::response(['title' => 'Cart', 'head' => ['sha' => 'abc']]),
        ]);

        $id = $this->postJson("/api/repositories/{$repository->id}/analyses", ['pr_url' => 'https://github.com/acme/shop/pull/3'])
            ->assertCreated()->json('id');

        $this->getJson("/api/analyses/{$id}")->assertJsonPath('status', 'done')->assertJsonPath('files_done', 2);

        $found = Finding::where('analysis_id', $id)->get()
            ->map(fn (Finding $f) => [$f->source->value, $f->file_path, $f->line, $f->severity->value, $f->status->value])
            ->sortBy(fn ($row) => $row[0])->values()->all();

        $this->assertSame([
            ['debug_leftover', 'src/cart.php', 2, 'low', 'pending'],
            ['large_file', 'src/huge.php', null, 'low', 'pending'],
            ['missing_tests', '(whole pull request)', null, 'medium', 'pending'],
            ['secret_leak', 'src/cart.php', 3, 'high', 'pending'],
        ], $found);

        // The dashboard now shows these as pending findings.
        $this->getJson('/api/repositories')->assertJsonPath('0.pending_findings', 4);
    }
}
