import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOpenAIClient } from "@/lib/server/chatRequest";
import { curateDiscoverArticles, rewriteDiscoverArticles } from "./curator";

vi.mock("@/lib/server/chatRequest", () => ({ createOpenAIClient: vi.fn() }));
const interact = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/geminiChat", () => ({ createGeminiClient: () => ({ interactions: { create: interact } }) }));

const PARAGRAPH = "A organização apresentou uma mudança relevante para equipes que trabalham com inteligência artificial, explicou o contexto técnico da decisão e descreveu onde a novidade pode ser útil. O anúncio também delimita o que ainda depende de testes independentes, adoção gradual e comparação com alternativas disponíveis. Para quem avalia a tecnologia, esse contexto ajuda a separar uma capacidade demonstrada de uma promessa que ainda precisa amadurecer em condições reais de uso, custo, segurança e manutenção ao longo do tempo.";
const LONG_CONTENT = Array.from({ length: 6 }, (_, index) => `${PARAGRAPH} ${PARAGRAPH} Este é o trecho narrativo ${index + 1}, ligado ao anterior por uma progressão clara.`).join("\n\n");
const ARTICLE = {
  title: "Modelo de teste publicado",
  summary: "Esta manchete sintética descreve uma publicação de teste com contexto e fontes.",
  content: LONG_CONTENT,
  topic: "Modelos de linguagem",
  publishedAt: "2026-10-03T10:00:00.000Z",
  sources: [{ title: "Fonte de teste", url: "https://example.org/ia/modelo" }],
};

beforeEach(() => vi.resetAllMocks());

describe("integração da curadoria", () => {
  const now = new Date("2026-10-04T12:00:00Z");
  const search = { status: "completed", steps: [
    { type: "google_search_result", result: [{}] },
    { type: "model_output", content: [{ type: "text", text: "Fatos conferidos", annotations: [
      { type: "url_citation", ...ARTICLE.sources[0], start_index: 0, end_index: 8 },
    ] }] },
  ] };
  function compose(articles: unknown[]) {
    return { status: "completed", steps: [{ type: "model_output", content: [
      { type: "text", text: JSON.stringify({ articles }) },
    ] }] };
  }

  it("separa pesquisa e redação e só associa URLs consultadas, mesmo sem capa", async () => {
    interact.mockResolvedValueOnce(search).mockResolvedValueOnce(compose([{
      ...ARTICLE, content: LONG_CONTENT + " [inventado](https://fake.org)", sourceIds: [1],
      sources: [{ title: "fake", url: "https://fake.org" }],
    }]));
    const create = vi.fn().mockRejectedValue(new Error("capa"));
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);
    const articles = await curateDiscoverArticles(["robótica"], [], now);
    expect(articles[0].sources).toEqual(ARTICLE.sources);
    expect(articles[0].content).not.toContain("fake.org");
    expect(interact).toHaveBeenCalledTimes(2);
    expect(interact.mock.calls[0][0]).toMatchObject({ model: "gemini-4-neon", store: false,
      input: expect.stringContaining("robótica"), tools: [{ type: "google_search" }] });
    expect(interact.mock.calls[1][0].input).toContain("Fatos conferidos");
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].model).toBe("gpt-6-luna");
  });

  it("não chama o Sol sem novidades", async () => {
    interact.mockResolvedValueOnce(search).mockResolvedValueOnce(compose([]));
    const create = vi.fn();
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);
    expect(await curateDiscoverArticles([], [], now)).toEqual([]);
    expect(create).not.toHaveBeenCalled();
  });

  it("não confunde a perda de pautas selecionadas na redação com uma busca sem novidades", async () => {
    const dossier = structuredClone(search);
    dossier.steps[1].content![0].text = "### 1. Modelo de teste publicado\nFatos conferidos";
    interact.mockResolvedValueOnce(dossier).mockResolvedValueOnce(compose([]));
    const create = vi.fn()
      .mockResolvedValueOnce({ status: "completed", output_text: JSON.stringify({ articles: [ARTICLE] }),
        output: [{ type: "web_search_call", action: { sources: ARTICLE.sources } }] })
      .mockResolvedValueOnce({ status: "completed", output: [] });
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);
    const articles = await curateDiscoverArticles([], [], now);
    expect(articles.map((item) => item.title)).toEqual([ARTICLE.title]);
    expect(interact.mock.calls[1][0].response_format.schema.properties.articles.minItems).toBe(1);
    expect(create.mock.calls[0][0].model).toBe("gpt-6.1-sol");
  });

  it("não aceita IDs de fontes inexistentes e limita a reserva a uma tentativa", async () => {
    interact.mockResolvedValueOnce(search).mockResolvedValueOnce(compose([{ ...ARTICLE, sourceIds: [9] }]));
    const create = vi.fn().mockRejectedValue(new Error("indisponível"));
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);
    await expect(curateDiscoverArticles([], [], now)).rejects.toThrow();
    expect(interact).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].model).toBe("gpt-6.1-sol");
  });
  it("aceita URL consultada pela busca, gera capa e insere citação inline", async () => {
    const create = vi.fn()
      .mockResolvedValueOnce({ status: "completed", output_text: JSON.stringify({ articles: [ARTICLE] }), output: [
        { type: "web_search_call", action: { sources: [{ url: ARTICLE.sources[0].url }] } },
      ] })
      .mockResolvedValueOnce({ status: "completed", output: [{ type: "image_generation_call", result: "imagem-base64" }] });
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);
    const articles = await curateDiscoverArticles([], [], new Date("2026-10-04T12:00:00.000Z"));
    expect(articles).toHaveLength(1);
    expect(articles[0].image).toBe("imagem-base64");
    expect(articles[0].content).toContain("[Fonte: Fonte de teste](https://example.org/ia/modelo)");
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[0][0]).toMatchObject({
      model: "gpt-6.1-sol",
      reasoning: { effort: "medium" },
      text: { verbosity: "high" },
      tools: [expect.objectContaining({ type: "web_search_preview" })],
    });
    expect(create.mock.calls[0][0].instructions).toContain("6 a 9 parágrafos");
    expect(create.mock.calls[1][0].instructions).toContain("fotografia editorial");
    expect(create.mock.calls[1][0].instructions).toContain("luz plausível");
    expect(create.mock.calls[1][0]).toMatchObject({
      tool_choice: { type: "image_generation" },
      tools: [expect.objectContaining({
        type: "image_generation", model: "gpt-image-2.6-flare", quality: "low", output_format: "png",
      })],
    });
  });

  it("reescreve sem gerar capa e preserva a identidade da matéria", async () => {
    const current = {
      ...ARTICLE,
      id: "article-1",
      createdAt: "2026-10-04T12:00:00.000Z",
      image: "image-1",
    };
    const create = vi.fn().mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({ articles: [{ ...ARTICLE, content: `${LONG_CONTENT}\n\n${PARAGRAPH}` }] }),
      output: [{ type: "web_search_call", action: { sources: [{ url: ARTICLE.sources[0].url }] } }],
    });
    vi.mocked(createOpenAIClient).mockReturnValue({ responses: { create } } as never);

    const rewritten = await rewriteDiscoverArticles([current], new Date("2026-10-04T12:00:00.000Z"));

    expect(rewritten).toHaveLength(1);
    expect(rewritten[0]).toMatchObject({
      id: current.id,
      title: current.title,
      summary: current.summary,
      image: current.image,
      createdAt: current.createdAt,
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({
      model: "gpt-6.1-sol",
      reasoning: { effort: "medium" },
      text: { verbosity: "high" },
    });
  });
});
