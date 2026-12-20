import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PulseRun, PulseTask } from "@/lib/pulse/types";

const files = vi.hoisted(() => new Map<string, unknown>());
const openai = vi.hoisted(() => ({
  responses: { create: vi.fn() },
}));
const openaiKey = vi.hoisted(() => ({ missing: false }));
const interact = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/geminiChat", () => ({ createGeminiClient: () => ({ interactions: { create: interact } }) }));

vi.mock("@/lib/server/jsonFileStore", () => {
  const chains = new Map<string, Promise<unknown>>();
  return {
    readDataFile: async <T,>(name: string, fallback: T) =>
      (files.has(name) ? structuredClone(files.get(name)) : fallback) as T,
    writeDataFile: async (name: string, value: unknown) => {
      files.set(name, structuredClone(value));
    },
    withDataFileLock: async <T,>(name: string, fn: () => Promise<T>) => {
      const previous = chains.get(name) ?? Promise.resolve();
      const next = previous.then(fn, fn);
      chains.set(name, next.catch(() => undefined));
      return next;
    },
  };
});
vi.mock("@/lib/server/chatRequest", () => ({
  createOpenAIClient: () => (openaiKey.missing ? null : openai),
}));
vi.mock("@/lib/pulse/context", () => ({
  buildPulseSystemPrompt: async () => "instructions",
}));

import { runDuePulseTasks, startPulseTaskNow } from "@/lib/pulse/runner";

const now = new Date("2026-09-05T03:00:00.000Z");
const task: PulseTask = {
  id: "task-1",
  title: "Radar",
  emoji: "📡",
  prompt: "Pesquise.",
  executionPrompt: "Pesquise novidades.",
  model: "gpt-6.1-sol",
  status: "active",
  schedule: { recurrenceType: "daily", time: "09:00" } as unknown as PulseTask["schedule"],
  nextRunAt: new Date(now.getTime() - 60_000).toISOString(),
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
};

function runs(): PulseRun[] {
  return (files.get("pulse-runs.json") as PulseRun[]) ?? [];
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  interact.mockReset();
  files.clear();
  files.set("pulse-tasks.json", [task]);
  openai.responses.create.mockReset();
  openaiKey.missing = false;
});

describe("Pulse manual start", () => {
  it("mantém texto e fontes Neon se faltar a capa", async () => {
    files.set("pulse-tasks.json", [{ ...task, model: "gemini-4-neon" }]);
    const source = { title: "Fonte", url: "https://example.org/a" };
    interact.mockResolvedValue({ status: "completed", steps: [
      { type: "google_search_result" },
      { type: "model_output", content: [{ type: "text", text: "Radar do dia",
        annotations: [{ type: "url_citation", ...source }] }] },
    ] });
    openai.responses.create.mockRejectedValue(new Error("sem capa"));
    const { runs: [result] } = await runDuePulseTasks(now);
    expect(result).toMatchObject({ modelUsed: "gemini-4-neon", content: "Radar do dia", status: "completed",
      citations: [source], error: expect.stringContaining("imagem") });
    expect(interact.mock.calls[0][0]).toMatchObject({ input: task.executionPrompt, store: false,
      system_instruction: expect.stringContaining("instructions"), generation_config: { thinking_level: "medium" } });
    expect(openai.responses.create).toHaveBeenCalledTimes(1);
    expect(openai.responses.create.mock.calls[0][0].model).toBe("gpt-6-luna");
  });

  it("preserva a escolha da rotina e identifica Sol como reserva na mesma execução", async () => {
    const neon = { ...task, model: "gemini-4-neon" } as const;
    files.set("pulse-tasks.json", [neon]);
    interact.mockRejectedValue(new Error("timeout"));
    openai.responses.create.mockResolvedValue({ status: "completed", output_text: "Reserva",
      output: [{ type: "image_generation_call", result: "capa" }] });
    const started = await startPulseTaskNow(neon);
    await vi.waitFor(() => expect(runs()[0]).toMatchObject({ id: started.id, status: "completed",
      modelUsed: "gpt-6.1-sol", fallbackFrom: "gemini-4-neon" }));
    expect(runs()).toHaveLength(1);
    expect(openai.responses.create).toHaveBeenCalledTimes(1);
    expect(openai.responses.create.mock.calls[0][0].model).toBe("gpt-6.1-sol");
    expect(files.get("pulse-tasks.json")).toMatchObject([{ model: neon.model }]);
  });
  it("gera a capa ausente em chamada obrigatória e independente do raciocínio do texto", async () => {
    openai.responses.create
      .mockResolvedValueOnce({ id: "text", status: "completed", output_text: "Texto preservado", output: [] })
      .mockResolvedValueOnce({ status: "completed", output: [
        { type: "image_generation_call", status: "completed", result: "capa-base64" },
      ] });
    const result = await runDuePulseTasks(now);
    expect(openai.responses.create).toHaveBeenCalledTimes(2);
    for (const [request] of openai.responses.create.mock.calls) {
      expect(request.instructions).toContain("fotografia editorial");
      expect(request.instructions).toContain("luz plausível");
    }
    expect(openai.responses.create.mock.calls[1][0]).toMatchObject({
      reasoning: { effort: "low" },
      tool_choice: { type: "image_generation" },
      tools: [expect.objectContaining({ model: "gpt-image-2.6-flare", quality: "high" })],
    });
    expect(result.runs[0]).toMatchObject({ status: "completed", content: "Texto preservado", imageBase64: "capa-base64" });
    expect(result.runs[0].error).toBeUndefined();
    expect(runs()[0].imageBase64).toBe("capa-base64");
  });

  it.each(["rejected", "empty", "incomplete"])("preserva texto e registra aviso quando a capa termina %s", async (mode) => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      openai.responses.create.mockResolvedValueOnce({ id: "text", status: "completed", output_text: "Texto preservado", output: [] });
      if (mode === "rejected") openai.responses.create.mockRejectedValueOnce(new Error("400 image generation error"));
      else openai.responses.create.mockResolvedValueOnce({
        status: mode === "incomplete" ? "incomplete" : "completed",
        output: mode === "incomplete" ? [{ type: "image_generation_call", result: "partial" }] : [],
      });
      const result = await runDuePulseTasks(now);
      expect(result.runs[0]).toMatchObject({
        status: "completed", content: "Texto preservado",
        error: "O texto foi concluído, mas não foi possível gerar a imagem de cabeçalho.",
      });
      expect(result.runs[0].imageBase64).toBeUndefined();
      expect(runs()[0].error).toBe(result.runs[0].error);
      expect(openai.responses.create).toHaveBeenCalledTimes(2);
    } finally { warning.mockRestore(); }
  });

  it("não gera capa para um texto que falhou", async () => {
    openai.responses.create.mockResolvedValueOnce({ status: "failed", error: { message: "Falha no texto" }, output: [] });
    const result = await runDuePulseTasks(now);
    expect(result.runs[0]).toMatchObject({ status: "failed", error: "Falha no texto" });
    expect(openai.responses.create).toHaveBeenCalledTimes(1);
  });

  it("returns the claimed running run immediately and settles it in the background", async () => {
    const pending = deferred<never>();
    openai.responses.create.mockReturnValue(pending.promise);

    const started = await startPulseTaskNow(task);
    expect(started.status).toBe("running");
    expect(runs()[0]).toMatchObject({ id: started.id, status: "running" });

    await expect(startPulseTaskNow(task)).rejects.toThrow("ja esta em execucao");

    pending.reject(new Error("provider down"));
    await vi.waitFor(() => {
      expect(runs()[0]).toMatchObject({ id: started.id, status: "failed", error: "provider down" });
    });

    const again = await startPulseTaskNow(task);
    expect(again.id).not.toBe(started.id);
  });

  it("recovers a run orphaned by a restart before the due tick claims again", async () => {
    files.set("pulse-runs.json", [
      {
        id: "orphan",
        taskId: task.id,
        status: "running",
        title: task.title,
        content: "",
        citations: [],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ]);
    openai.responses.create.mockRejectedValue(new Error("provider down"));

    const result = await runDuePulseTasks(now);

    expect(result.skipped).toEqual([]);
    expect(result.startedCount).toBe(1);
    const byId = new Map(runs().map((run) => [run.id, run]));
    expect(byId.get("orphan")?.status).toBe("failed");
    expect(result.runs[0].id).not.toBe("orphan");
  });

  it("finaliza o run agendado como failed quando falta a chave do provider", async () => {
    const grokTask = { ...task, model: "grok-4.7" as const };
    files.set("pulse-tasks.json", [grokTask]);
    openaiKey.missing = true;

    const result = await runDuePulseTasks(now);

    expect(result.startedCount).toBe(1);
    expect(result.runs[0]).toMatchObject({
      status: "failed",
      error: "OPENAI_API_KEY nao configurada no servidor.",
      modelUsed: "gpt-6-luna",
      reasoningEffort: "medium",
    });
    expect(runs()[0]).toMatchObject({
      status: "failed",
      error: "OPENAI_API_KEY nao configurada no servidor.",
    });
    expect(openai.responses.create).not.toHaveBeenCalled();
  });

  it("roda a rotina salva com Grok no Luna, com busca web e imagem da OpenAI", async () => {
    const grokTask = { ...task, model: "grok-4.7" as const };
    files.set("pulse-tasks.json", [grokTask]);
    openai.responses.create.mockResolvedValue({
      id: "luna-response",
      status: "completed",
      error: null,
      incomplete_details: null,
      usage: null,
      output_text: "Radar com fonte",
      output: [
        {
          type: "message",
          id: "luna-message",
          role: "assistant",
          status: "completed",
          content: [{ type: "output_text", text: "Radar com fonte", annotations: [] }],
        },
        {
          type: "image_generation_call",
          id: "image-call",
          status: "completed",
          result: "imagem-base64",
        },
      ],
    });

    const result = await runDuePulseTasks(now);

    expect(openai.responses.create).toHaveBeenCalledTimes(1);
    expect(openai.responses.create).toHaveBeenCalledWith(expect.objectContaining({
      model: "gpt-6-luna",
      reasoning: { effort: "medium" },
      text: { verbosity: "high" },
      tools: [
        expect.objectContaining({ type: "web_search_preview" }),
        expect.objectContaining({ type: "image_generation", model: "gpt-image-2.6-flare" }),
      ],
    }));
    expect(result.runs[0]).toMatchObject({
      status: "completed",
      content: "Radar com fonte",
      imageBase64: "imagem-base64",
      modelUsed: "gpt-6-luna",
      reasoningEffort: "medium",
    });
  });
});
