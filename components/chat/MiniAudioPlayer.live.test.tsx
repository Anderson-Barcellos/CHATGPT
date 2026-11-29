// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MiniAudioPlayer } from "@/components/chat/MiniAudioPlayer";

const assistantTts = {
  isOpen: false, status: "idle" as const, isPlaying: false, canPlay: true, error: null, clipIndex: 0, totalClips: 0,
  currentTime: 0, duration: 0, formattedCurrentTime: "0:00", formattedDuration: "0:00", progress: 0, canDownload: false,
  openAndPlay: vi.fn(), togglePlay: vi.fn(), stop: vi.fn(), seekBy: vi.fn(), downloadAudio: vi.fn(),
};
const geminiTts = {
  status: "idle", error: null, generationError: null, firstAudioMs: null, clipIndex: 0, totalClips: 0, generatedClips: 0,
  currentTime: 0, duration: 0, durationEstimated: false, bufferedTime: 0, audioUrl: null, canDownload: false, isSaving: false,
  isActive: false, canResume: false,
  start: vi.fn(), stop: vi.fn(), stopPlayback: vi.fn(), toggle: vi.fn(), seekBy: vi.fn(), downloadAudio: vi.fn(),
};
const reading = {
  status: "speaking", error: null as string | null, generationError: null as string | null, firstAudioMs: 900,
  generating: true, drift: false, currentTime: 75, duration: 250, durationEstimated: true, bufferedTime: 150,
  audioUrl: null as string | null, canDownload: false, isSaving: false, isActive: true, canResume: false,
  start: vi.fn(), stop: vi.fn(), stopPlayback: vi.fn(), toggle: vi.fn(), seekBy: vi.fn(), downloadAudio: vi.fn(),
};
let live = { ...reading };

vi.mock("@/hooks/useAssistantTts", () => ({ useAssistantTts: () => assistantTts }));
vi.mock("@/hooks/useGeminiTtsSpeech", () => ({ useGeminiTtsSpeech: () => geminiTts }));
vi.mock("@/hooks/useGeminiLiveSpeech", () => ({ useGeminiLiveSpeech: () => live }));

let root: Root | null = null;
let host: HTMLDivElement;
const onClose = vi.fn();
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const click = (label: string) => act(async () => button(label)!.click());

async function openLive(state: Partial<typeof reading> = {}, props: { allowGeminiTts?: boolean } = {}) {
  live = { ...reading, ...state };
  await act(async () => root!.render(createElement(MiniAudioPlayer, { content: "Texto para leitura.", messageId: "assistant-1", onClose, ...props })));
  if (props.allowGeminiTts === false) return;
  await click("Escolher Gemini Live com voz Charon");
  vi.clearAllMocks();
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root?.unmount());
  host.remove();
  root = null;
});

describe("MiniAudioPlayer com Gemini Live", () => {
  it("oferece a leitura contínua ao lado dos outros dois motores", async () => {
    await openLive();
    expect(host.querySelector("[data-audio-engine]")!.getAttribute("data-audio-engine")).toBe("gemini-live");
    expect(button("Escolher Gemini Live com voz Charon")!.getAttribute("aria-pressed")).toBe("true");
    expect(button("Escolher Gemini TTS com voz Charon")!.getAttribute("aria-pressed")).toBe("false");
    expect(button("Escolher Grok TTS com voz Orion")!.getAttribute("aria-pressed")).toBe("false");
  });

  it("mostra tempo, progresso e que a fala ainda está sendo gerada", async () => {
    await openLive();
    expect(host.textContent).toContain("1:15");
    expect(host.textContent).toContain("~4:10");
    expect(host.textContent).toContain("Charon está lendo ao vivo · gerando");
    expect(host.querySelector<HTMLElement>('[data-slot="gemini-progress"]')!.style.width).toBe("30%");
    expect(host.querySelector<HTMLElement>('[data-slot="gemini-buffered"]')!.style.width).toBe("60%");
    expect(button("Baixar MP3 após a geração completa")!.disabled).toBe(true);
  });

  it("começa a leitura ao vivo com o texto da mensagem e cala os outros motores", async () => {
    await openLive({ status: "idle", isActive: false, generating: false, currentTime: 0, duration: 0, bufferedTime: 0 });
    expect(host.textContent).toContain("Pronto para ler ao vivo");
    await click("Tocar");
    expect(live.start).toHaveBeenCalledWith({ text: "Texto para leitura." });
    expect(assistantTts.stop).toHaveBeenCalled();
    expect(geminiTts.stop).toHaveBeenCalled();
    expect(geminiTts.start).not.toHaveBeenCalled();
  });

  it("pausa, para a escuta sem descartar, avança e volta", async () => {
    await openLive();
    await click("Pausar");
    expect(live.toggle).toHaveBeenCalledOnce();
    await click("Parar");
    expect(live.stopPlayback).toHaveBeenCalledOnce();
    expect(live.stop).not.toHaveBeenCalled();
    await click("Avançar 15s");
    await click("Voltar 15s");
    expect(live.seekBy.mock.calls).toEqual([[15], [-15]]);
  });

  it("libera salvar o MP3 quando a geração termina", async () => {
    await openLive({ status: "paused", isActive: false, canResume: true, generating: false, durationEstimated: false, canDownload: true, audioUrl: "/api/x" });
    expect(host.textContent).toContain("Leitura pausada");
    expect(host.textContent).not.toContain("gerando");
    expect(host.textContent).toContain("4:10");
    expect(host.textContent).not.toContain("~4:10");
    await click("Baixar áudio Gemini Live MP3");
    expect(live.downloadAudio).toHaveBeenCalledOnce();
  });

  it("avisa quando a fala pode ter se afastado do texto e quando a geração quebra", async () => {
    await openLive();
    expect(host.textContent).not.toContain("diferente do texto");
    await openLive({ drift: true, generating: false });
    expect(host.textContent).toContain("Charon está lendo ao vivo · a fala pode ter saído diferente do texto");

    await openLive({ generating: false, generationError: "A sessão do Gemini Live caiu no meio da leitura." });
    expect(host.textContent).toContain("Geração interrompida · A sessão do Gemini Live caiu no meio da leitura.");
  });

  it("cancela a abertura, descarta ao trocar de motor e ao fechar", async () => {
    await openLive({ status: "connecting" });
    expect(host.textContent).toContain("Abrindo o Gemini Live…");
    await click("Cancelar geração");
    expect(live.stop).toHaveBeenCalledOnce();

    await click("Escolher Gemini TTS com voz Charon");
    expect(live.stop).toHaveBeenCalledTimes(2);
    await click("Fechar player de áudio");
    expect(live.stop).toHaveBeenCalledTimes(3);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("some junto com o Gemini TTS onde ele não é oferecido", async () => {
    await openLive({}, { allowGeminiTts: false });
    expect(button("Escolher Gemini Live com voz Charon")).toBeNull();
  });
});
