<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Remembers which files a pull request added, changed or removed, so the
 * changelog draft can group them (F23). Older analyses keep null here.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('analyses', function (Blueprint $table) {
            // [ { "path": "src/a.php", "status": "added", "additions": 10, "deletions": 0 }, ... ]
            $table->json('changed_files')->nullable()->after('files_done');
        });
    }

    public function down(): void
    {
        Schema::table('analyses', function (Blueprint $table) {
            $table->dropColumn('changed_files');
        });
    }
};
