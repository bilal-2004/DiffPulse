<?php

namespace App\Services\Checks;

use App\Enums\CheckSource;
use App\Services\GitHub\ChangedFile;

/**
 * F16: API keys, tokens, passwords or .env contents added in the diff. Severity High.
 *
 * The message never repeats the secret itself, so it does not leak a second time.
 */
class SecretLeakCheck extends RuleCheck
{
    /** Well-known key formats: name => pattern. */
    private const KEY_PATTERNS = [
        'AWS access key' => '/\bAKIA[0-9A-Z]{16}\b/',
        'GitHub token' => '/\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/',
        'Slack token' => '/\bxox[abprs]-[A-Za-z0-9-]{10,}/',
        'Stripe secret key' => '/\b[sr]k_live_[A-Za-z0-9]{16,}/',
        'Google API key' => '/\bAIza[0-9A-Za-z_\-]{35}\b/',
        'AI service API key' => '/\bsk-(ant-|proj-)?[A-Za-z0-9_\-]{20,}/',
        'private key' => '/-----BEGIN ([A-Z]+ )?PRIVATE KEY-----/',
    ];

    /** password = "something", api_key: 'something', TOKEN = "..." (8+ characters). */
    private const ASSIGNMENT_PATTERN = '/\b(password|passwd|pwd|secret|api[_-]?key|access[_-]?key|auth[_-]?token|token)\b["\']?\s*[:=]>?\s*["\']([^"\'\s]{8,})["\']/i';

    /** Values that are obviously examples, not real secrets. */
    private const PLACEHOLDERS = ['changeme', 'example', 'your_', 'your-', 'xxxx', '****', 'placeholder', 'dummy', 'secret123', 'password123', '<', '${', '{{'];

    public function source(): CheckSource
    {
        return CheckSource::SecretLeak;
    }

    public function inspectFile(ChangedFile $file): array
    {
        if ($this->isEnvFile($file)) {
            return $this->inspectEnvFile($file);
        }

        $findings = [];

        foreach ($file->addedLines() as $lineNumber => $text) {
            $kind = $this->secretKind($text);

            if ($kind !== null) {
                $findings[] = $this->finding($file->path, $lineNumber, "Possible {$kind} added in the code. Remove it, revoke it, and load it from the environment (.env) instead.");
            }
        }

        return $findings;
    }

    /** Returns what kind of secret the line seems to hold, or null if none. */
    private function secretKind(string $text): ?string
    {
        foreach (self::KEY_PATTERNS as $name => $pattern) {
            if (preg_match($pattern, $text)) {
                return $name;
            }
        }

        if (preg_match(self::ASSIGNMENT_PATTERN, $text, $match) && ! $this->isPlaceholder($match[2])) {
            return 'hard-coded '.strtolower($match[1]);
        }

        return null;
    }

    private function isPlaceholder(string $value): bool
    {
        $value = strtolower($value);

        foreach (self::PLACEHOLDERS as $placeholder) {
            if (str_contains($value, $placeholder)) {
                return true;
            }
        }

        return false;
    }

    /** ".env" or ".env.production", but not ".env.example" (that one is meant to be shared). */
    private function isEnvFile(ChangedFile $file): bool
    {
        $name = $file->fileName();

        return ($name === '.env' || str_starts_with($name, '.env.'))
            && ! in_array($name, ['.env.example', '.env.sample', '.env.template', '.env.dist'], true);
    }

    /** A committed .env file: one finding for the file, pointing at the first real value. */
    private function inspectEnvFile(ChangedFile $file): array
    {
        foreach ($file->addedLines() as $lineNumber => $text) {
            if (preg_match('/^\s*[A-Z0-9_]+\s*=\s*\S+/', $text)) {
                return [$this->finding($file->path, $lineNumber, 'An environment file with real settings (.env) was added. It can hold passwords and keys: remove it from Git and add it to .gitignore.')];
            }
        }

        return [];
    }
}
