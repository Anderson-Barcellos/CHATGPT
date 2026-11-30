import { describe, expect, it, vi } from "vitest";
import { primeBrowserAudio } from "./browserAudio";

describe("primeBrowserAudio", () => {
  it("conserva a fonte da leitura mesmo que currentSrc ainda aponte para o áudio inicial", async () => {
    const audio = {
      src: "",
      currentSrc: "",
      srcObject: null,
      setAttribute: vi.fn(),
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      removeAttribute: vi.fn(),
      load: vi.fn(),
    };
    const unlocked = { current: false };

    primeBrowserAudio(audio as unknown as HTMLAudioElement, unlocked);
    expect(audio.src).toMatch(/^data:audio\/wav/);
    audio.currentSrc = audio.src;
    audio.src = "https://example.test/chat/api/tts/gemini/live/leitura";
    await Promise.resolve();

    expect(unlocked.current).toBe(true);
    expect(audio.pause).not.toHaveBeenCalled();
    expect(audio.removeAttribute).not.toHaveBeenCalled();
    expect(audio.load).not.toHaveBeenCalled();
  });
});
