<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who belongs to which repository, and with which role (F4, F7, F8).
 *
 * This is a "pivot" (link) table for the many-to-many relationship
 * between users and repositories: one user can be in many repositories,
 * and one repository has many users.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repository_members', function (Blueprint $table) {
            $table->id();

            // cascadeOnDelete: if the repository is deleted, its member rows go too
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();

            // 'maintainer' or 'developer' (see App\Enums\Role)
            $table->string('role', 20);

            $table->timestamps();

            // A user can only be a member of the same repository once (F7)
            $table->unique(['repository_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repository_members');
    }
};
