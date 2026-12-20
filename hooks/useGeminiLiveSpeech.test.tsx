// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { useGeminiLiveSpeech } from "@/hooks/useGeminiLiveSpeech";

vi.mock("@/lib/tts/browserAudio", () => ({
  primeBrowserAudio: vi.fn(),
  describeAudioPlayError: vi.fn(() => "Áudio bloqueado"),
}));

type Call = { url: string; method: string; body: Record<string, unknown> | null };
type Status = { state: "reading" | "done" | "error"; error: string | null; seconds: number; estimatedSeconds: number; part: number; parts: number; drift: boolean };

const id = "0b0e6d1c-6f0a-4f0e-9d51-3c2f4a6b7c8d";
let root: Root | null = null;
let latest: ReturnType<typeof useGeminiLiveSpeech> | null = null;
let calls: Call[] = [];
let createResponse: { ok: boolean; status?: number; json: () => Promise<unknown> };
let status: Status | null;
let playSpy: MockInstance<() => Promise<void>>;
let pauseSpy: MockInstance<() => void>;

function Probe({ fromChatMessage = false }: { fromChatMessage?: boolean }) {
  const speech = useGeminiLiveSpeech(fromChatMessage);
  useEffect(() => { latest = speech; });
  return null;
}

const reading = (patch: Partial<Status> = {}): Status => ({
  state: "reading", error: null, seconds: 0, estimatedSeconds: 90, part: 1, parts: 2, drift: false, ...patch,
});
const tick = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const audio = () => playSpy.mock.contexts.at(-1) as HTMLAudioElement;
const emit = (type: string) => act(async () => { audio().dispatchEvent(new Event(type)); });
const begin = async (text = "Um texto para ler ao vivo.") => {
  await act(async () => { void latest!.start({ text }); });
  await tick();
};
const of = (method: string) => calls.filter((call) => call.method === method);

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  calls = [];
  status = reading();
  createResponse = { ok: true, json: async () => ({ id, parts: 2, estimatedSeconds: 90 }) };
  localStorage.clear();
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  pauseSpy = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    calls.push({ url, method, body: typeof init.body === "string" ? JSON.parse(init.body) : null });
    if (method === "POST") return createResponse;
    if (method === "DELETE") return { ok: true };
    return status ? { ok: true, json: async () => status } : { ok: false, status: 404, json: async () => ({ error: "Leitura não encontrada." }) };
  }));
  await act(async () => root!.render(createElement(Probe)));
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  latest = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("leitura contínua Gemini Live no navegador", () => {
  it("mantém as preferências enviadas ao Live até descartar a sessão", async () => {
    localStorage.setItem("gaucho:gemini-tts:v2", JSON.stringify({ voice: "fronteira", persona: "tecnica" }));
    await begin();
    localStorage.removeItem("gaucho:gemini-tts:v2");
    await emit("playing");
    expect(latest!.readingSettings).toMatchObject({ voice: "fronteira", persona: "tecnica" });
    await act(async () => latest!.stop());
    expect(latest!.readingSettings).toBeNull();
  });

  it("abre a leitura no servidor e toca o fluxo assim que ele existe", async () => {
    localStorage.setItem("gaucho:gemini-tts:v1", JSON.stringify({ persona: "causo", pace: "calmo" }));
    await begin("# Título\n\nSegundo parágrafo.");

    const [create] = of("POST");
    expect(create.url.endsWith("/api/tts/gemini/live")).toBe(true);
    expect(create.body).toMatchObject({ text: "Título\n\nSegundo parágrafo.", persona: "causo", pace: "calmo" });
    expect(create.body).not.toHaveProperty("surface");
    expect(audio().getAttribute("src")).toMatch(new RegExp(`/api/tts/gemini/live/${id}$`));
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(latest!.status).toBe("connecting");
    expect(latest!.isActive).toBe(true);

    await emit("playing");
    expect(latest!.status).toBe("speaking");
    expect(latest!.firstAudioMs).not.toBeNull();
    expect(latest!.canDownload).toBe(false);
  });

  it("identifica a leitura aberta em um balão sem alterar as preferências", async () => {
    await act(async () => root!.render(createElement(Probe, { fromChatMessage: true })));
    localStorage.setItem("gaucho:gemini-tts:v2", JSON.stringify({ persona: "tecnica", expressiveness: "alta" }));
    await begin();
    expect(of("POST")[0].body).toMatchObject({ surface: "chat-message", persona: "tecnica", expressiveness: "alta" });
  });

  it("acompanha o que já foi gerado e libera salvar quando a leitura fica pronta", async () => {
    await begin();
    await emit("playing");
    expect(latest!).toMatchObject({ duration: 90, durationEstimated: true, bufferedTime: 0, generating: true });

    status = reading({ seconds: 42.5, estimatedSeconds: 88, drift: true });
    await tick(1_500);
    expect(latest!).toMatchObject({ bufferedTime: 42.5, duration: 88, durationEstimated: true, drift: true, canDownload: false });

    status = reading({ state: "done", seconds: 87.2, estimatedSeconds: 87.2, part: 2 });
    await tick(1_500);
    expect(latest!).toMatchObject({ bufferedTime: 87.2, duration: 87.2, durationEstimated: false, generating: false, canDownload: true });

    // Pronta, não há mais o que consultar.
    const polls = of("GET").length;
    await tick(6_000);
    expect(of("GET")).toHaveLength(polls);
  });

  it("para a escuta sem descartar a leitura e retoma do início", async () => {
    await begin();
    await emit("playing");
    Object.defineProperty(audio(), "currentTime", { value: 12, writable: true, configurable: true });
    await emit("timeupdate");
    expect(latest!.currentTime).toBe(12);

    await act(async () => latest!.seekBy(15));
    await act(async () => latest!.stopPlayback());
    expect(pauseSpy).toHaveBeenCalled();
    expect(latest!).toMatchObject({ status: "paused", currentTime: 0, canResume: true });
    expect(of("DELETE")).toHaveLength(0);
    expect(audio().getAttribute("src")).toMatch(new RegExp(`/${id}$`));

    // A geração segue sendo acompanhada com a escuta parada.
    status = reading({ seconds: 30 });
    await tick(1_500);
    expect(latest!.bufferedTime).toBe(30);

    await act(async () => latest!.toggle());
    expect(playSpy).toHaveBeenCalledTimes(2);
  });

  it("descarta a leitura no servidor ao fechar", async () => {
    await begin();
    await emit("playing");
    await act(async () => latest!.stop());

    expect(latest!.status).toBe("idle");
    expect(of("DELETE").map((call) => call.url)).toEqual([expect.stringMatching(new RegExp(`/api/tts/gemini/live/${id}$`))]);
    expect(audio().getAttribute("src")).toBeNull();
    const polls = of("GET").length;
    await tick(6_000);
    expect(of("GET")).toHaveLength(polls);
  });

  it("avança além do que o navegador baixou pedindo ao servidor o áudio daquele ponto", async () => {
    await begin();
    await emit("playing");
    status = reading({ seconds: 40 });
    await tick(1_500);
    Object.defineProperty(audio(), "paused", { value: false, configurable: true });
    Object.defineProperty(audio(), "currentTime", { value: 10, writable: true, configurable: true });

    // 25 s cai no começo de um quadro de 24 ms: 24,984 s.
    await act(async () => latest!.seekBy(15));
    expect(audio().getAttribute("src")).toMatch(new RegExp(`/${id}\\?from=24\\.984$`));
    expect(latest!.currentTime).toBe(24.984);
    expect(playSpy).toHaveBeenCalledTimes(2);

    // A fonte nova começa do zero; a posição da leitura soma o ponto de partida.
    audio().currentTime = 2;
    await emit("timeupdate");
    expect(latest!.currentTime).toBeCloseTo(26.984, 3);

    // Não passa do que já foi gerado (40 s, com folga) nem volta antes do início.
    await act(async () => latest!.seekBy(15));
    expect(audio().getAttribute("src")).toMatch(/\?from=39\.744$/);
    audio().currentTime = 0;
    await act(async () => latest!.seekBy(-60));
    expect(audio().getAttribute("src")).toMatch(new RegExp(`/${id}$`));
    expect(latest!.currentTime).toBe(0);
  });

  it("anda dentro do que o navegador já baixou sem recarregar", async () => {
    await begin();
    await emit("playing");
    status = reading({ seconds: 40 });
    await tick(1_500);
    Object.defineProperty(audio(), "buffered", { value: { length: 1, start: () => 0, end: () => 30 }, configurable: true });
    Object.defineProperty(audio(), "currentTime", { value: 5, writable: true, configurable: true });

    await act(async () => latest!.seekBy(15));
    expect(audio().currentTime).toBe(20);
    expect(audio().getAttribute("src")).toMatch(new RegExp(`/${id}$`));
    expect(latest!.currentTime).toBe(20);
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  it("pausa, retoma e recomeça depois do fim", async () => {
    await begin();
    await emit("playing");
    Object.defineProperty(audio(), "paused", { value: false, configurable: true });
    await act(async () => latest!.toggle());
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    Object.defineProperty(audio(), "paused", { value: true, configurable: true });
    await emit("pause");
    expect(latest!.status).toBe("paused");
    await act(async () => latest!.toggle());
    expect(playSpy).toHaveBeenCalledTimes(2);

    status = reading({ state: "done", seconds: 20, estimatedSeconds: 20 });
    await tick(1_500);
    await emit("ended");
    expect(latest!).toMatchObject({ status: "completed", canResume: true, currentTime: 20 });
    await act(async () => latest!.toggle());
    expect(playSpy).toHaveBeenCalledTimes(3);
  });

  it("mostra a falha da geração e encerra quando a escuta chega ao fim do que saiu", async () => {
    await begin();
    await emit("playing");
    status = reading({ state: "error", error: "A sessão do Gemini Live caiu no meio da leitura.", seconds: 18 });
    await tick(1_500);
    expect(latest!).toMatchObject({ status: "speaking", generationError: "A sessão do Gemini Live caiu no meio da leitura.", generating: false, canDownload: false });

    await emit("ended");
    expect(latest!).toMatchObject({ status: "error", error: "A sessão do Gemini Live caiu no meio da leitura." });
  });

  it("falha de vez quando a geração quebra antes do primeiro som", async () => {
    status = reading({ state: "error", error: "Não consegui abrir a sessão do Gemini Live." });
    await begin();
    expect(latest!).toMatchObject({ status: "error", error: "Não consegui abrir a sessão do Gemini Live." });
    expect(audio().getAttribute("src")).toBeNull();
  });

  it("repassa a recusa do servidor ao abrir a leitura", async () => {
    createResponse = { ok: false, status: 429, json: async () => ({ error: "Já há duas leituras ao vivo em andamento." }) };
    await begin();
    expect(latest!).toMatchObject({ status: "error", error: "Já há duas leituras ao vivo em andamento." });
    expect(playSpy).not.toHaveBeenCalled();
  });

  it("recusa texto vazio e acima do limite sem chamar o servidor", async () => {
    await begin("   ");
    expect(latest!.error).toBe("Este conteúdo não tem texto para ler.");
    await begin("a".repeat(20_001));
    expect(latest!.error).toBe("O Gemini Live aceita até 20.000 caracteres por leitura.");
    expect(of("POST")).toHaveLength(0);
  });

  it("salva o MP3 pelo link do servidor só depois de pronta", async () => {
    const clicks: { href: string; download: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(this: HTMLAnchorElement) {
      clicks.push({ href: this.getAttribute("href")!, download: this.download });
    });
    await begin();
    await emit("playing");
    await act(async () => latest!.downloadAudio());
    expect(clicks).toHaveLength(0);

    status = reading({ state: "done", seconds: 20, estimatedSeconds: 20 });
    await tick(1_500);
    await act(async () => latest!.downloadAudio());
    expect(clicks).toEqual([{ href: expect.stringMatching(new RegExp(`/api/tts/gemini/live/${id}\\?download=1$`)), download: "leitura-gemini-live.mp3" }]);
  });

  it("descarta a leitura ao desmontar o player", async () => {
    await begin();
    await act(async () => root?.unmount());
    root = null;
    expect(of("DELETE")).toHaveLength(1);
  });
});
