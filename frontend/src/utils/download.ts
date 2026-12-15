// Download Markdown content as a file

export function downloadMarkdown(
  content: string,
  filename: string
): void {
  const safeFilename = Array.from(filename.trim())
    .map((character) =>
      character.charCodeAt(0) < 32
        ? "_"
        : character
    )
    .join("")
    .replace(/[<>:"/\\|?*]/g, "_");

  const finalFilename = safeFilename
    .toLowerCase()
    .endsWith(".md")
    ? safeFilename
    : `${safeFilename || "diffpulse-report"}.md`;

  const blob = new Blob([content], {
    type: "text/markdown;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = finalFilename;

  document.body.appendChild(link);

  try {
    link.click();
  } finally {
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

// Generate review report filename

export function getReviewReportFilename(
  prNumber: number
): string {
  return `diffpulse-review-pr-${prNumber}.md`;
}

// Generate changelog filename

export function getChangelogFilename(
  prNumber: number
): string {
  return `diffpulse-changelog-pr-${prNumber}.md`;
}