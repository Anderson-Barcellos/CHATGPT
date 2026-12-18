import "server-only";

import { createOpenAIClient } from "@/lib/server/chatRequest";

const EMBEDDING_MODEL = "text-embedding-3-small";
const MAX_CACHE_ENTRIES = 64;
const CACHE_TTL_MS = 2 * 60_000;

interface CacheEntry {
  vector: number[];
  expiresAt: number;
}

interface EmbeddingCacheState {
  entries: Map<string, CacheEntry>;
  inflight: Map<string, Promise<number[]>>;
}

const globalHost = globalThis as typeof globalThis & {
  __gauchoQueryEmbeddingCache?: EmbeddingCacheState;
};

function getCacheState(): EmbeddingCacheState {
  return (globalHost.__gauchoQueryEmbeddingCache ??= {
    entries: new Map(),
    inflight: new Map(),
  });
}

function normalizeQueryKey(query: string): string {
  return query.trim().slice(0, 6000);
}

/**
 * Cache LRU curto + deduplicação de embeddings de consulta em voo.
 * Quando `/api/memory/search` e `/api/memory/personal` rodam em paralelo
 * (ou quando o usuário clica em "Refazer"), compartilha a mesma chamada
 * à OpenAI Embeddings em vez de pagar a latência duas vezes.
 */
export async function getCachedQueryEmbedding(
  query: string,
  options: { timeoutMs?: number } = {}
): Promise<number[] | null> {
  const key = normalizeQueryKey(query);
  if (!key) return null;

  const state = getCacheState();
  const now = Date.now();
  const cached = state.entries.get(key);
  if (cached && cached.expiresAt > now) {
    // Atualiza ordem LRU
    state.entries.delete(key);
    state.entries.set(key, cached);
    return cached.vector;
  }
  if (cached) {
    state.entries.delete(key);
  }

  const running = state.inflight.get(key);
  if (running) {
    return running;
  }

  const client = createOpenAIClient();
  if (!client) return null;

  const task = client.embeddings
    .create(
      { model: EMBEDDING_MODEL, input: key },
      { timeout: options.timeoutMs ?? 8000, maxRetries: 0 }
    )
    .then((response) => {
      const vector = response.data[0]?.embedding;
      if (!vector) {
        throw new Error("query_embedding_empty");
      }
      if (state.entries.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = state.entries.keys().next().value;
        if (oldestKey !== undefined) {
          state.entries.delete(oldestKey);
        }
      }
      state.entries.set(key, {
        vector,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return vector;
    })
    .finally(() => {
      state.inflight.delete(key);
    });

  state.inflight.set(key, task);
  return task;
}

export function clearQueryEmbeddingCache(): void {
  const state = getCacheState();
  state.entries.clear();
  state.inflight.clear();
}
