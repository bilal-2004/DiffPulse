<?php

namespace App\Enums;

/** A changelog is editable while Draft and read-only once Approved (F24). */
enum ChangelogStatus: string
{
    case Draft = 'draft';
    case Approved = 'approved';
}
