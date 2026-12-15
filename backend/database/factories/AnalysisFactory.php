<?php

namespace Database\Factories;

use App\Enums\AiStatus;
use App\Enums\AnalysisStatus;
use App\Enums\AnalysisStrategy;
use App\Models\Analysis;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Analysis>
 */
class AnalysisFactory extends Factory
{
    public function definition(): array
    {
        $number = fake()->numberBetween(1, 500);

        return [
            'repository_id' => Repository::factory(),
            'submitted_by' => User::factory(),
            'pr_url' => "https://github.com/example/repo/pull/{$number}",
            'pr_number' => $number,
            'pr_title' => fake()->sentence(4),
            'head_sha' => fake()->sha1(),
            'status' => AnalysisStatus::Queued,
            'ai_status' => AiStatus::Pending,
        ];
    }

    /** A finished, successful analysis. */
    public function done(): static
    {
        return $this->state(fn () => [
            'status' => AnalysisStatus::Done,
            'ai_status' => AiStatus::Completed,
            'strategy' => AnalysisStrategy::SinglePass,
            'files_total' => 5,
            'files_done' => 5,
            'summary' => 'This PR adds input validation to the login form.',
            'finished_at' => now(),
        ]);
    }
}
