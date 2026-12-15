<?php

namespace App\Enums;

/** Every finding starts as Pending until a team member decides on it (F21). */
enum FindingStatus: string
{
    case Pending = 'pending';
    case Accepted = 'accepted';
    case Dismissed = 'dismissed';
}
