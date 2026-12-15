<?php

namespace App\Support;

/**
 * A checked GitHub repository link, split into owner and name (F5).
 *
 * The constructor is private, so the only way to get one is parse().
 * That means every GitHubRepositoryUrl object is guaranteed to be valid.
 *
 *   GitHubRepositoryUrl::parse('https://github.com/laravel/framework/')
 *     -> owner "laravel", name "framework"
 *   GitHubRepositoryUrl::parse('https://gitlab.com/a/b')  -> null
 */
final class GitHubRepositoryUrl
{
    /** The same pattern the frontend uses: https://github.com/{owner}/{repo} and nothing after it. */
    private const PATTERN = '#^https://github\.com/([\w.-]+)/([\w.-]+)$#';

    private function __construct(
        public readonly string $owner,
        public readonly string $name,
    ) {}

    /** Returns null when the text is not a plain GitHub repository link. */
    public static function parse(string $url): ?self
    {
        // Forgive small differences: spaces, a trailing "/" and a ".git" ending.
        $url = trim($url);
        $url = rtrim($url, '/');
        $url = preg_replace('/\.git$/i', '', $url);

        if (! preg_match(self::PATTERN, $url, $parts)) {
            return null; // also rejects .../pull/5, because the pattern stops after {repo}
        }

        [, $owner, $name] = $parts;

        // "." and ".." are folder tricks, never real names.
        if (in_array($owner, ['.', '..'], true) || in_array($name, ['.', '..'], true)) {
            return null;
        }

        return new self($owner, $name);
    }

    /** The tidy form we store, e.g. https://github.com/laravel/framework */
    public function url(): string
    {
        return "https://github.com/{$this->owner}/{$this->name}";
    }
}
