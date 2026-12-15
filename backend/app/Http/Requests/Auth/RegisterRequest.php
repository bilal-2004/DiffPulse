<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

/**
 * Checks the sign-up form before the controller runs (F1).
 * If a rule fails, Laravel stops and returns VALIDATION_FAILED with
 * the field errors, so the controller only ever sees valid data.
 */
class RegisterRequest extends FormRequest
{
    /** Anyone may sign up, logged in or not. */
    public function authorize(): bool
    {
        return true;
    }

    /** Tidy the input first: "  Ali@Mail.com " becomes "ali@mail.com". */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => trim((string) $this->input('name')),
            'email' => strtolower(trim((string) $this->input('email'))),
        ]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            // "confirmed" means password_confirmation must match password
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ];
    }

    /** Friendlier messages than Laravel's defaults. */
    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already registered.',
            'password.confirmed' => 'The passwords do not match.',
        ];
    }
}
