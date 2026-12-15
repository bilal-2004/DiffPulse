<?php

namespace Tests\Unit;

use App\Services\Analysis\NoiseFilter;
use App\Services\GitHub\ChangedFile;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Unit tests for skipping noise files (F11). */
class NoiseFilterTest extends TestCase
{
    private function file(string $path, ?string $patch = '@@ -1 +1 @@', int $additions = 1): ChangedFile
    {
        return new ChangedFile($path, 'modified', $additions, 0, $patch);
    }

    #[DataProvider('noiseFiles')]
    public function test_noise_files_are_skipped(string $path): void
    {
        $this->assertTrue((new NoiseFilter)->isNoise($this->file($path)));
    }

    public static function noiseFiles(): array
    {
        return [
            'npm lockfile' => ['package-lock.json'],
            'composer lockfile in a folder' => ['backend/composer.lock'],
            'yarn lockfile' => ['yarn.lock'],
            'image' => ['public/Logo.PNG'],
            'font' => ['fonts/inter.woff2'],
            'minified js' => ['dist/app.min.js'],
            'minified css' => ['dist/site.min.css'],
        ];
    }

    #[DataProvider('usefulFiles')]
    public function test_source_files_are_kept(string $path): void
    {
        $this->assertFalse((new NoiseFilter)->isNoise($this->file($path)));
    }

    public static function usefulFiles(): array
    {
        return [
            'php' => ['app/Models/User.php'],
            'typescript' => ['src/App.tsx'],
            'normal js' => ['src/main.js'],
            'package.json is not a lockfile' => ['package.json'],
        ];
    }

    public function test_a_binary_file_with_no_diff_is_skipped(): void
    {
        $this->assertTrue((new NoiseFilter)->isNoise($this->file('tools/runner', null, 0)));
    }

    public function test_keep_useful_returns_only_the_useful_files_in_order(): void
    {
        $kept = (new NoiseFilter)->keepUseful([
            $this->file('a.php'), $this->file('yarn.lock'), $this->file('b.ts'),
        ]);

        $this->assertSame(['a.php', 'b.ts'], array_map(fn (ChangedFile $f) => $f->path, $kept));
    }
}
