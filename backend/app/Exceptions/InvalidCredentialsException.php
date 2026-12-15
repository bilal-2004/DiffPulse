<?php

namespace App\Exceptions;

/**
 * Thrown when the email or the password is wrong (F2).
 *
 * The message never says WHICH one was wrong. If it did, an attacker
 * could find out which emails have accounts.
 */
class InvalidCredentialsException extends ApiException
{
    public function __construct()
    {
        parent::__construct('Invalid email or password.');
    }

    public function errorCode(): string
    {
        return 'UNAUTHENTICATED'; // the frontend's Login page shows its generic error for this code
    }

    public function status(): int
    {
        return 401;
    }
}
