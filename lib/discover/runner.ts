import { claimDiscoverJob, finishDiscoverJob, readDiscoverState, type DiscoverClaim } from "./store";
import { curateDiscoverArticles } from "./curator";
import { NEON, SOL_RESERVE } from "@/lib/server/neonResearch";

export async function runDiscover(kind: "daily" | "manual"): Promise<DiscoverClaim> {
  const claim = await claimDiscoverJob(kind);
  if (claim !== "started") return claim;
  const work = async () => {
    const metadata: { modelUsed: typeof NEON | typeof SOL_RESERVE; fallbackFrom?: typeof NEON } = { modelUsed: NEON };
    let generated = false;
    try {
      const state = await readDiscoverState();
      const articles = await curateDiscoverArticles(state.topics, state.articles, new Date(), () => {
        metadata.modelUsed = SOL_RESERVE;
        metadata.fallbackFrom = NEON;
      });
      generated = true;
      await finishDiscoverJob({ articles, ...metadata });
    } catch {
      await finishDiscoverJob(metadata.fallbackFrom && !generated
        ? { error: "Não foi possível concluir com Gemini 4 Neon nem com GPT-6.1 Sol", ...metadata }
        : { error: "Falha ao atualizar notícias" });
    }
  };
  if (kind === "manual") void work().catch(() => console.error("[discover] Falha ao persistir o estado da curadoria."));
  else await work();
  return "started";
}
