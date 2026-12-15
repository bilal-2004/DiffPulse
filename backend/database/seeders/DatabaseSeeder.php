<?php

namespace Database\Seeders;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Enums\AnalysisStrategy;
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
use Illuminate\Database\Seeder;

/**
 * Fills the database with a small, realistic demo so you can see how the
 * tables connect. Run it with:  php artisan migrate:fresh --seed
 *
 * Both demo users have the password: password
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Two users
        $ali = User::factory()->create(['name' => 'Ali (Maintainer)', 'email' => 'maintainer@diffpulse.test']);
        $bilal = User::factory()->create(['name' => 'Bilal (Developer)', 'email' => 'developer@diffpulse.test']);

        // 2. Ali adds a repository, so Ali becomes its Maintainer (F4)
        $repo = Repository::create([
            'owner' => 'diffpulse-demo',
            'name' => 'shop-api',
            'url' => 'https://github.com/diffpulse-demo/shop-api',
            'created_by' => $ali->id,
        ]);
        $repo->members()->attach($ali->id, ['role' => Role::Maintainer]);

        // 3. Ali adds Bilal as a Developer (F7)
        $repo->members()->attach($bilal->id, ['role' => Role::Developer]);

        // 4. Yesterday, Ali submitted a PR number that does not exist, so that analysis failed
        $failed = Analysis::create([
            'repository_id' => $repo->id,
            'submitted_by' => $ali->id,
            'pr_url' => 'https://github.com/diffpulse-demo/shop-api/pull/999',
            'pr_number' => 999,
            'status' => AnalysisStatus::Failed,
            'error_code' => 'PR_NOT_FOUND',
            'error_message' => 'Pull request #999 was not found in this repository.',
            'finished_at' => now()->subDay(),
        ]);
        $failed->forceFill(['created_at' => now()->subDay(), 'updated_at' => now()->subDay()])->save();

        // 5. Today, Bilal submits a PR for analysis, and it has finished (F9 to F13)
        $analysis = Analysis::create([
            'repository_id' => $repo->id,
            'submitted_by' => $bilal->id,
            'pr_url' => 'https://github.com/diffpulse-demo/shop-api/pull/42',
            'pr_number' => 42,
            'pr_title' => 'Add discount codes at checkout',
            'head_sha' => 'a1b2c3d4e5f6a7b8c9d0a1b2c3d4e5f6a7b8c9d0',
            'status' => AnalysisStatus::Done,
            'strategy' => AnalysisStrategy::SinglePass,
            'files_total' => 4,
            'files_done' => 4,
            'ai_status' => AiStatus::Completed,
            'summary' => 'Adds a DiscountCode model and applies codes to the cart total at checkout.',
            'finished_at' => now(),
        ]);

        // 6. The checks found some problems (F16 to F20)
        $analysis->findings()->createMany([
            [
                'file_path' => 'config/payments.php',
                'line' => 12,
                'severity' => Severity::High,
                'source' => CheckSource::SecretLeak,
                'message' => 'A Stripe secret key appears to be hard-coded.',
            ],
            [
                'file_path' => 'app/Http/Controllers/CheckoutController.php',
                'line' => 57,
                'severity' => Severity::Low,
                'source' => CheckSource::DebugLeftover,
                'message' => 'dd() call left in the code.',
            ],
            [
                'file_path' => 'app/Models/DiscountCode.php',
                'line' => null,
                'severity' => Severity::Medium,
                'source' => CheckSource::MissingTests,
                'message' => 'Source file changed but no test file was changed.',
            ],
            [
                'file_path' => 'app/Services/CartService.php',
                'line' => 88,
                'severity' => Severity::Medium,
                'source' => CheckSource::AiReview,
                'message' => 'A discount larger than the cart total would make the total negative.',
            ],
        ]);

        // 7. Ali (Maintainer) has already dismissed the debug finding, with a reason (F21)
        $analysis->findings()
            ->where('source', CheckSource::DebugLeftover->value)
            ->update([
                'status' => FindingStatus::Dismissed->value,
                'dismiss_reason' => 'Removed in a follow-up commit before merging.',
                'reviewed_by' => $ali->id,
                'reviewed_at' => now(),
            ]);

        // 8. A draft changelog (F23). It cannot be approved yet: the High finding is pending (F24)
        Changelog::create([
            'analysis_id' => $analysis->id,
            'status' => ChangelogStatus::Draft,
            'markdown_body' => implode("\n", [
                '## Added',
                '- Discount codes can be applied at checkout.',
                '',
                '## Security',
                '- Review the payment configuration before release.',
            ]),
        ]);

    }
}
