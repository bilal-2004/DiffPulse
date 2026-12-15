<?php

namespace App\Services\GitHub;

use App\Exceptions\GitHubRateLimitedException;
use App\Exceptions\GitHubUnavailableException;
use App\Exceptions\PrivateRepositoryException;
use App\Exceptions\PrNotFoundException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * The ONLY class that talks to GitHub's API.
 *
 * Keeping every GitHub call here means the rest of the app never deals
 * with HTTP details, and tests can fake GitHub with Http::fake().
 */
class GitHubClient
{
    private const BASE_URL = 'https://api.github.com';

    /** GitHub sends at most 100 files per page and at most 3000 files per pull request. */
    private const FILES_PER_PAGE = 100;

    private const MAX_FILE_PAGES = 30;

    /**
     * Looks up a public repository (F5).
     *
     * @return array{owner: string, name: string, url: string} GitHub's own spelling of the names
     *
     * @throws PrivateRepositoryException when it is private or does not exist
     * @throws GitHubRateLimitedException when GitHub says we asked too often
     * @throws GitHubUnavailableException when GitHub cannot be reached
     */
    public function getRepository(string $owner, string $name): array
    {
        $response = $this->get("/repos/{$owner}/{$name}");

        // GitHub answers 404 for BOTH "does not exist" and "private" when we
        // are not allowed to see it, so both count as the same error.
        if ($response->status() === 404 || $response->json('private') === true) {
            throw new PrivateRepositoryException;
        }

        $this->failUnlessOk($response);

        return [
            'owner' => $response->json('owner.login'),
            'name' => $response->json('name'),
            'url' => $response->json('html_url'),
        ];
    }

    /**
     * Reads a pull request's title and latest commit (F10).
     *
     * @throws PrNotFoundException when there is no such pull request
     */
    public function getPullRequest(string $owner, string $name, int $number): PullRequest
    {
        $response = $this->get("/repos/{$owner}/{$name}/pulls/{$number}");

        if ($response->status() === 404) {
            throw new PrNotFoundException;
        }

        $this->failUnlessOk($response);

        return new PullRequest(
            number: $number,
            title: (string) $response->json('title'),
            headSha: (string) $response->json('head.sha'),
        );
    }

    /**
     * Reads every file the pull request changes, page by page (F10).
     *
     * @return ChangedFile[]
     */
    public function getPullRequestFiles(string $owner, string $name, int $number): array
    {
        $files = [];

        for ($page = 1; $page <= self::MAX_FILE_PAGES; $page++) {
            $response = $this->get("/repos/{$owner}/{$name}/pulls/{$number}/files?per_page=".self::FILES_PER_PAGE."&page={$page}");

            if ($response->status() === 404) {
                throw new PrNotFoundException;
            }

            $this->failUnlessOk($response);

            $items = $response->json() ?? [];

            foreach ($items as $item) {
                $files[] = ChangedFile::fromGitHub($item);
            }

            if (count($items) < self::FILES_PER_PAGE) {
                break; // a page that is not full is the last page
            }
        }

        return $files;
    }

    /** Sends a GET request and turns "could not connect" into our own error. */
    private function get(string $path): Response
    {
        try {
            return $this->request()->get(self::BASE_URL.$path);
        } catch (ConnectionException $e) {
            // Write the real reason to storage/logs/laravel.log so we can find it later.
            Log::warning('Could not reach GitHub: '.$e->getMessage());

            throw new GitHubUnavailableException;
        }
    }

    /** The headers every GitHub call needs. A token is optional but raises the limit from 60 to 5000 calls an hour. */
    private function request(): PendingRequest
    {
        $request = Http::acceptJson()
            ->withHeaders(['User-Agent' => 'DiffPulse', 'X-GitHub-Api-Version' => '2022-11-28'])
            ->timeout(10);

        $token = config('services.github.token');

        return $token ? $request->withToken($token) : $request;
    }

    private function failUnlessOk(Response $response): void
    {
        if ($response->successful()) {
            return;
        }

        if ($this->isRateLimited($response)) {
            // Log when the limit resets, so we can tell the user how long to wait.
            $reset = $response->header('X-RateLimit-Reset');
            Log::warning('GitHub rate limit reached.', [
                'limit_per_hour' => $response->header('X-RateLimit-Limit'),
                'resets_at' => $reset ? date('Y-m-d H:i:s', (int) $reset) : null,
                'using_token' => (bool) config('services.github.token'),
            ]);

            throw new GitHubRateLimitedException;
        }

        if ($response->status() === 401) {
            Log::warning('GitHub rejected GITHUB_TOKEN. Check the token in backend/.env (or leave it empty).');
        } else {
            Log::warning("GitHub answered {$response->status()}: ".$response->body());
        }

        throw new GitHubUnavailableException;
    }

    /**
     * GitHub has two limits, and answers 403 or 429 for both:
     *  - the hourly limit (60 an hour without a token): X-RateLimit-Remaining is "0"
     *  - the short "slow down" limit: a Retry-After header says how many seconds to wait
     */
    private function isRateLimited(Response $response): bool
    {
        return in_array($response->status(), [403, 429], true)
            && ($response->header('X-RateLimit-Remaining') === '0' || $response->header('Retry-After') !== '');
    }
}
