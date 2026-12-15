<?php

namespace App\Enums;

/**
 * The role a user has inside ONE repository (F4).
 *
 * A user can be a Maintainer in one repository and a Developer in another,
 * so the role is stored on the repository_members table, not on users.
 */
enum Role: string
{
    case Maintainer = 'maintainer';
    case Developer = 'developer';
}
