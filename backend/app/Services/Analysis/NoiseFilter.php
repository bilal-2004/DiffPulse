<?php

namespace App\Services\Analysis;

use App\Services\GitHub\ChangedFile;

/**
 * Skips files that are not worth checking (F11): lockfiles, images,
 * binaries and minified .min.js / .min.css files.
 */
class NoiseFilter
{
    /** Files written by package managers, never by people. */
    private const LOCKFILES = [
        'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'composer.lock',
        'gemfile.lock', 'cargo.lock', 'poetry.lock', 'pipfile.lock', 'go.sum',
    ];

    /** Images, fonts, archives, media and other binary files. */
    private const BINARY_EXTENSIONS = [
        'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'svg', 'webp',
        'woff', 'woff2', 'ttf', 'eot', 'otf',
        'pdf', 'zip', 'gz', 'tar', 'rar', '7z', 'jar',
        'exe', 'dll', 'so', 'dylib', 'bin',
        'mp3', 'mp4', 'wav', 'mov', 'avi',
    ];

    /**
     * Keeps only the files worth checking.
     *
     * @param  ChangedFile[]  $files
     * @return ChangedFile[]
     */
    public function keepUseful(array $files): array
    {
        return array_values(array_filter($files, fn (ChangedFile $file) => ! $this->isNoise($file)));
    }

    public function isNoise(ChangedFile $file): bool
    {
        $name = $file->fileName();
        $extension = pathinfo($name, PATHINFO_EXTENSION);

        return in_array($name, self::LOCKFILES, true)
            || in_array($extension, self::BINARY_EXTENSIONS, true)
            || str_ends_with($name, '.min.js')
            || str_ends_with($name, '.min.css')
            // GitHub sends no "patch" for binary files, so there is nothing to read.
            || ($file->patch === null && $file->changedLines() === 0);
    }
}
