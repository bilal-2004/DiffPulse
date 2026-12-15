<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One problem found by a check (F16 to F20), and the team's decision on it (F21).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('findings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('analysis_id')->constrained()->cascadeOnDelete();

            // Where the problem is
            $table->string('file_path');
            $table->unsignedInteger('line')->nullable(); // some findings are about the whole file

            // What the problem is
            $table->string('severity', 10); // high / medium / low
            $table->string('source', 30);   // which check raised it
            $table->text('message');

            // The human decision (F21)
            $table->string('status', 20)->default('pending');
            $table->text('dismiss_reason')->nullable();
            // nullOnDelete: if the reviewer's account is deleted, keep the finding
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();

            $table->timestamps();

            // Fast counting of e.g. "pending High findings in this analysis" (F6, F24)
            $table->index(['analysis_id', 'status', 'severity']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('findings');
    }
};
