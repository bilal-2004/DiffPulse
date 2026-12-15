<?php

namespace App\Support;

use App\Models\Repository;

/**
 * A checked GitHub pull request link, split into owner, repository name and number (F9).
 * Works like GitHubRepositoryUrl: the only way to get one is parse().
 *
 *   GitHubPullRequestUrl::parse('https://github.com/laravel/framework/pull/123')
 *     -> owner "laravel", name "framework", number 123
 */
final class GitHubPullRequestUrl
{
    /** The same pattern as the frontend: https://github.com/{owner}/{repo}/pull/{number} */
    private const PATTERN = '#^https://github\.com/([\w.-]+)/([\w.-]+)/pull/(\d+)$#';

    private function __construct(
        public readonly string $owner,
        public readonly string $name,
        public readonly int $number,
    ) {}

    /** Returns null when the text is not a GitHub pull request link. */
    public static function parse(string $url): ?self
    {
        $url = rtrim(trim($url), '/'); // forgive spaces and a trailing "/"

        if (! preg_match(self::PATTERN, $url, $parts)) {
            return null;
        }

        [, $owner, $name, $number] = $parts;

        if ((int) $number < 1) {
            return null; // there is no pull request number 0
        }

        return new self($owner, $name, (int) $number);
    }

    /** True when the link points into this repository (names compared without caring about case). */
    public function belongsTo(Repository $repository): bool
    {
        return strcasecmp($this->owner, $repository->owner) === 0
            && strcasecmp($this->name, $repository->name) === 0;
    }

    public function url(): string
    {
        return "https://github.com/{$this->owner}/{$this->name}/pull/{$this->number}";
    }
}
