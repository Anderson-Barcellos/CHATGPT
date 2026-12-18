"use client";

import { useEffect, useRef } from "react";
import { ChatMarkdown } from "@/components/chat/ChatMarkdown";
import styles from "./ReasoningRollingWindow.module.css";

interface ReasoningRollingWindowProps {
  content: string;
  isNormalized?: boolean;
}

export function ReasoningRollingWindow({
  content,
  isNormalized = false,
}: ReasoningRollingWindowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);

    const step = () => {
      const target = Math.max(0, node.scrollHeight - node.clientHeight);
      const diff = target - node.scrollTop;
      if (Math.abs(diff) <= 1.5) {
        node.scrollTop = node.scrollHeight;
        frameRef.current = null;
        return;
      }
      node.scrollTop += diff * 0.25;
      frameRef.current = window.requestAnimationFrame(step);
    };
    frameRef.current = window.requestAnimationFrame(step);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [content]);

  return (
    <div className={styles.window} aria-live="polite">
      <div ref={scrollerRef} className={styles.scroller}>
        <div className={styles.content}>
          <ChatMarkdown
            content={content}
            className="leading-5 text-foreground/70 md:text-caption md:leading-6"
            isNormalized={isNormalized}
          />
        </div>
      </div>
    </div>
  );
}
