import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { FileText } from "lucide-react";

interface MarkdownViewerProps {
  markdown: string;
  className?: string;
  emptyMessage?: string;
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-5 mt-7 break-words border-b border-aurora-glacier/40 pb-4 text-2xl font-extrabold tracking-tight text-aurora-text first:mt-0 sm:text-3xl">
      {children}
    </h1>
  ),

  h2: ({ children }) => (
    <h2 className="mb-4 mt-7 border-b border-aurora-glacier/30 pb-3 text-xl font-extrabold text-aurora-text">
      {children}
    </h2>
  ),

  h3: ({ children }) => (
    <h3 className="mb-3 mt-6 text-lg font-bold text-aurora-text">
      {children}
    </h3>
  ),

  h4: ({ children }) => (
    <h4 className="mb-3 mt-5 text-base font-bold text-aurora-text">
      {children}
    </h4>
  ),

  h5: ({ children }) => (
    <h5 className="mb-2 mt-4 text-sm font-bold text-aurora-text">
      {children}
    </h5>
  ),

  h6: ({ children }) => (
    <h6 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-aurora-muted">
      {children}
    </h6>
  ),

  p: ({ children }) => (
    <p className="my-3 break-words text-sm leading-7 text-aurora-text">
      {children}
    </p>
  ),

  strong: ({ children }) => (
    <strong className="font-extrabold text-aurora-text">
      {children}
    </strong>
  ),

  em: ({ children }) => (
    <em className="italic text-aurora-muted">
      {children}
    </em>
  ),

  ul: ({ children, className }) => (
    <ul
      className={`my-4 list-disc space-y-2 pl-6 text-sm leading-relaxed text-aurora-text marker:text-aurora-primary ${className ?? ""}`}
    >
      {children}
    </ul>
  ),

  ol: ({ children, start }) => (
    <ol
      start={start}
      className="my-4 list-decimal space-y-2 pl-6 text-sm leading-relaxed text-aurora-text marker:font-bold marker:text-aurora-primary"
    >
      {children}
    </ol>
  ),

  li: ({ children, className }) => (
    <li className={`break-words pl-1 ${className ?? ""}`}>
      {children}
    </li>
  ),

  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-semibold text-aurora-primary underline decoration-aurora-primary/40 underline-offset-4 hover:decoration-aurora-primary"
    >
      {children}
    </a>
  ),

  blockquote: ({ children }) => (
    <blockquote className="my-5 rounded-r-xl border-l-4 border-aurora-primary bg-aurora-primary/5 px-5 py-3 italic text-aurora-muted">
      {children}
    </blockquote>
  ),

  hr: () => (
    <hr className="my-7 border-aurora-glacier/40" />
  ),

  code: ({ children, className }) => (
    <code
      className={`break-words rounded-md bg-aurora-primary/10 px-1.5 py-0.5 font-mono text-xs font-medium text-aurora-primary ${className ?? ""}`}
    >
      {children}
    </code>
  ),

  pre: ({ children }) => (
    <pre className="my-5 overflow-x-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 font-mono text-xs leading-relaxed text-slate-100 [&>code]:whitespace-pre [&>code]:break-normal [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-slate-100">
      {children}
    </pre>
  ),

  table: ({ children }) => (
    <div className="my-5 overflow-x-auto rounded-xl border border-aurora-glacier/40">
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        {children}
      </table>
    </div>
  ),

  thead: ({ children }) => (
    <thead className="bg-aurora-primary/10 text-aurora-text">
      {children}
    </thead>
  ),

  tbody: ({ children }) => (
    <tbody className="divide-y divide-aurora-glacier/30 bg-white/40">
      {children}
    </tbody>
  ),

  tr: ({ children }) => (
    <tr className="transition-colors hover:bg-white/50">
      {children}
    </tr>
  ),

  th: ({ children, style }) => (
    <th
      scope="col"
      style={style}
      className="border-b border-aurora-glacier/40 px-4 py-3 font-extrabold text-aurora-text"
    >
      {children}
    </th>
  ),

  td: ({ children, style }) => (
    <td
      style={style}
      className="break-words px-4 py-3 leading-relaxed text-aurora-muted"
    >
      {children}
    </td>
  ),

  input: ({ checked }) => (
    <input
      type="checkbox"
      checked={Boolean(checked)}
      disabled
      readOnly
      aria-label={checked ? "Completed task" : "Incomplete task"}
      className="mr-2 h-4 w-4 align-middle accent-aurora-primary"
    />
  ),

  del: ({ children }) => (
    <del className="text-aurora-muted line-through">
      {children}
    </del>
  ),

  img: ({ alt }) => (
    <span className="inline-block rounded-lg border border-aurora-glacier/40 bg-aurora-background px-3 py-2 text-xs italic text-aurora-muted">
      [Image: {alt || "External image"}]
    </span>
  ),
};

export default function MarkdownViewer({
  markdown,
  className = "",
  emptyMessage = "No Markdown content is available.",
}: MarkdownViewerProps) {
  if (!markdown.trim()) {
    return (
      <div
        className={`flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-aurora-glacier/30 bg-white/30 p-8 text-center ${className}`}
      >
        <div className="rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">
          <FileText size={32} />
        </div>

        <h3 className="mt-5 text-sm font-extrabold text-aurora-text">
          No content available
        </h3>

        <p className="mt-2 max-w-sm text-xs leading-relaxed text-aurora-muted">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <article
      className={`min-w-0 break-words text-aurora-text ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
        skipHtml
      >
        {markdown}
      </ReactMarkdown>
    </article>
  );
}