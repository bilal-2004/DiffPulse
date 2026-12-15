<?php

namespace Database\Factories;

use App\Models\Repository;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Makes fake repositories for tests and the seeder.
 *
 * @extends Factory<Repository>
 */
class RepositoryFactory extends Factory
{
    public function definition(): array
    {
        $owner = fake()->unique()->userName();
        $name = fake()->slug(2);

        return [
            'owner' => $owner,
            'name' => $name,
            'url' => "https://github.com/{$owner}/{$name}",
            'created_by' => User::factory(),
        ];
    }
}
