"use client";

import { memo, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { normalizeChatMarkdown } from "@/lib/formatting/chatMarkdown";
import { cn } from "@/lib/utils";
import {
  chatMarkdownComponents,
  chatMarkdownRehypePlugins,
  chatMarkdownRemarkPlugins,
} from "@/components/chat/chatMarkdownRenderer";

interface ChatMarkdownProps {
  content: string;
  className?: string;
  isNormalized?: boolean;
  skipCitationClean?: boolean;
}

export const ChatMarkdown = memo(function ChatMarkdown({
  content,
  className,
  isNormalized = false,
  skipCitationClean = false,
}: ChatMarkdownProps) {
  const normalizedContent = useMemo(
    () =>
      isNormalized
        ? content
        : normalizeChatMarkdown(content, { skipCitationClean }),
    [content, isNormalized, skipCitationClean]
  );

  return (
    <div
      className={cn(
        "max-w-full overflow-x-hidden break-words text-left text-body-sm [overflow-wrap:anywhere] md:text-body",
        className
      )}
    >
      <ReactMarkdown
        skipHtml
        remarkPlugins={chatMarkdownRemarkPlugins}
        rehypePlugins={chatMarkdownRehypePlugins}
        components={chatMarkdownComponents}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
});
