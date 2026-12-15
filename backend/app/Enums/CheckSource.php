<?php

namespace App\Enums;

/** Which check produced a finding (F16 to F20). */
enum CheckSource: string
{
    case SecretLeak = 'secret_leak';
    case DebugLeftover = 'debug_leftover';
    case MissingTests = 'missing_tests';
    case LargeFile = 'large_file';
    case AiReview = 'ai_review';

    /** The default severity each rule-based check uses (from the brief). */
    public function defaultSeverity(): ?Severity
    {
        return match ($this) {
            self::SecretLeak => Severity::High,
            self::MissingTests => Severity::Medium,
            self::DebugLeftover, self::LargeFile => Severity::Low,
            self::AiReview => null, // the AI decides the severity itself
        };
    }
}
