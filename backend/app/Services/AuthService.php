<?php

namespace App\Services;

use App\Exceptions\InvalidCredentialsException;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * The account rules (F1, F2), kept out of the controller.
 *
 * The controller deals with HTTP (requests and responses); this class
 * deals with the actual logic. That separation is the "service layer".
 */
class AuthService
{
    /** Name stored with each token, so we can tell where it came from. */
    private const TOKEN_NAME = 'diffpulse-web';

    /**
     * Create the account and log the new user straight in.
     *
     * @param  array{name: string, email: string, password: string}  $data  already validated
     * @return array{user: User, token: string}
     */
    public function register(array $data): array
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'], // hashed automatically by the 'hashed' cast on User
        ]);

        return ['user' => $user, 'token' => $this->issueToken($user)];
    }

    /**
     * Check the email and password and give back a new token.
     *
     * @return array{user: User, token: string}
     *
     * @throws InvalidCredentialsException when either one is wrong
     */
    public function login(string $email, string $password): array
    {
        $user = User::where('email', $email)->first();

        // Same error whether the email is unknown or the password is wrong (F2).
        if ($user === null || ! Hash::check($password, $user->password)) {
            throw new InvalidCredentialsException;
        }

        return ['user' => $user, 'token' => $this->issueToken($user)];
    }

    /** Delete only the token used for this request (other devices stay logged in). */
    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }

    /** Creates a Sanctum token and returns the plain text the frontend must keep. */
    private function issueToken(User $user): string
    {
        return $user->createToken(self::TOKEN_NAME)->plainTextToken;
    }
}
