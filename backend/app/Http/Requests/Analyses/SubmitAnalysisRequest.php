<?php

namespace App\Http\Requests\Analyses;

use App\Exceptions\InvalidPrUrlException;
use App\Models\Repository;
use App\Support\GitHubPullRequestUrl;
use Closure;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Checks the "Analyze a PR" form (F9): the link must be a GitHub pull
 * request link AND belong to the repository it is submitted to.
 */
class SubmitAnalysisRequest extends FormRequest
{
    /** Any member may submit (RepositoryPolicy::submitAnalysis). Runs before the rules. */
    public function authorize(): bool
    {
        return $this->user()->can('submitAnalysis', $this->repository());
    }

    public function rules(): array
    {
        return [
            'pr_url' => [
                'required',
                'string',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail) {
                    $link = GitHubPullRequestUrl::parse((string) $value);

                    if ($link === null) {
                        $fail('Enter a valid GitHub pull request URL, like https://github.com/owner/repo/pull/12.');
                    } elseif (! $link->belongsTo($this->repository())) {
                        $fail("This pull request is not in {$this->repository()->owner}/{$this->repository()->name}.");
                    }
                },
            ],
        ];
    }

    /** Use the brief's INVALID_PR_URL code instead of the general VALIDATION_FAILED. */
    protected function failedValidation(Validator $validator): void
    {
        throw new InvalidPrUrlException($validator->errors()->first('pr_url'));
    }

    /** The checked link. Only call after validation passed. */
    public function pullRequestUrl(): GitHubPullRequestUrl
    {
        return GitHubPullRequestUrl::parse($this->validated('pr_url'));
    }

    private function repository(): Repository
    {
        return $this->route('repository');
    }
}
