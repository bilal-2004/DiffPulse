<?php

namespace App\Services\GitHub;

/**
 * The few facts we need about a pull request, read from GitHub (F10).
 * "readonly" means the values can never change after it is made.
 */
final class PullRequest
{
    public function __construct(
        public readonly int $number,
        public readonly string $title,
        public readonly string $headSha, // the PR's latest commit, used for caching later (F14)
    ) {}
}
