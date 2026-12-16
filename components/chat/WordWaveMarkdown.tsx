"use client";

import { createContext, memo, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import { rehypeWordWave } from "@/lib/chat/rehypeWordWave";
import { INITIAL_FRAME, useWordWave, WORD_FADE_MS, type WordTiming } from "@/lib/chat/useWordWave";
import { normalizeChatMarkdown } from "@/lib/formatting/chatMarkdown";
import type { MessageStreamStatus } from "@/types";
import { cn } from "@/lib/utils";
import {
  chatMarkdownComponents,
  chatMarkdownRehypePlugins,
  chatMarkdownRemarkPlugins,
  createChatMarkdownComponents,
} from "./chatMarkdownRenderer";
import styles from "./WordWave.module.css";

const Streaming = createContext(false);
const AnimationEnabled = createContext<(enabled: boolean) => void>(() => {});
const Frame = createContext(INITIAL_FRAME);
const wavePlugins = [...chatMarkdownRehypePlugins, rehypeWordWave];
const pendingComponents = createChatMarkdownComponents({ renderMermaid: false });

function WaveBody({ total, children }: { total: number; children: ReactNode }) {
  const frame = useWordWave(total, useContext(Streaming));
  const setAnimate = useContext(AnimationEnabled);
  useEffect(() => {
    if (frame.done) return;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const finish = () => {
      if (motion?.matches || document.hidden) setAnimate(false);
    };
    finish();
    motion?.addEventListener("change", finish);
    document.addEventListener("visibilitychange", finish);
    return () => {
      motion?.removeEventListener("change", finish);
      document.removeEventListener("visibilitychange", finish);
    };
  }, [frame.done, setAnimate]);

  return (
    <div data-streaming={frame.done ? undefined : ""}>
      <Frame.Provider value={frame}>{children}</Frame.Provider>
    </div>
  );
}

function WaveGroup({ start, children }: { start: number; children: ReactNode }) {
  const { visible, done } = useContext(Frame);
  return done || start < visible ? children : null;
}

const WaveWord = memo(function WaveWord({ timing, children }: { timing: WordTiming; children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // Dois lotes podem chegar à mesma pintura. Ancorar o início no quadro
    // de origem faz com que startTime + delay siga a ordem das palavras.
    const fade = ref.current?.getAnimations?.()[0];
    if (fade) fade.startTime = timing.frameTime;
  }, [timing]);

  return (
    <span
      ref={ref}
      data-wave-word=""
      className={styles.word}
      style={{ animationDuration: `${WORD_FADE_MS}ms`, animationDelay: `${timing.delay}ms` }}
    >
      {children}
    </span>
  );
});

function WaveText({ start, children, node }: ExtraProps & { start: number; children: string }) {
  const { visible, settled, done, timings } = useContext(Frame);
  const { words } = node!.data as { words: [number, number][] };
  if (done || settled >= start + words.length) return children;
  if (visible <= start) return null;

  // Um único nó para o texto estável. Só as palavras recentes ganham spans.
  const parts: ReactNode[] = [];
  let offset = 0;
  const end = Math.min(words.length, visible - start);
  if (visible === settled) return children.slice(0, words[end - 1][1]);
  for (let i = Math.max(0, settled - start); i < end; i++) {
    const [from, to] = words[i];
    parts.push(children.slice(offset, from));
    parts.push(
      <WaveWord key={start + i} timing={timings[start + i - settled]}>
        {children.slice(from, to)}
      </WaveWord>
    );
    offset = to;
  }
  if (end === words.length) parts.push(children.slice(offset));
  return parts;
}

const PendingCode = pendingComponents.code!;
const ReadyCode = chatMarkdownComponents.code!;
const Code = memo(function Code({ value, className, ready }: {
  value: string; className?: string; ready: boolean;
}) {
  const Renderer = ready && className?.toLowerCase().includes("language-mermaid") ? ReadyCode : PendingCode;
  return <Renderer className={className}>{value}</Renderer>;
});

function WaveCode({ start, children = "", className }: {
  start: number; children?: string; className?: string;
}) {
  const { visible, done } = useContext(Frame);
  const lines = children.split("\n");
  const value = done ? children : lines.slice(0, visible - start).join("\n");
  return <Code value={value} className={className} ready={done} />;
}

const components = {
  ...chatMarkdownComponents,
  "wave-body": WaveBody,
  "wave-group": WaveGroup,
  "wave-text": WaveText,
  "wave-code": WaveCode,
} as Components;

function completeWords(content: string) {
  const line = content.lastIndexOf("\n") + 1;
  // Não mostrar meia linha da tabela ou do bloco cercado que ainda está aberto.
  if (line < content.length && (
    /^\s*\|/.test(content.slice(line)) ||
    /(?:^|\n) *\|? *:?-{3,}:? *\|[^\n]*\n(?:[^\n]+\n)*[^\n]*$/.test(content) ||
    (content.match(/^ {0,3}(?:`{3,}|~{3,})/gm)?.length ?? 0) % 2 === 1
  )) return content.slice(0, line);
  let end = content.length;
  while (end > 0 && !/\s/u.test(content[end - 1])) end--;
  return content.slice(0, end);
}

interface Props {
  content: string;
  className?: string;
  streamStatus?: MessageStreamStatus;
}

export function WordWaveMarkdown({ content, className, streamStatus }: Props) {
  const streaming = streamStatus === "streaming";
  const [animate, setAnimate] = useState(streaming);
  const active = animate && (streaming || streamStatus === "completed");

  const source = active && streaming ? completeWords(content) : content;
  return (
    <div className={cn("max-w-full text-left text-body-sm md:text-body", className)}
      aria-live="polite" data-streaming={!active && streaming ? "" : undefined}>
      <AnimationEnabled.Provider value={setAnimate}>
        <Streaming.Provider value={streaming}>
          <ReactMarkdown
            skipHtml
            remarkPlugins={chatMarkdownRemarkPlugins}
            rehypePlugins={active ? wavePlugins : chatMarkdownRehypePlugins}
            components={active ? components : streaming ? pendingComponents : chatMarkdownComponents}
          >
            {normalizeChatMarkdown(source)}
          </ReactMarkdown>
        </Streaming.Provider>
      </AnimationEnabled.Provider>
    </div>
  );
}
