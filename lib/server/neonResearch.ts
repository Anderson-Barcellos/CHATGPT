import { createGeminiClient } from "@/lib/server/geminiChat";
import type { UrlCitation } from "@/types";

export const NEON = "gemini-4-neon";
export const SOL_RESERVE = "gpt-6.1-sol";

interface Request {
  instructions: string;
  input: string;
  maxTokens: number;
  effort?: "low" | "medium" | "high";
  schema?: Record<string, unknown>;
}

// Só consultar o redirecionador do Google. Nunca fazer fetch do destino de uma citação.
async function stableSource(url: URL): Promise<string> {
  if (url.origin !== "https://vertexaisearch.cloud.google.com" ||
      !url.pathname.startsWith("/grounding-api-redirect/")) return url.href;
  try {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(4000) });
    await response.body?.cancel();
    const target = new URL(response.headers.get("location") ?? "");
    if (/^https?:$/.test(target.protocol) && !target.username && !target.password) return target.href;
  } catch { /* O link atribuído pelo Google continua disponível. */ }
  return url.href;
}

export async function requestNeon({ instructions, input, maxTokens, effort = "medium", schema }: Request) {
  const client = createGeminiClient();
  if (!client) throw new Error("Gemini indisponível.");
  const response = await client.interactions.create({
    model: NEON, store: false, input, system_instruction: instructions,
    generation_config: { thinking_level: effort, max_output_tokens: maxTokens },
    ...(schema
      ? { response_format: { type: "text" as const, mime_type: "application/json", schema } }
      : { tools: [{ type: "google_search" as const }] }),
  }, { maxRetries: 0, timeout: 240_000, fetchOptions: { signal: AbortSignal.timeout(240_000) } });
  if (response.status !== "completed") throw new Error("Resposta incompleta do Neon.");

  const references = new Map<string, { title: string; excerpts: Set<string> }>();
  const parts: string[] = [];
  let searched = false;
  for (const step of response.steps) {
    if (step.type === "google_search_result") searched = true;
    if (step.type !== "model_output") continue;
    for (const block of step.content ?? []) {
      if (block.type !== "text" || !block.text) continue;
      parts.push(block.text);
      if (schema) continue;
      const bytes = Buffer.from(block.text);
      for (const note of block.annotations ?? []) {
        if (note.type !== "url_citation" || !note.url || !URL.canParse(note.url)) continue;
        const url = new URL(note.url);
        if (!/^https?:$/.test(url.protocol) || url.username || url.password) continue;
        const ref = references.get(url.href) ?? { title: note.title || url.hostname, excerpts: new Set<string>() };
        const excerpt = bytes.subarray(note.start_index ?? 0, note.end_index).toString().slice(0, 650);
        if (excerpt && ref.excerpts.size < 4) ref.excerpts.add(excerpt);
        references.set(url.href, ref);
      }
    }
  }
  const text = parts.join("\n").trim();
  if (!text) throw new Error("Resposta vazia do Neon.");
  const sources = await Promise.all([...references].slice(0, 40).map(async ([url, ref]) => ({
    url: await stableSource(new URL(url)), title: ref.title, excerpts: [...ref.excerpts],
  })));
  const citations: UrlCitation[] = sources.map(({ title, url }) => ({ title, url }));
  return { text, citations, sources, searched };
}
