<?php

namespace App\Http\Requests\Repositories;

use App\Support\GitHubRepositoryUrl;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Checks the "Add repository" form before the controller runs (F5).
 * Only the shape of the link is checked here. Whether it is public on
 * GitHub, and whether it was already added, is checked by RepositoryService.
 */
class StoreRepositoryRequest extends FormRequest
{
    /** Any logged-in user may add a repository. */
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'url' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail) {
                    if (GitHubRepositoryUrl::parse((string) $value) === null) {
                        $fail('Enter a valid GitHub repository URL, like https://github.com/owner/repo.');
                    }
                },
            ],
        ];
    }

    /** The checked link, split into owner and name. Only call after validation passed. */
    public function githubUrl(): GitHubRepositoryUrl
    {
        return GitHubRepositoryUrl::parse($this->validated('url'));
    }
}
