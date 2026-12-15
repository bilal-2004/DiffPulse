<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\Repository;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Tests for Part 2: list, add and remove members (F7, F8).
 */
class MemberTest extends TestCase
{
    use RefreshDatabase;

    private User $maintainer;

    private User $developer;

    private Repository $repository;

    protected function setUp(): void
    {
        parent::setUp();

        $this->maintainer = User::factory()->create(['name' => 'Ali']);
        $this->developer = User::factory()->create(['name' => 'Bilal']);

        $this->repository = Repository::factory()->create(['created_by' => $this->maintainer->id]);
        $this->repository->members()->attach($this->maintainer->id, ['role' => Role::Maintainer->value]);
        $this->repository->members()->attach($this->developer->id, ['role' => Role::Developer->value]);
    }

    private function membersUrl(string $extra = ''): string
    {
        return "/api/repositories/{$this->repository->id}/members{$extra}";
    }

    // ---------------- List members ----------------

    public function test_any_member_can_see_the_member_list_with_maintainers_first(): void
    {
        Sanctum::actingAs($this->developer);

        $this->getJson($this->membersUrl())
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0', [
                'id' => $this->maintainer->id,
                'name' => 'Ali',
                'email' => $this->maintainer->email,
                'role' => 'maintainer',
            ])
            ->assertJsonPath('1.role', 'developer');
    }

    public function test_a_non_member_cannot_see_the_member_list(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson($this->membersUrl())->assertForbidden()->assertJsonPath('error.code', 'FORBIDDEN');
    }

    // ---------------- Add a member (F7) ----------------

    public function test_a_maintainer_can_add_a_registered_user_who_becomes_a_developer(): void
    {
        $newcomer = User::factory()->create(['email' => 'sara@example.com']);
        Sanctum::actingAs($this->maintainer);

        $this->postJson($this->membersUrl(), ['email' => '  Sara@Example.com '])
            ->assertCreated()
            ->assertJsonPath('id', $newcomer->id)
            ->assertJsonPath('role', 'developer');

        $this->assertSame(Role::Developer, $newcomer->roleIn($this->repository));
    }

    public function test_an_email_with_no_account_is_rejected(): void
    {
        Sanctum::actingAs($this->maintainer);

        $this->postJson($this->membersUrl(), ['email' => 'nobody@example.com'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonPath('error.fields.email.0', 'No registered DiffPulse user was found with this email.');
    }

    public function test_an_existing_member_cannot_be_added_again(): void
    {
        Sanctum::actingAs($this->maintainer);

        $this->postJson($this->membersUrl(), ['email' => $this->developer->email])
            ->assertStatus(422)
            ->assertJsonPath('error.fields.email.0', 'This user is already a member of this repository.');
    }

    public function test_a_developer_cannot_add_members(): void
    {
        User::factory()->create(['email' => 'sara@example.com']);
        Sanctum::actingAs($this->developer);

        $this->postJson($this->membersUrl(), ['email' => 'sara@example.com'])
            ->assertForbidden()
            ->assertJsonPath('error.code', 'FORBIDDEN');

        $this->assertDatabaseCount('repository_members', 2);
    }

    // ---------------- Remove a member (F8) ----------------

    public function test_a_maintainer_can_remove_a_developer(): void
    {
        Sanctum::actingAs($this->maintainer);

        $this->deleteJson($this->membersUrl("/{$this->developer->id}"))->assertNoContent();

        $this->assertFalse($this->developer->isMemberOf($this->repository));
    }

    public function test_the_last_maintainer_cannot_be_removed(): void
    {
        Sanctum::actingAs($this->maintainer);

        $this->deleteJson($this->membersUrl("/{$this->maintainer->id}"))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'LAST_MAINTAINER')
            ->assertJsonPath('error.fields.member.0', 'A repository must have at least one Maintainer.');

        $this->assertTrue($this->maintainer->isMaintainerOf($this->repository));
    }

    public function test_a_maintainer_can_be_removed_when_another_maintainer_remains(): void
    {
        $second = User::factory()->create();
        $this->repository->members()->attach($second->id, ['role' => Role::Maintainer->value]);
        Sanctum::actingAs($this->maintainer);

        $this->deleteJson($this->membersUrl("/{$second->id}"))->assertNoContent();
    }

    public function test_a_developer_cannot_remove_members(): void
    {
        Sanctum::actingAs($this->developer);

        $this->deleteJson($this->membersUrl("/{$this->maintainer->id}"))->assertForbidden();

        $this->assertDatabaseCount('repository_members', 2);
    }

    public function test_removing_someone_who_is_not_a_member_gives_not_found(): void
    {
        $outsider = User::factory()->create();
        Sanctum::actingAs($this->maintainer);

        $this->deleteJson($this->membersUrl("/{$outsider->id}"))
            ->assertNotFound()
            ->assertJsonPath('error.code', 'NOT_FOUND');
    }
}
