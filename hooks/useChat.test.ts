// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "@/types";
import { useChatStore } from "@/stores/chatStore";
import { useSettingsStore } from "@/stores/settingsStore";

const storage = vi.hoisted(() => ({
  conversations: new Map<string, Message[]>(),
  saveConversationMessages: vi.fn(async () => undefined),
  saveConversationMessagesAndTitle: vi.fn(async () => undefined),
}));

vi.mock("@/lib/storage/conversations", () => ({
  listConversations: vi.fn(async () =>
    ["A", "B"].map((id) => ({
      id,
      title: id,
      messages: storage.conversations.get(id) ?? [],
      createdAt: new Date(0),
      updatedAt: new Date(0),
    }))
  ),
  getConversation: vi.fn(async (id: string) => ({
    id,
    title: id,
    messages: storage.conversations.get(id) ?? [],
  })),
  createConversation: vi.fn(async () => "created"),
  saveConversationMessages: storage.saveConversationMessages,
  saveConversationMessagesAndTitle: storage.saveConversationMessagesAndTitle,
  saveConversationMessagesViaBeacon: vi.fn(),
}));
vi.mock("@/lib/storage/conversationPersistence", () => ({
  withConversationPersistenceRetry: (action: () => Promise<unknown>) => action(),
}));
vi.mock("@/lib/storage/memoryRag", () => ({
  searchMemoryContext: vi.fn(async () => []),
}));
vi.mock("@/lib/chat/memoryRefresh", () => ({
  refreshConversationMemoryLayer: vi.fn(async () => undefined),
}));
vi.mock("@/hooks/useCustomInstructions", () => ({
  useCustomInstructions: () => ({
    contextAboutUser: "",
    responsePreferences: "",
    customSystemInstructions: "",
    getPersonalDraft: () => undefined,
  }),
}));
vi.mock("@/hooks/useMemories", () => ({
  useMemories: () => ({ memories: [] }),
}));
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));

import { getConversation } from "@/lib/storage/conversations";
import { useChat } from "@/hooks/useChat";

type ChatApi = ReturnType<typeof useChat>;

interface PendingStream {
  signal: AbortSignal;
  body: string;
}

const streams: PendingStream[] = [];
const ABORT_REJECTION_DELAY_MS = 20;
let reconcileResults: Array<{ conversationId: string; message: Message }> = [];

function installFetchMock() {
  streams.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (String(url).endsWith("/api/memory/personal")) return Promise.resolve(new Response(JSON.stringify({ personalText: "Perfil atual", details: [] })));
      if (!String(url).endsWith("/api/chat")) {
        const results = String(url).endsWith("/reconcile") ? reconcileResults : [];
        return Promise.resolve(
          new Response(JSON.stringify({ results }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        );
      }
      const signal = init?.signal as AbortSignal;
      streams.push({ signal, body: String(init?.body ?? "") });
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener("abort", () => {
          // Em produção a rejeição chega numa task posterior ao abort (o
          // reader.read() só falha depois); o atraso reproduz a janela real.
          setTimeout(
            () => reject(new DOMException("aborted", "AbortError")),
            ABORT_REJECTION_DELAY_MS
          );
        });
      });
    })
  );
}

function message(id: string, role: Message["role"], content: string): Message {
  return { id, role, content, timestamp: new Date(0) };
}

let root: Root | null = null;
let container: HTMLDivElement | null = null;
let latest: ChatApi | null = null;

function Harness({ onApi }: { onApi: (chat: ChatApi) => void }) {
  const chat = useChat();
  useEffect(() => {
    onApi(chat);
  });
  return null;
}

async function mountHook() {
  const queryClient = new QueryClient();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(Harness, {
          onApi: (chat: ChatApi) => {
            latest = chat;
          },
        })
      )
    );
  });
  await settle();
}

async function settle(ms = 5) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function api(): ChatApi {
  if (!latest) throw new Error("hook not mounted");
  return latest;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  installFetchMock();
  reconcileResults = [];
  storage.conversations.clear();
  storage.saveConversationMessages.mockClear();
  storage.saveConversationMessagesAndTitle.mockClear();
  useChatStore.setState({ activeConversationId: "A", messages: [], isStreaming: false });
});

afterEach(async () => {
  // Drena rejeições tardias de streams abortados antes de desmontar, senão o
  // catch/finally do teste anterior roda dentro do teste seguinte.
  await settle(ABORT_REJECTION_DELAY_MS * 3);
  await act(async () => {
    root?.unmount();
  });
  container?.remove();
  root = null;
  container = null;
  latest = null;
  useSettingsStore.setState({ pendingModelId: null });
  vi.unstubAllGlobals();
});

describe("troca com histórico em cache", () => {
  const old = message("old", "user", "anterior");
  const fresh = message("fresh", "assistant", "chegou de outra sessão");
  async function returnToA() {
    storage.conversations.set("A", [old]);
    await mountHook();
    await act(async () => useChatStore.getState().setActiveConversationId("B"));
    await settle();
    let finish!: (ok: boolean) => void;
    vi.mocked(getConversation).mockImplementationOnce(() => new Promise((resolve, reject) => {
      finish = ok => ok
        ? resolve({ id: "A", title: "A", messages: [old, fresh], createdAt: new Date(), updatedAt: new Date() })
        : reject(new Error("GET indisponível"));
    }));
    await act(async () => useChatStore.getState().setActiveConversationId("A"));
    await settle();
    expect(api().messages).toEqual([old]);
    expect(api().isRecovering).toBe(false);
    return finish;
  }

  it("aguarda o GET e envia só uma vez com o turno confirmado", async () => {
    const finish = await returnToA();
    await act(async () => {
      void api().sendMessage("nova pergunta");
      expect(await api().sendMessage("duplicada")).toBe(false);
    });
    expect.soft(streams).toHaveLength(0);
    expect.soft(storage.saveConversationMessages).not.toHaveBeenCalled();
    await act(async () => finish(true));
    await settle();
    expect(streams).toHaveLength(1);
    expect(streams[0].body).toContain(fresh.content);
    expect(streams[0].body).toContain("nova pergunta");
    expect(storage.saveConversationMessages).toHaveBeenCalledWith("A",
      [old, fresh, expect.objectContaining({ content: "nova pergunta" }), expect.anything()]);
    await act(async () => api().stopGeneration());
  });

  it.each(["erro", "troca", "cancelar"])("preserva o rascunho sem disparar após %s", async reason => {
    const finish = await returnToA();
    let result: boolean | undefined;
    await act(async () => { void api().sendMessage("aguarde").then(ok => { result = ok; }); });
    await act(async () => {
      if (reason === "troca") useChatStore.getState().setActiveConversationId("B");
      if (reason === "cancelar") api().stopGeneration();
      finish(reason !== "erro");
    });
    await settle();
    expect(streams).toHaveLength(0);
    expect(result).toBe(false);
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
    if (reason === "erro") expect(api().recoveryError || api().error).toBeTruthy();
  });

  it("não exclui nem reenvia um turno sobre a prévia", async () => {
    const finish = await returnToA();
    await act(async () => { await api().deleteMessage("old"); });
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
    await act(async () => { expect(await api().editAndResend("old", "editado")).toBe(false); });
    await act(async () => finish(true));
    expect(api().messages).toEqual([old, fresh]);
  });
});

describe("integridade ao editar ou regenerar", () => {
  const original = [message("pergunta", "user", "Original"), message("resposta", "assistant", "Resposta anterior")];

  it("preserva a conversa inclusive na próxima gravação quando o modelo está pendente", async () => {
    storage.conversations.set("A", original);
    useSettingsStore.setState({ pendingModelId: "gpt-qa-77" });
    await mountHook();
    expect(api().messages).toEqual(original);
    let result;
    await act(async () => { result = await api().editAndResend("pergunta", "Texto editado"); });
    expect.soft(result).toBe(false);
    expect.soft(api().messages).toEqual(original);
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
    await act(async () => { useSettingsStore.setState({ pendingModelId: null }); });
    await act(async () => { void api().sendMessage("Pergunta seguinte"); });
    await settle();
    expect.soft(storage.saveConversationMessages).toHaveBeenCalledWith("A",
      expect.arrayContaining([expect.objectContaining({id:"pergunta"}), expect.objectContaining({id:"resposta"})]));
    await act(async () => { api().stopGeneration(); });
  });

  it("não grava a substituição quando a API rejeita a regeneração", async () => {
    storage.conversations.set("A", original);
    await mountHook();
    const fallback = fetch;
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/api/chat")
      ? Promise.resolve(Response.json({ error: "Indisponível" }, { status: 503 }))
      : fallback(url, init));
    await act(async () => { expect(await api().editAndResend("pergunta", "Original")).toBe(false); });
    expect(api().messages).toEqual(original);
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
    expect(storage.saveConversationMessagesAndTitle).not.toHaveBeenCalled();
  });

  it("não duplica nem trunca quando o balão não existe mais", async () => {
    storage.conversations.set("A", original);
    await mountHook();
    vi.stubGlobal("fetch", async () => Response.json({}, { status: 503 }));
    await act(async () => { expect(await api().editAndResend("removido", "Antigo")).toBe(false); });
    expect(api().messages).toEqual(original);
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
  });

  it("descarta o stream de regeneração cancelado, mantendo o original para nova tentativa", async () => {
    storage.conversations.set("A", original);
    await mountHook();
    let attempt!: Promise<boolean>;
    await act(async () => { attempt = api().editAndResend("pergunta", "Outra versão"); });
    await settle(15);
    expect(streams).toHaveLength(1);
    await act(async () => { api().stopGeneration(); });
    await act(async () => { expect(await attempt).toBe(false); });
    expect(api().messages).toEqual(original);
  });

  it.each(["response.failed", "response.incomplete", "conexão encerrada"])("preserva o histórico após texto parcial e %s", async (type) => {
    storage.conversations.set("A", original);
    await mountHook();
    const fallback = fetch;
    const partial = 'data: {"type":"response.output_text.delta","delta":"Parte"}\n\n';
    const ending = type === "conexão encerrada" ? "" : `data: ${JSON.stringify({ type })}\n\n`;
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/api/chat")
      ? Promise.resolve(new Response(partial + ending))
      : fallback(url, init));
    await act(async () => { expect(await api().editAndResend("pergunta", "Outra versão")).toBe(false); });
    expect(api().messages).toEqual(original);
    expect(storage.saveConversationMessagesAndTitle).not.toHaveBeenCalled();
  });

  it("salva uma única substituição depois da resposta completa", async () => {
    storage.conversations.set("A", original);
    await mountHook();
    const fallback = fetch;
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/api/chat")
      ? Promise.resolve(new Response('data: {"type":"response.output_text.delta","delta":"Nova resposta"}\n\ndata: [DONE]\n\n'))
      : fallback(url, init));
    await act(async () => { expect(await api().editAndResend("pergunta", "Outra versão")).toBe(true); });
    expect(api().messages.map(item => item.content)).toEqual(["Outra versão", "Nova resposta"]);
    expect(storage.saveConversationMessages).not.toHaveBeenCalled();
    expect(storage.saveConversationMessagesAndTitle).toHaveBeenCalledTimes(1);
  });

  it("repõe a conversa no servidor se o job de Documento falhar ao iniciar", async () => {
    const document = [{ ...original[0], responseMode: "document" as const }, original[1]];
    storage.conversations.set("A", document);
    await mountHook();
    const fallback = fetch;
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/api/chat/background")
      ? Promise.resolve(Response.json({ error: "Indisponível" }, { status: 503 }))
      : fallback(url, init));
    await act(async () => { expect(await api().editAndResend("pergunta", "Outra versão")).toBe(false); });
    expect(api().messages).toEqual(document);
    expect(storage.saveConversationMessages).toHaveBeenLastCalledWith("A", document);
  });
});

describe("useChat — Parar, reenviar e reconcile", () => {
  it("prepara memória durante a gravação inicial sem iniciar o modelo antes de salvar", async () => {
    await mountHook();
    let release!: () => void;
    storage.saveConversationMessages.mockImplementationOnce(() =>
      new Promise<undefined>(resolve => { release = () => resolve(undefined); }));
    await act(async () => { void api().sendMessage("Pergunta de teste"); });
    expect.soft(vi.mocked(fetch).mock.calls.some(([url]) => String(url).endsWith("/api/memory/personal"))).toBe(true);
    expect(streams).toHaveLength(0);
    await act(async () => release());
    await settle();
    expect(streams).toHaveLength(1);
    await act(async () => api().stopGeneration());
  });

  it("não envia um autosave vazio concorrente com o último PUT de uma rajada", async () => {
    await mountHook();
    const fallback = fetch;
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => url.endsWith("/api/chat")
      ? Promise.resolve(new Response('data: {"type":"response.output_text.delta","delta":"Texto completo"}\n\ndata: [DONE]\n\n'))
      : fallback(url, init));
    await act(async () => { expect(await api().sendMessage("Pergunta")).toBe(true); });
    expect(storage.saveConversationMessages).toHaveBeenCalledTimes(1);
    expect(storage.saveConversationMessagesAndTitle).toHaveBeenCalledWith("A",
      [expect.objectContaining({content:"Pergunta"}), expect.objectContaining({content:"Texto completo"})], "Pergunta");
  });

  it("keeps a long user message intact while bounding the personal retrieval query", async () => {
    await mountHook();
    const content = "Documento extenso. ".repeat(18000).trim();
    await act(async () => { void api().sendMessage(content); });
    await settle();
    expect(streams).toHaveLength(1);
    expect(streams[0].body).toContain(content);
    const personal = vi.mocked(fetch).mock.calls.find(([url]) => String(url).endsWith("/api/memory/personal"));
    expect(JSON.parse(String(personal?.[1]?.body)).query.length).toBeLessThanOrEqual(6000);
    await act(async () => { api().stopGeneration(); });
    await settle(ABORT_REJECTION_DELAY_MS * 3);
  });
  it("keeps the newer send stoppable and loading after the aborted stream settles", async () => {
    await mountHook();

    await act(async () => {
      void api().sendMessage("um");
    });
    await settle();
    expect(streams).toHaveLength(1);
    expect(api().isLoading).toBe(true);

    await act(async () => {
      api().stopGeneration();
    });
    expect(streams[0].signal.aborted).toBe(true);
    expect(api().isLoading).toBe(false);

    await act(async () => {
      void api().sendMessage("dois");
    });
    await settle();
    expect(streams).toHaveLength(2);

    // Deixa o catch/finally do stream antigo rodar por completo.
    await settle(ABORT_REJECTION_DELAY_MS * 3);

    expect(api().isLoading).toBe(true);
    expect(useChatStore.getState().isStreaming).toBe(true);
    expect(streams[1].signal.aborted).toBe(false);

    await act(async () => {
      api().stopGeneration();
    });
    expect(streams[1].signal.aborted).toBe(true);
  });

  it("never persists another conversation's messages under the aborted conversation id", async () => {
    storage.conversations.set("B", [
      message("b-user", "user", "mensagem da B"),
      message("b-assistant", "assistant", "resposta da B"),
    ]);
    await mountHook();

    await act(async () => {
      void api().sendMessage("um");
    });
    await settle();
    expect(streams).toHaveLength(1);

    await act(async () => {
      api().stopGeneration();
      useChatStore.getState().setActiveConversationId("B");
    });
    // Recovery da B e rejeição tardia do stream da A.
    await settle(ABORT_REJECTION_DELAY_MS * 3);

    const savesForA = storage.saveConversationMessages.mock.calls
      .map((call) => call as unknown as [string, Message[]])
      .filter(([conversationId]) => conversationId === "A");
    expect(savesForA.length).toBeGreaterThan(0);
    for (const [, saved] of savesForA) {
      expect(saved.some((item) => item.content === "um")).toBe(true);
      expect(saved.some((item) => item.id.startsWith("b-"))).toBe(false);
    }
    const titleSavesForA = storage.saveConversationMessagesAndTitle.mock.calls
      .map((call) => call as unknown as [string, Message[], string])
      .filter(([conversationId]) => conversationId === "A");
    for (const [, saved] of titleSavesForA) {
      expect(saved.some((item) => item.id.startsWith("b-"))).toBe(false);
    }
    expect(useChatStore.getState().messages.map((item) => item.id)).toEqual([
      "b-user",
      "b-assistant",
    ]);
  });

  it("keeps a live stream loading when a reconcile only touches other conversations (B2)", async () => {
    await mountHook();

    await act(async () => {
      void api().sendMessage("um");
    });
    await settle();
    expect(streams).toHaveLength(1);
    expect(api().isLoading).toBe(true);

    reconcileResults = [
      {
        conversationId: "B",
        message: {
          ...message("b-assistant", "assistant", "resposta da B"),
          backgroundJob: {
            status: "completed",
            responseId: "resp-b",
            startedAt: new Date(0).toISOString(),
            updatedAt: new Date(0).toISOString(),
          },
        },
      },
    ];
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await settle();

    expect(api().isLoading).toBe(true);
    expect(useChatStore.getState().isStreaming).toBe(true);
    expect(streams[0].signal.aborted).toBe(false);

    await act(async () => {
      api().stopGeneration();
    });
    expect(streams[0].signal.aborted).toBe(true);
  });
});
