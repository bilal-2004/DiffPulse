<?php

namespace App\Support;

/**
 * Makes outside text (from GitHub or the AI) safe to put inside Markdown,
 * so it can't add links, images or HTML. Used by the review report (F22)
 * and the changelog draft (F23).
 */
final class MarkdownText
{
    private function __construct() {}

    /** One line of plain text: every Markdown and HTML character is escaped. */
    public static function plain(string $value): string
    {
        $value = trim(preg_replace('/\s+/', ' ', $value));

        return preg_replace('/[\\\\`*_{}\[\]()#!|~]/', '\\\\$0', self::html($value));
    }

    /**
     * Keeps line breaks, bold text, lists and `code`, but not links,
     * images or HTML. For text we wrote the layout of, such as the AI summary.
     */
    public static function withFormatting(string $value): string
    {
        return preg_replace('/[\\\\\[\]()!|]/', '\\\\$0', self::html(trim($value)));
    }

    private static function html(string $value): string
    {
        return str_replace(['&', '<', '>'], ['&amp;', '&lt;', '&gt;'], $value);
    }
}
