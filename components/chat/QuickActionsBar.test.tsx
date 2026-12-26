// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuickActionsBar } from "@/components/chat/QuickActionsBar";

const assistantTts = {
  isOpen: false,
  status: "idle" as const,
  isPlaying: false,
  canPlay: true,
  error: null,
  clipIndex: 0,
  totalClips: 0,
  currentTime: 0,
  duration: 0,
  formattedCurrentTime: "0:00",
  formattedDuration: "0:00",
  progress: 0,
  canDownload: false,
  openAndPlay: vi.fn(),
  togglePlay: vi.fn(),
  stop: vi.fn(),
  seekBy: vi.fn(),
  downloadAudio: vi.fn(),
};

const realtimeTts = {
  status: "idle" as const,
  error: null,
  firstAudioMs: null,
  isActive: false,
  start: vi.fn(),
  stop: vi.fn(),
};

vi.mock("@/hooks/useAssistantTts", () => ({
  useAssistantTts: () => assistantTts,
}));

vi.mock("@/hooks/useRealtimeTtsLab", () => ({
  useRealtimeTtsLab: () => realtimeTts,
}));

vi.mock("@/hooks/useNotes", () => ({
  useNotes: () => ({ appendToNotes: vi.fn() }),
}));

vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: () => false,
}));

vi.mock("@/stores/uiStore", () => ({
  useUIStore: () => ({ openContextPanel: vi.fn() }),
}));

describe("QuickActionsBar audio entry point", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows one speaker entry point without a separate Realtime action", () => {
    const markup = renderToStaticMarkup(
      <QuickActionsBar
        content="Resposta pronta para leitura."
        messageId="assistant-1"
        streamStatus="completed"
        alwaysVisible
        onRegenerate={() => undefined}
      />
    );

    expect(markup.match(/title="Abrir player de áudio"/g)).toHaveLength(1);
    expect(markup).not.toContain("Testar Realtime");
    expect(markup).not.toContain("<span>Realtime</span>");
    expect(markup.match(/gc-touch-target/g)).toHaveLength(8);
    expect(markup).toContain('aria-label="Copiar"');
    expect(markup).toContain('aria-label="Regenerar"');
    expect(markup).toContain('aria-label="Citar no composer"');
  });

  it("opens the message player with both Gemini 3.8 TTS playback modes", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      await act(async () => {
        root.render(<QuickActionsBar content="Resposta pronta." messageId="assistant-1" />);
      });
      const open = container.querySelector<HTMLButtonElement>('[aria-label="Abrir player de áudio"]');
      await act(async () => open?.click());

      const engines = Array.from(
        container.querySelectorAll<HTMLButtonElement>('[aria-label="Motor de áudio"] button')
      );
      expect(engines.map((button) => button.textContent)).toEqual([
        "TTS 3.8 · Partes",
        "TTS 3.8 · Contínuo",
      ]);
      expect(engines[0].getAttribute("aria-pressed")).toBe("true");
      const profile = () => container.querySelector('[data-slot="reading-profile"]')?.textContent;
      expect(profile()).toBe("Charon da fronteira · Causo de roda de mate");
      await act(async () => engines[1].click());
      expect(engines.map((button) => button.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
      expect(profile()).toBe("Charon da fronteira · Causo de roda de mate");
      await act(async () => {
        localStorage.setItem("gaucho:gemini-tts:v2", JSON.stringify({ persona: "tecnica" }));
        window.dispatchEvent(new Event("gaucho:gemini-tts-settings"));
      });
      expect(profile()).toBe("Charon da fronteira · Fronteira Técnica");
      await act(async () => engines[0].click());
      expect(profile()).toBe("Charon da fronteira · Fronteira Técnica");
      expect(assistantTts.togglePlay).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      localStorage.removeItem("gaucho:gemini-tts:v2");
    }
  });
});
