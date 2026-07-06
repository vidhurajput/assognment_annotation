"use client";

import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

// Safe render path for the UNTRUSTED streamed markdown.
//
// The pipeline order is the whole point:
//   1. remarkGfm      — parse markdown (tables, code fences, etc.)
//   2. rehypeRaw      — parse the embedded raw HTML into real hast nodes
//   3. rehypeSanitize — walk that tree and drop anything not on its allow-list
//
// rehypeSanitize MUST run after rehypeRaw: raw turns "<script>…"/"<img onerror=…>"
// into nodes, then sanitize strips the <script> element and the onerror attribute
// using its default (GitHub) schema. react-markdown also never uses
// dangerouslySetInnerHTML for this — it builds React elements — so nothing in the
// summary is ever executed as HTML/JS. This is where all untrusted content is
// neutralized; see DECISIONS.md.
export function SummaryMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-body text-sm leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
