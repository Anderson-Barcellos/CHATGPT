"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";
import { INITIAL_FRAME, WORD_FADE_MS, type WaveFrame, type WordTiming } from "./useWordWave";

const NORMAL_MS = 38;
const LAST_MS = 80;
const TAIL = 8;
const FINISH_MS = 6000;

export type RangeStatus = "hidden" | "settled" | "active";

export interface RangeSnapshot {
  status: RangeStatus;
  visible: number;
  settled: number;
  done: boolean;
  timings: WordTiming[];
}

const HIDDEN_SNAPSHOT: RangeSnapshot = Object.freeze({
  status: "hidden",
  visible: 0,
  settled: 0,
  done: false,
  timings: [],
});

const SETTLED_SNAPSHOT: RangeSnapshot = Object.freeze({
  status: "settled",
  visible: Number.MAX_SAFE_INTEGER,
  settled: Number.MAX_SAFE_INTEGER,
  done: true,
  timings: [],
});

interface RangeListener {
  start: number;
  end: number;
  notify: () => void;
}

/**
 * Store externa por balão para o relógio da Onda Orgânica.
 *
 * Em vez de propagar cada frame via React Context para toda a árvore Markdown,
 * notifica SOMENTE os nós cujo intervalo `[start, end)` está cruzando a frente
 * ativa da onda. Blocos já revelados recebem sempre o mesmo `SETTLED_SNAPSHOT`
 * congelado e executam ZERO re-renders até o fim da resposta.
 */
export class WaveStore {
  private total = 0;
  private streaming = false;
  private visible = 0;
  private settled = 0;
  private done = false;
  private interval = 45;
  private next = 0;
  private deadline = 0;
  private request = 0;
  private recent: WordTiming[] = [];
  private frame: WaveFrame = INITIAL_FRAME;

  private rangeListeners = new Set<RangeListener>();
  private doneListeners = new Set<() => void>();

  sync(total: number, streaming: boolean): void {
    if (this.done) return;
    const now = performance.now();
    // Uma pausa não gera crédito para revelar várias palavras na retomada.
    if (this.visible === this.total) {
      this.next = Math.max(this.next, now);
    }
    this.total = total;
    this.streaming = streaming;
    if (!streaming && !this.deadline) {
      this.deadline = now + FINISH_MS - WORD_FADE_MS - 40;
    }
    // Uma citação corrigida ou mudança na árvore pode reduzir a contagem.
    if (total < this.visible) {
      this.visible = total;
      this.settled = total;
      this.recent = [];
    }

    if (!this.request) {
      this.request = requestAnimationFrame(this.advance);
    }
  }

  finishImmediately(): void {
    if (this.request) {
      cancelAnimationFrame(this.request);
      this.request = 0;
    }
    const prevVisible = this.visible;
    const prevSettled = this.settled;
    const prevDone = this.done;
    this.visible = this.total;
    this.settled = this.total;
    this.recent = [];
    this.done = true;
    this.frame = {
      visible: this.visible,
      settled: this.settled,
      done: true,
      timings: [],
    };
    if (!prevDone || prevVisible !== this.visible || prevSettled !== this.settled) {
      this.emit(prevVisible, prevSettled, prevDone);
    }
  }

  dispose(): void {
    if (this.request) {
      cancelAnimationFrame(this.request);
      this.request = 0;
    }
    this.rangeListeners.clear();
    this.doneListeners.clear();
  }

  isDone(): boolean {
    return this.done;
  }

  subscribeDone = (listener: () => void): (() => void) => {
    this.doneListeners.add(listener);
    return () => {
      this.doneListeners.delete(listener);
    };
  };

  subscribeRange(start: number, end: number, notify: () => void): () => void {
    const entry: RangeListener = { start, end, notify };
    this.rangeListeners.add(entry);
    return () => {
      this.rangeListeners.delete(entry);
    };
  }

  getRangeSnapshot(start: number, end: number): RangeSnapshot {
    if (this.done || this.settled >= end) {
      return SETTLED_SNAPSHOT;
    }
    if (this.visible <= start) {
      return HIDDEN_SNAPSHOT;
    }
    return {
      status: "active",
      visible: this.frame.visible,
      settled: this.frame.settled,
      done: this.frame.done,
      timings: this.frame.timings,
    };
  }

  private advance = (now: number): void => {
    this.request = 0;
    const prevVisible = this.visible;
    const prevSettled = this.settled;
    const prevDone = this.done;

    while (this.visible < this.total && this.next <= now) {
      this.recent.push({ frameTime: now, delay: this.next - now });
      this.visible++;
      const left = this.total - this.visible;
      if (!this.streaming && left <= TAIL) {
        this.interval += (LAST_MS - this.interval) / Math.max(1, left);
      } else {
        const budget = this.streaming
          ? FINISH_MS - WORD_FADE_MS
          : this.deadline - this.next;
        const target = Math.min(
          NORMAL_MS,
          (budget - TAIL * 60) / Math.max(1, left - TAIL)
        );
        this.interval += (target - this.interval) * 0.2;
      }
      this.next += Math.max(0, this.interval);
    }

    const cutoff = now - WORD_FADE_MS;
    if (
      this.recent.length &&
      this.recent[0].frameTime + this.recent[0].delay <= cutoff
    ) {
      this.recent = this.recent.filter(
        (word) => word.frameTime + word.delay > cutoff
      );
      this.settled = this.visible - this.recent.length;
    }

    const pending = this.visible < this.total || this.recent.length > 0;
    const done = !this.streaming && !pending;
    this.done = done;

    const changed =
      prevVisible !== this.visible ||
      prevSettled !== this.settled ||
      prevDone !== done;

    if (changed) {
      this.frame = {
        visible: this.visible,
        settled: this.settled,
        done,
        timings: this.recent.slice(),
      };
      this.emit(prevVisible, prevSettled, prevDone);
    }

    if (pending) {
      this.request = requestAnimationFrame(this.advance);
    }
  };

  private emit(prevVisible: number, prevSettled: number, prevDone: boolean): void {
    const nextVisible = this.visible;
    const nextSettled = this.settled;
    const nextDone = this.done;

    if (prevDone !== nextDone) {
      for (const listener of this.doneListeners) {
        listener();
      }
    }

    for (const listener of this.rangeListeners) {
      const { start, end } = listener;
      const wasHidden = !prevDone && prevVisible <= start;
      const isHidden = !nextDone && nextVisible <= start;
      if (wasHidden && isHidden) continue;

      const wasSettled = prevDone || prevSettled >= end;
      const isSettled = nextDone || nextSettled >= end;
      if (wasSettled && isSettled) continue;

      listener.notify();
    }
  }
}

export function useWaveRange(
  store: WaveStore,
  start: number,
  end: number
): RangeSnapshot {
  const snapshotCache = useRef<RangeSnapshot | null>(null);

  const subscribe = useCallback(
    (notify: () => void) => store.subscribeRange(start, end, notify),
    [store, start, end]
  );

  const getSnapshot = useCallback(() => {
    const next = store.getRangeSnapshot(start, end);
    const prev = snapshotCache.current;
    if (
      prev &&
      prev.status === next.status &&
      prev.visible === next.visible &&
      prev.settled === next.settled &&
      prev.done === next.done &&
      prev.timings === next.timings
    ) {
      return prev;
    }
    snapshotCache.current = next;
    return next;
  }, [store, start, end]);

  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => SETTLED_SNAPSHOT
  );
}

export function useWaveDone(store: WaveStore): boolean {
  return useSyncExternalStore(
    store.subscribeDone,
    () => store.isDone(),
    () => true
  );
}
