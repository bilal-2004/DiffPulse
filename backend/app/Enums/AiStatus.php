<?php

namespace App\Enums;

/**
 * The state of the AI review, tracked separately from the main analysis.
 * If the AI service fails, the rule-based findings still appear and the
 * AI part is marked "failed" so it can be retried.
 */
enum AiStatus: string
{
    case Pending = 'pending';
    case Running = 'running';
    case Completed = 'completed';
    case Failed = 'failed';
}
