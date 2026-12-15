<?php

namespace App\Http\Requests\Changelogs;

use Illuminate\Foundation\Http\FormRequest;

/**
 * PUT /api/analyses/{id}/changelog  { markdown_body }  (F23)
 */
class UpdateChangelogRequest extends FormRequest
{
    /** Only a Maintainer of the repository may edit the changelog. Runs before the rules. */
    public function authorize(): bool
    {
        return $this->user()->can('manageChangelog', $this->route('analysis')->repository);
    }

    public function rules(): array
    {
        return [
            'markdown_body' => ['required', 'string', 'max:100000'],
        ];
    }

    public function messages(): array
    {
        return [
            'markdown_body.required' => 'Enter changelog content before saving.',
            'markdown_body.max' => 'The changelog is too long.',
        ];
    }
}
