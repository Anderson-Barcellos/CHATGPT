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
  private fadeMs = WORD_FADE_MS;
  private next = 0;
  private deadline = 0;
  private request = 0;
  private recent: WordTiming[] = [];
  private frame: WaveFrame = INITIAL_FRAME;

  private active = new Set<RangeListener>();
  private upcoming = new Map<number, Set<RangeListener>>();
  private doneListeners = new Set<() => void>();

  sync(total: number, streaming: boolean): void {
    if (this.done) return;
    const now = performance.now();
    // Uma pausa não gera crédito para revelar várias palavras na retomada.
    if (this.visible === this.total) {
      this.next = Math.max(this.next, now);
    }
    // Rajada longa já no primeiro quadro: reservar mais tempo para separar
    // as palavras dentro dos 6 s, sem alterar a curva de palavras em movimento.
    if (!this.visible && total * NORMAL_MS > FINISH_MS) this.fadeMs = 700;
    this.total = total;
    this.streaming = streaming;
    if (!streaming && !this.deadline) {
      this.deadline = now + FINISH_MS - this.fadeMs - 40;
    }
    // Uma citação corrigida ou mudança na árvore pode reduzir a contagem.
    if (total < this.visible) {
      this.visible = total;
      this.settled = total;
      this.recent = [];
      this.frame = { visible: total, settled: total, done: false, timings: [] };
      for (const listener of this.active) listener.notify();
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
      this.emit(prevVisible, prevDone);
    }
  }

  dispose(): void {
    if (this.request) {
      cancelAnimationFrame(this.request);
      this.request = 0;
    }
    this.active.clear();
    this.upcoming.clear();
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
    if (this.done || this.settled >= end) return () => {};
    if (start < this.visible) {
      this.active.add(entry);
    } else {
      const bucket = this.upcoming.get(start) ?? new Set<RangeListener>();
      bucket.add(entry);
      this.upcoming.set(start, bucket);
    }
    return () => {
      this.active.delete(entry);
      const bucket = this.upcoming.get(start);
      if (bucket?.delete(entry) && !bucket.size) this.upcoming.delete(start);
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
      this.recent.push({ duration: this.fadeMs, frameTime: now, delay: this.next - now });
      this.visible++;
      const left = this.total - this.visible;
      if (!this.streaming && left <= TAIL) {
        this.interval += (LAST_MS - this.interval) / Math.max(1, left);
      } else {
        const budget = this.streaming
          ? FINISH_MS - this.fadeMs
          : this.deadline - this.next;
        // A cauda desacelera linearmente a partir do intervalo efetivo da fila.
        // Reservar sempre 60 ms por palavra antecipava o fim nas rajadas grandes.
        const tailBudget = ((TAIL - 1) * this.interval + (TAIL + 1) * LAST_MS) / 2;
        const target = Math.min(
          NORMAL_MS,
          (budget - tailBudget) / Math.max(1, left - TAIL)
        );
        this.interval += (target - this.interval) * 0.2;
      }
      this.next += Math.max(0, this.interval);
    }

    const cutoff = now - this.fadeMs;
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
      this.emit(prevVisible, prevDone);
    }

    if (pending) {
      this.request = requestAnimationFrame(this.advance);
    }
  };

  private emit(prevVisible: number, prevDone: boolean): void {
    const nextVisible = this.visible;
    const nextSettled = this.settled;
    const nextDone = this.done;

    if (prevDone !== nextDone) {
      for (const listener of this.doneListeners) {
        listener();
      }
    }

    for (let i = prevVisible; i < nextVisible; i++) {
      const starting = this.upcoming.get(i);
      if (!starting) continue;
      for (const listener of starting) this.active.add(listener);
      this.upcoming.delete(i);
    }
    for (const listener of this.active) {
      if (nextDone || nextSettled >= listener.end) this.active.delete(listener);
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
