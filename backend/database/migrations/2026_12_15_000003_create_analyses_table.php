<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One run of DiffPulse over one pull request (F9 to F15).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analyses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();

            // Who pasted the PR link. restrictOnDelete keeps the history honest (F15).
            $table->foreignId('submitted_by')->constrained('users')->restrictOnDelete();

            // The pull request itself
            $table->string('pr_url');
            $table->unsignedInteger('pr_number');
            $table->string('pr_title')->nullable();   // filled in after GitHub is fetched
            $table->string('head_sha', 40)->nullable(); // the PR's latest commit, used for caching (F14)

            // Progress (F12, F13)
            $table->string('status', 20)->default('queued');
            $table->string('strategy', 20)->nullable(); // decided once we know the size
            $table->unsignedInteger('files_total')->default(0);
            $table->unsignedInteger('files_done')->default(0);

            // If the whole analysis fails (e.g. PR_NOT_FOUND, RATE_LIMITED)
            $table->string('error_code')->nullable();
            $table->text('error_message')->nullable();

            // The AI review is tracked on its own, so rule findings survive an AI failure
            $table->string('ai_status', 20)->default('pending');
            $table->string('ai_error_code')->nullable();
            $table->text('ai_error_message')->nullable();

            // The AI's summary of the PR, used in the review report (F22)
            $table->longText('summary')->nullable();

            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            // Fast lookups for: "has this PR at this commit already been analyzed?" (F14)
            $table->index(['repository_id', 'pr_number', 'head_sha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analyses');
    }
};
