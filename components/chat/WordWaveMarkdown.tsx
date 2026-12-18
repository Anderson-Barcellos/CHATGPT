"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  memo,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import type { Element, Root } from "hast";
import { rehypeWordWave } from "@/lib/chat/rehypeWordWave";
import { WORD_FADE_MS, type WordTiming } from "@/lib/chat/useWordWave";
import { WaveStore, useWaveDone, useWaveRange } from "@/lib/chat/waveStore";
import {
  holdIncompleteTail,
  remendInlineMarkdown,
  splitMarkdownBlocks,
} from "@/lib/chat/markdownBlockSplitter";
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

interface BlockWaveContextValue {
  store: WaveStore;
  offset: number;
  blockClosed: boolean;
  onBlockTotal?: (total: number) => void;
}

const BlockWaveContext = createContext<BlockWaveContextValue | null>(null);
const wavePlugins = [...chatMarkdownRehypePlugins, rehypeWordWave];
const pendingComponents = createChatMarkdownComponents({ renderMermaid: false });

// Cache LRU leve para contagem de unidades de blocos fechados (O(1) amortizado).
const MAX_BLOCK_UNIT_CACHE = 256;
const blockUnitCache = new Map<string, number>();

const unitMeasureProcessor = (() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- plugins unified heterogêneos
  let proc: any = unified().use(remarkParse);
  for (const plugin of chatMarkdownRemarkPlugins) {
    proc = Array.isArray(plugin)
      ? proc.use(plugin[0], ...plugin.slice(1))
      : proc.use(plugin);
  }
  proc = proc.use(remarkRehype);
  for (const plugin of chatMarkdownRehypePlugins) {
    proc = Array.isArray(plugin)
      ? proc.use(plugin[0], ...plugin.slice(1))
      : proc.use(plugin);
  }
  proc = proc.use(rehypeWordWave);
  return proc;
})();

function measureBlockUnits(normalizedBlock: string): number {
  if (!normalizedBlock) return 0;
  const cached = blockUnitCache.get(normalizedBlock);
  if (cached !== undefined) return cached;

  let total = 0;
  try {
    const mdast = unitMeasureProcessor.parse(normalizedBlock);
    const hast = unitMeasureProcessor.runSync(mdast) as Root;
    const body = hast.children[0] as Element | undefined;
    const rawTotal = body?.properties?.total;
    total = typeof rawTotal === "number" ? rawTotal : 0;
  } catch {
    total = normalizedBlock.match(/\S+/gu)?.length ?? 0;
  }

  if (blockUnitCache.size >= MAX_BLOCK_UNIT_CACHE) {
    const oldest = blockUnitCache.keys().next().value;
    if (oldest !== undefined) blockUnitCache.delete(oldest);
  }
  blockUnitCache.set(normalizedBlock, total);
  return total;
}

function WaveBody({ children }: { total: number; children: ReactNode }) {
  return <>{children}</>;
}

const WaveGroup = memo(function WaveGroup({
  start,
  end,
  structural,
  children,
}: {
  start: number;
  end?: number;
  structural?: boolean;
  children: ReactNode;
}) {
  const ctx = useContext(BlockWaveContext);
  const absStart = (ctx?.offset ?? 0) + start;
  const absEnd = (ctx?.offset ?? 0) + (end ?? start + 1);
  const snapshot = useWaveRange(ctx!.store, absStart, absEnd);

  if (snapshot.status === "hidden") return null;
  if (structural && snapshot.status === "active" && isValidElement(children)) {
    const child = children as ReactElement<{ className?: string }>;
    return cloneElement(child, {
      className: cn(child.props.className, styles.groupReveal),
    });
  }
  return <>{children}</>;
});

const WaveWord = memo(function WaveWord({
  timing,
  children,
}: {
  timing: WordTiming;
  children: string;
}) {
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
      style={{
        animationDuration: `${WORD_FADE_MS}ms`,
        animationDelay: `${timing.delay}ms`,
      }}
    >
      {children}
    </span>
  );
});

function WaveText({
  start,
  end,
  children,
  node,
}: ExtraProps & { start: number; end?: number; children: string }) {
  const ctx = useContext(BlockWaveContext)!;
  const { words } = node!.data as { words: [number, number][] };
  const absStart = ctx.offset + start;
  const absEnd = ctx.offset + (end ?? start + words.length);
  const snapshot = useWaveRange(ctx.store, absStart, absEnd);

  if (snapshot.status === "settled") return children;
  if (snapshot.status === "hidden") return null;

  const { visible, settled, timings } = snapshot;
  const parts: ReactNode[] = [];
  let offset = 0;
  const count = Math.min(words.length, visible - absStart);
  if (visible === settled) return children.slice(0, words[count - 1][1]);

  for (let i = Math.max(0, settled - absStart); i < count; i++) {
    const [from, to] = words[i];
    parts.push(children.slice(offset, from));
    const timing = timings[absStart + i - settled];
    if (timing) {
      parts.push(
        <WaveWord key={absStart + i} timing={timing}>
          {children.slice(from, to)}
        </WaveWord>
      );
    } else {
      parts.push(children.slice(from, to));
    }
    offset = to;
  }
  if (count === words.length) parts.push(children.slice(offset));
  return parts;
}

const PendingCode = pendingComponents.code!;
const ReadyCode = chatMarkdownComponents.code!;

const Code = memo(function Code({
  value,
  className,
  ready,
}: {
  value: string;
  className?: string;
  ready: boolean;
}) {
  const isMermaid = className?.toLowerCase().includes("language-mermaid");
  const hasLanguage = Boolean(className && /language-/i.test(className));
  if (!ready && hasLanguage && !isMermaid) {
    const language = className!.replace(/^language-/i, "") || "code";
    const lines = value.split("\n");
    return (
      <div className={styles.codeStream}>
        <div className={styles.codeStreamHeader}>
          <span>{language}</span>
        </div>
        <pre className={styles.codeStreamPre}>
          <code>
            {lines.map((line, index) => (
              <span key={index} className={styles.codeStreamLine}>
                {line}
                {index < lines.length - 1 ? "\n" : ""}
              </span>
            ))}
          </code>
        </pre>
      </div>
    );
  }
  const Renderer = ready && isMermaid ? ReadyCode : PendingCode;
  return <Renderer className={className}>{value}</Renderer>;
});

function WaveCode({
  start,
  end,
  children = "",
  className,
}: {
  start: number;
  end?: number;
  children?: string;
  className?: string;
}) {
  const ctx = useContext(BlockWaveContext)!;
  const lines = useMemo(
    () => children.replace(/\n$/, "").split("\n"),
    [children]
  );
  const absStart = ctx.offset + start;
  const absEnd = ctx.offset + (end ?? start + Math.max(1, lines.length));
  const snapshot = useWaveRange(ctx.store, absStart, absEnd);

  if (snapshot.status === "hidden") return null;

  const done = snapshot.status === "settled";
  const value = done
    ? children.replace(/\n$/, "")
    : lines.slice(0, Math.max(1, snapshot.visible - absStart)).join("\n");

  return (
    <Code
      value={value}
      className={className}
      ready={done || ctx.blockClosed}
    />
  );
}

const waveComponents = {
  ...chatMarkdownComponents,
  "wave-body": WaveBody,
  "wave-group": WaveGroup,
  "wave-text": WaveText,
  "wave-code": WaveCode,
} as Components;

const StableWaveBlock = memo(function StableWaveBlock({
  content,
  offset,
  store,
}: {
  content: string;
  offset: number;
  store: WaveStore;
}) {
  const ctxValue = useMemo<BlockWaveContextValue>(
    () => ({ store, offset, blockClosed: true }),
    [store, offset]
  );

  return (
    <BlockWaveContext.Provider value={ctxValue}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={chatMarkdownRemarkPlugins}
        rehypePlugins={wavePlugins}
        components={waveComponents}
      >
        {content}
      </ReactMarkdown>
    </BlockWaveContext.Provider>
  );
});

const ActiveWaveBlock = memo(function ActiveWaveBlock({
  content,
  offset,
  store,
  blockClosed,
}: {
  content: string;
  offset: number;
  store: WaveStore;
  blockClosed: boolean;
}) {
  const ctxValue = useMemo<BlockWaveContextValue>(
    () => ({ store, offset, blockClosed }),
    [store, offset, blockClosed]
  );

  return (
    <BlockWaveContext.Provider value={ctxValue}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={chatMarkdownRemarkPlugins}
        rehypePlugins={wavePlugins}
        components={waveComponents}
      >
        {content}
      </ReactMarkdown>
    </BlockWaveContext.Provider>
  );
});

interface Props {
  content: string;
  className?: string;
  streamStatus?: MessageStreamStatus;
  skipCitationClean?: boolean;
  onVisualStreamingChange?: (isVisuallyStreaming: boolean) => void;
}

export const WordWaveMarkdown = memo(function WordWaveMarkdown({
  content,
  className,
  streamStatus,
  skipCitationClean = false,
  onVisualStreamingChange,
}: Props) {
  const streaming = streamStatus === "streaming";
  const [animate, setAnimate] = useState(streaming);
  const active = animate && (streaming || streamStatus === "completed");
  const [store] = useState(() => new WaveStore());

  useEffect(() => {
    return () => {
      store.dispose();
    };
  }, [store]);

  const waveDone = useWaveDone(store);

  // Ouvintes de prefers-reduced-motion e visibilitychange ativos somente enquanto anima.
  useEffect(() => {
    if (!active || waveDone) return;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const finish = () => {
      if (motion?.matches || document.hidden) {
        store.finishImmediately();
        setAnimate(false);
      }
    };
    finish();
    motion?.addEventListener("change", finish);
    document.addEventListener("visibilitychange", finish);
    return () => {
      motion?.removeEventListener("change", finish);
      document.removeEventListener("visibilitychange", finish);
    };
  }, [active, waveDone, store]);

  const source = useMemo(() => {
    if (!active) return content;
    return streaming ? holdIncompleteTail(content) : content;
  }, [active, streaming, content]);

  const normalizedSource = useMemo(
    () => normalizeChatMarkdown(source, { skipCitationClean }),
    [source, skipCitationClean]
  );

  const { stableBlocks, activeBlock } = useMemo(() => {
    if (!active) {
      return { stableBlocks: [] as string[], activeBlock: normalizedSource };
    }
    const split = splitMarkdownBlocks(normalizedSource);
    return {
      stableBlocks: split.stableBlocks,
      activeBlock: streaming
        ? remendInlineMarkdown(split.activeBlock)
        : split.activeBlock,
    };
  }, [active, normalizedSource, streaming]);

  const stableOffsets = useMemo(() => {
    const offsets: number[] = [];
    let running = 0;
    for (const block of stableBlocks) {
      offsets.push(running);
      running += measureBlockUnits(block);
    }
    return { offsets, totalStable: running };
  }, [stableBlocks]);

  const activeBlockUnits = useMemo(
    () => (active && activeBlock ? measureBlockUnits(activeBlock) : 0),
    [active, activeBlock]
  );

  const totalUnits = stableOffsets.totalStable + activeBlockUnits;

  useEffect(() => {
    if (!active) return;
    store.sync(totalUnits, streaming);
  }, [active, store, totalUnits, streaming]);

  const isVisuallyStreaming = active ? !waveDone : streaming;

  useEffect(() => {
    onVisualStreamingChange?.(isVisuallyStreaming);
  }, [isVisuallyStreaming, onVisualStreamingChange]);

  if (!active) {
    return (
      <div
        className={cn("max-w-full text-left text-body-sm md:text-body", className)}
        aria-live="polite"
        data-streaming={streaming ? "" : undefined}
      >
        <ReactMarkdown
          skipHtml
          remarkPlugins={chatMarkdownRemarkPlugins}
          rehypePlugins={chatMarkdownRehypePlugins}
          components={streaming ? pendingComponents : chatMarkdownComponents}
        >
          {normalizedSource}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div
      className={cn("max-w-full text-left text-body-sm md:text-body", className)}
      aria-live="polite"
    >
      <div data-streaming={waveDone ? undefined : ""}>
        {stableBlocks.map((block, index) => (
          <StableWaveBlock
            key={index}
            content={block}
            offset={stableOffsets.offsets[index]}
            store={store}
          />
        ))}
        {activeBlock ? (
          <ActiveWaveBlock
            content={activeBlock}
            offset={stableOffsets.totalStable}
            store={store}
            blockClosed={!streaming}
          />
        ) : null}
      </div>
    </div>
  );
});
