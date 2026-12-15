<?php

namespace Tests\Unit;

use App\Support\GitHubRepositoryUrl;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Unit tests for the repository link checker (F5).
 * "Unit" = tests one class on its own, with no database and no web requests.
 */
class GitHubRepositoryUrlTest extends TestCase
{
    public function test_it_splits_a_valid_link_into_owner_and_name(): void
    {
        $link = GitHubRepositoryUrl::parse('https://github.com/laravel/framework');

        $this->assertNotNull($link);
        $this->assertSame('laravel', $link->owner);
        $this->assertSame('framework', $link->name);
        $this->assertSame('https://github.com/laravel/framework', $link->url());
    }

    public function test_it_forgives_spaces_a_trailing_slash_and_a_git_ending(): void
    {
        $this->assertSame(
            'https://github.com/vercel/next.js',
            GitHubRepositoryUrl::parse('  https://github.com/vercel/next.js.git/ ')?->url()
        );
    }

    #[DataProvider('badLinks')]
    public function test_it_rejects_links_that_are_not_a_github_repository(string $url): void
    {
        $this->assertNull(GitHubRepositoryUrl::parse($url));
    }

    public static function badLinks(): array
    {
        return [
            'not GitHub' => ['https://gitlab.com/owner/repo'],
            'a pull request link' => ['https://github.com/owner/repo/pull/5'],
            'owner only' => ['https://github.com/owner'],
            'plain http' => ['http://github.com/owner/repo'],
            'folder trick' => ['https://github.com/owner/..'],
            'empty' => [''],
        ];
    }
}
