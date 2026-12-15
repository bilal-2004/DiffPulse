<?php

namespace App\Http\Requests\Findings;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * PATCH /api/findings/{id}  { decision: "accepted" | "dismissed", reason? }  (F21)
 */
class DecideFindingRequest extends FormRequest
{
    /**
     * Who may decide is checked by FindingPolicy::triage: a Maintainer always,
     * a Developer only on someone else's pull request. This runs BEFORE the
     * rules, so a Developer on their own PR gets 403 FORBIDDEN.
     */
    public function authorize(): bool
    {
        return $this->user()->can('triage', $this->route('finding'));
    }

    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::in(['accepted', 'dismissed'])],
            // Dismissing needs a reason of at least 10 characters (spaces at the ends don't count).
            // For "accepted" the reason is ignored.
            'reason' => ['exclude_unless:decision,dismissed', 'required', 'string', 'min:10', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'decision.required' => 'Choose accepted or dismissed.',
            'decision.in' => 'Choose accepted or dismissed.',
            'reason.required' => 'Dismissal reason must contain at least 10 characters.',
            'reason.min' => 'Dismissal reason must contain at least 10 characters.',
        ];
    }

    public function decision(): string
    {
        return $this->validated('decision');
    }

    /** The reason, only for a dismissal. */
    public function reason(): ?string
    {
        return $this->decision() === 'dismissed' ? $this->validated('reason') : null;
    }
}
