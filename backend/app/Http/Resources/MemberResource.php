<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One person in a repository's member list. Matches the frontend's
 *   interface RepositoryMember extends User { role }  ->  { id, name, email, role }
 *
 * The role comes from the repository_members row (->pivot), because the
 * same user can have a different role in another repository.
 *
 * @mixin User
 */
class MemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->pivot->role->value,
        ];
    }
}
