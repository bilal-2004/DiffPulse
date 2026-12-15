<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A public GitHub repository that a team has added to DiffPulse (F5).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('repositories', function (Blueprint $table) {
            $table->id();

            // https://github.com/{owner}/{name} is split into its two parts
            $table->string('owner');
            $table->string('name');
            $table->string('url');

            // The user who added the repository (they become its first Maintainer).
            // restrictOnDelete: a user who created repositories cannot simply be deleted.
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();

            $table->timestamps();

            // The same GitHub repository cannot be added twice
            $table->unique(['owner', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('repositories');
    }
};
