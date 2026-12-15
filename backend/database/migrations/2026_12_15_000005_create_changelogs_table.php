<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The drafted changelog for an analysis (F23, F24). One per analysis.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('changelogs', function (Blueprint $table) {
            $table->id();

            // unique(): an analysis has at most one changelog (one-to-one)
            $table->foreignId('analysis_id')->unique()->constrained()->cascadeOnDelete();

            // Markdown text grouped as Added, Changed, Fixed, Removed, Security
            $table->longText('markdown_body');

            $table->string('status', 20)->default('draft');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('changelogs');
    }
};
