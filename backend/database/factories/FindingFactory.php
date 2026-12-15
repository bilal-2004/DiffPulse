<?php

namespace Database\Factories;

use App\Enums\CheckSource;
use App\Enums\FindingStatus;
use App\Enums\Severity;
use App\Models\Analysis;
use App\Models\Finding;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Finding>
 */
class FindingFactory extends Factory
{
    public function definition(): array
    {
        return [
            'analysis_id' => Analysis::factory(),
            'file_path' => 'src/'.fake()->word().'.ts',
            'line' => fake()->numberBetween(1, 200),
            'severity' => Severity::Low,
            'source' => CheckSource::DebugLeftover,
            'message' => 'console.log() call added.',
            'status' => FindingStatus::Pending,
        ];
    }

    /** A High-severity secret leak (the kind that blocks changelog approval). */
    public function secretLeak(): static
    {
        return $this->state(fn () => [
            'severity' => Severity::High,
            'source' => CheckSource::SecretLeak,
            'message' => 'Possible API key added in the diff.',
        ]);
    }
}
