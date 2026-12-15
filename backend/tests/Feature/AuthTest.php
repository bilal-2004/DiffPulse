<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Tests for Step 2: sign up, log in, log out and protected routes (F1, F2, F3).
 * Run with:  php artisan test
 */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function registerData(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Ali Ahmed',
            'email' => 'ali@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ], $overrides);
    }

    // ---------------- Sign up (F1) ----------------

    public function test_a_visitor_can_sign_up_and_gets_a_token(): void
    {
        $response = $this->postJson('/api/auth/register', $this->registerData());

        $response->assertCreated()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']])
            ->assertJsonPath('user.email', 'ali@example.com')
            ->assertJsonMissingPath('user.password');

        $this->assertDatabaseHas('users', ['email' => 'ali@example.com']);
        $this->assertNotSame('secret123', User::first()->password, 'the password must be stored hashed');
    }

    public function test_email_is_trimmed_and_lowercased_on_sign_up(): void
    {
        $this->postJson('/api/auth/register', $this->registerData(['email' => '  Ali@Example.COM ']))
            ->assertCreated()
            ->assertJsonPath('user.email', 'ali@example.com');
    }

    public function test_sign_up_rejects_an_email_that_is_already_registered(): void
    {
        User::factory()->create(['email' => 'ali@example.com']);

        $this->postJson('/api/auth/register', $this->registerData(['email' => 'ALI@example.com']))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonPath('error.fields.email.0', 'This email is already registered.');
    }

    public function test_sign_up_rejects_a_password_shorter_than_8_characters(): void
    {
        $this->postJson('/api/auth/register', $this->registerData([
            'password' => 'short', 'password_confirmation' => 'short',
        ]))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED')
            ->assertJsonStructure(['error' => ['message', 'fields' => ['password']]]);
    }

    public function test_sign_up_rejects_passwords_that_do_not_match(): void
    {
        $this->postJson('/api/auth/register', $this->registerData(['password_confirmation' => 'different1']))
            ->assertStatus(422)
            ->assertJsonPath('error.fields.password.0', 'The passwords do not match.');
    }

    public function test_sign_up_requires_name_email_and_password(): void
    {
        $this->postJson('/api/auth/register', [])
            ->assertStatus(422)
            ->assertJsonStructure(['error' => ['fields' => ['name', 'email', 'password']]]);
    }

    // ---------------- Log in (F2) ----------------

    public function test_a_user_can_log_in_with_the_right_password(): void
    {
        User::factory()->create(['email' => 'ali@example.com', 'password' => 'secret123']);

        $this->postJson('/api/auth/login', ['email' => 'ali@example.com', 'password' => 'secret123'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);
    }

    public function test_a_wrong_password_and_an_unknown_email_give_the_same_generic_error(): void
    {
        User::factory()->create(['email' => 'ali@example.com', 'password' => 'secret123']);

        $wrongPassword = $this->postJson('/api/auth/login', ['email' => 'ali@example.com', 'password' => 'wrong-pass']);
        $unknownEmail = $this->postJson('/api/auth/login', ['email' => 'nobody@example.com', 'password' => 'secret123']);

        $expected = ['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Invalid email or password.']];
        $wrongPassword->assertStatus(401)->assertExactJson($expected);
        $unknownEmail->assertStatus(401)->assertExactJson($expected);
    }

    public function test_login_is_blocked_after_5_failed_attempts_in_a_minute(): void
    {
        User::factory()->create(['email' => 'ali@example.com', 'password' => 'secret123']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'ali@example.com', 'password' => 'wrong-pass'])
                ->assertStatus(401);
        }

        $this->postJson('/api/auth/login', ['email' => 'ali@example.com', 'password' => 'secret123'])
            ->assertStatus(429)
            ->assertJsonPath('error.code', 'RATE_LIMITED');
    }

    // ---------------- Protected routes and log out (F2, F3) ----------------

    public function test_me_without_a_token_returns_unauthenticated(): void
    {
        $this->getJson('/api/me')
            ->assertStatus(401)
            ->assertExactJson(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Please log in to continue.']]);
    }

    public function test_me_without_a_token_also_returns_json_when_the_client_does_not_ask_for_it(): void
    {
        $this->get('/api/me')
            ->assertStatus(401)
            ->assertJsonPath('error.code', 'UNAUTHENTICATED');
    }

    public function test_me_with_a_valid_token_returns_the_current_user(): void
    {
        $user = User::factory()->create(['name' => 'Ali', 'email' => 'ali@example.com']);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/me')
            ->assertOk()
            ->assertExactJson(['id' => $user->id, 'name' => 'Ali', 'email' => 'ali@example.com']);
    }

    public function test_logout_deletes_the_token_so_it_cannot_be_used_again(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/auth/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Forget the user Laravel remembered during the previous request,
        // so the next request really checks the token again.
        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/me')->assertStatus(401);
    }

    public function test_an_unknown_api_address_returns_not_found_in_the_error_shape(): void
    {
        $this->getJson('/api/does-not-exist')
            ->assertStatus(404)
            ->assertJsonPath('error.code', 'NOT_FOUND');
    }
}
