<?php

namespace App\Http\Requests\Members;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Checks the "Add member" form (F7). Whether the person is already a
 * member is checked in MemberService, because it depends on the repository.
 * Who is ALLOWED to add members is checked in authorize(), using RepositoryPolicy.
 */
class AddMemberRequest extends FormRequest
{
    /**
     * Only a Maintainer may add members. This runs BEFORE the rules below,
     * so a Developer gets 403 FORBIDDEN even if the email is wrong.
     */
    public function authorize(): bool
    {
        return $this->user()->can('manageMembers', $this->route('repository'));
    }

    /** "  Bilal@Mail.com " becomes "bilal@mail.com", the way emails are saved at sign-up. */
    protected function prepareForValidation(): void
    {
        $this->merge(['email' => strtolower(trim((string) $this->input('email')))]);
    }

    public function rules(): array
    {
        return [
            // exists:users,email = there must be a registered user with this email
            'email' => ['required', 'string', 'email', 'max:255', 'exists:users,email'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.exists' => 'No registered DiffPulse user was found with this email.',
        ];
    }
}
