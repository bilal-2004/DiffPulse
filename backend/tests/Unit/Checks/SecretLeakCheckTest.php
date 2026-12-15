<?php

namespace Tests\Unit\Checks;

use App\Enums\CheckSource;
use App\Enums\Severity;
use App\Services\Checks\SecretLeakCheck;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * F16 secret leak check.
 * The fake secrets are glued together with "." on purpose, so GitHub's own
 * secret scanner does not block the push of this test file.
 */
class SecretLeakCheckTest extends TestCase
{
    use CheckTestHelpers;

    #[DataProvider('leakingLines')]
    public function test_secrets_are_found_as_high_findings_on_the_right_line(string $line): void
    {
        $findings = (new SecretLeakCheck)->inspectFile($this->fileAdding('src/config.js', ['const a = 1;', $line]));

        $this->assertCount(1, $findings);
        $this->assertSame(2, $findings[0]->line);
        $this->assertSame(Severity::High, $findings[0]->severity);
        $this->assertSame(CheckSource::SecretLeak, $findings[0]->source);
    }

    public static function leakingLines(): array
    {
        return [
            'AWS key' => ['const key = "AKIA'.'Q3EXAMPLEKEY7ABC";'],
            'GitHub token' => ['token: "ghp_'.str_repeat('a1B2', 9).'"'],
            'private key' => ['-----BEGIN RSA '.'PRIVATE KEY-----'],
            'hard-coded password' => ['$password = "'.'Sup3rS3cretPass!'.'";'],
            'api key in config' => ["'api_key' => '".'9f8e7d6c5b4a3f2e'."',"],
        ];
    }

    #[DataProvider('safeLines')]
    public function test_safe_lines_are_not_flagged(string $line): void
    {
        $this->assertSame([], (new SecretLeakCheck)->inspectFile($this->fileAdding('src/config.php', [$line])));
    }

    public static function safeLines(): array
    {
        return [
            'read from env' => ["\$password = env('DB_PASSWORD');"],
            'placeholder' => ['password: "your_password_here"'],
            'short value' => ['password = "abc"'],
            'normal code' => ['$user->password = Hash::make($request->password);'],
        ];
    }

    public function test_the_message_never_repeats_the_secret(): void
    {
        $secret = 'Sup3rS3cret'.'Pass!';
        $findings = (new SecretLeakCheck)->inspectFile($this->fileAdding('a.php', ["\$password = \"{$secret}\";"]));

        $this->assertStringNotContainsString($secret, $findings[0]->message);
    }

    public function test_a_committed_env_file_is_flagged_but_env_example_is_not(): void
    {
        $lines = ['APP_NAME=Shop', 'DB_PASSWORD=hunter2hunter2'];

        $this->assertCount(1, (new SecretLeakCheck)->inspectFile($this->fileAdding('.env', $lines)));
        $this->assertSame([], (new SecretLeakCheck)->inspectFile($this->fileAdding('.env.example', $lines)));
    }
}
