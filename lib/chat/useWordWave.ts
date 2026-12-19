"use client";

import { useEffect, useRef, useState } from "react";

// No vídeo, mediana de 567 ms entre 10 e 90% de contraste (~68% de ease-out).
export const WORD_FADE_MS = 830;
const NORMAL_MS = 38;
const LAST_MS = 80;
const TAIL = 8;
const FINISH_MS = 6000;

export interface WordTiming {
  duration?: number;
  frameTime: number;
  delay: number;
}

export interface WaveFrame {
  visible: number;
  settled: number;
  done: boolean;
  timings: WordTiming[];
}

export const INITIAL_FRAME: WaveFrame = { visible: 0, settled: 0, done: false, timings: [] };

// O relógio pertence ao balão. Novos pacotes mudam o destino sem reiniciar
// o intervalo em curso. A apresentação nunca altera a mensagem recebida.
export function useWordWave(total: number, streaming: boolean): WaveFrame {
  const [frame, setFrame] = useState(INITIAL_FRAME);
  const clock = useRef({
    total, streaming, visible: 0, settled: 0, interval: 45, next: 0, deadline: 0,
    request: 0, recent: [] as WordTiming[],
  });

  useEffect(() => {
    if (frame.done) return;
    const c = clock.current;
    const now = performance.now();
    // Uma pausa não gera crédito para revelar várias palavras na retomada.
    if (c.visible === c.total) c.next = Math.max(c.next, now);
    c.total = total;
    c.streaming = streaming;
    if (!streaming && !c.deadline) {
      c.deadline = now + FINISH_MS - WORD_FADE_MS - 40;
    }
    // Uma citação corrigida ou uma mudança na árvore pode reduzir a contagem.
    if (total < c.visible) {
      c.visible = c.settled = total;
      c.recent = [];
    }

    function advance(now: number) {
      c.request = 0;
      while (c.visible < c.total && c.next <= now) {
        // Com poucos quadros por segundo várias palavras chegam ao mesmo
        // quadro. Cada uma começa na fração do fade que já teria percorrido.
        c.recent.push({ frameTime: now, delay: c.next - now });
        c.visible++;
        const left = c.total - c.visible;
        if (!c.streaming && left <= TAIL) {
          // Chega a 80 ms na última palavra, mesmo após uma fila acelerada.
          c.interval += (LAST_MS - c.interval) / Math.max(1, left);
        } else {
          const budget = c.streaming ? FINISH_MS - WORD_FADE_MS : c.deadline - c.next;
          const target = Math.min(NORMAL_MS, (budget - TAIL * 60) / Math.max(1, left - TAIL));
          c.interval += (target - c.interval) * 0.2;
        }
        c.next += Math.max(0, c.interval);
      }
      const cutoff = now - WORD_FADE_MS;
      if (c.recent.length && c.recent[0].frameTime + c.recent[0].delay <= cutoff) {
        c.recent = c.recent.filter(word => word.frameTime + word.delay > cutoff);
        c.settled = c.visible - c.recent.length;
      }
      const pending = c.visible < c.total || c.recent.length > 0;
      const done = !c.streaming && !pending;
      const { visible, settled, recent } = c;
      const timings = recent.slice();
      setFrame(previous =>
        previous.visible === visible && previous.settled === settled && previous.done === done
          ? previous : { visible, settled, done, timings }
      );
      if (pending) c.request = requestAnimationFrame(advance);
    }

    if (!c.request) {
      c.request = requestAnimationFrame(advance);
    }
  }, [total, streaming, frame.done]);

  useEffect(() => {
    const c = clock.current;
    return () => {
      cancelAnimationFrame(c.request);
      c.request = 0;
    };
  }, []);

  return frame;
}
