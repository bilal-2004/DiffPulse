<?php

namespace Tests\Unit;

use App\Support\GitHubPullRequestUrl;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Unit tests for the pull request link checker (F9). */
class GitHubPullRequestUrlTest extends TestCase
{
    public function test_it_splits_a_valid_link_into_owner_name_and_number(): void
    {
        $link = GitHubPullRequestUrl::parse(' https://github.com/laravel/framework/pull/123/ ');

        $this->assertNotNull($link);
        $this->assertSame('laravel', $link->owner);
        $this->assertSame('framework', $link->name);
        $this->assertSame(123, $link->number);
        $this->assertSame('https://github.com/laravel/framework/pull/123', $link->url());
    }

    #[DataProvider('badLinks')]
    public function test_it_rejects_links_that_are_not_a_pull_request(string $url): void
    {
        $this->assertNull(GitHubPullRequestUrl::parse($url));
    }

    public static function badLinks(): array
    {
        return [
            'a repository link' => ['https://github.com/owner/repo'],
            'no number' => ['https://github.com/owner/repo/pull/'],
            'an issue link' => ['https://github.com/owner/repo/issues/5'],
            'not GitHub' => ['https://gitlab.com/owner/repo/pull/5'],
            'pull request zero' => ['https://github.com/owner/repo/pull/0'],
            'extra path' => ['https://github.com/owner/repo/pull/5/files'],
        ];
    }
}
