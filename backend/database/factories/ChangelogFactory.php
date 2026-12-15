<?php

namespace Database\Factories;

use App\Enums\ChangelogStatus;
use App\Models\Analysis;
use App\Models\Changelog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Changelog>
 */
class ChangelogFactory extends Factory
{
    public function definition(): array
    {
        return [
            'analysis_id' => Analysis::factory(),
            'markdown_body' => "## Added\n- Input validation on the login form\n",
            'status' => ChangelogStatus::Draft,
        ];
    }
}
