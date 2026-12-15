<?php

namespace App\Enums;

/** How serious a finding is. High findings block changelog approval (F24). */
enum Severity: string
{
    case High = 'high';
    case Medium = 'medium';
    case Low = 'low';
}
