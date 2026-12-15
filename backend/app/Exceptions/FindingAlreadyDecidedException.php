<?php

namespace App\Exceptions;

/**
 * A finding that was accepted or dismissed cannot be decided again (F21).
 * The frontend's finding card shows the message stored under "status".
 */
class FindingAlreadyDecidedException extends ApiException
{
    public function __construct()
    {
        parent::__construct('This finding has already been decided.');
    }

    public function errorCode(): string
    {
        return 'FINDING_ALREADY_DECIDED';
    }

    public function status(): int
    {
        return 422;
    }

    public function fields(): array
    {
        return ['status' => [$this->getMessage()]];
    }
}
