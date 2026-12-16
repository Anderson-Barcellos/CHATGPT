// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { GEMINI_TTS_SETTINGS_KEY, readGeminiTtsSettings } from "@/hooks/useGeminiTtsSettings";

afterEach(() => localStorage.clear());

describe("preferências salvas do Gemini TTS", () => {
  it("sem nada salvo, conta causo com a voz da fronteira", () => {
    expect(readGeminiTtsSettings()).toMatchObject({ voice: "fronteira", persona: "causo" });
  });

  it("ajuste da versão anterior mantém voz e ritmo, mas passa uma vez para o causo", () => {
    localStorage.setItem("gaucho:gemini-tts:v1", JSON.stringify({ voice: "charon", persona: "tecnica", pace: "calmo", expressiveness: "alta" }));
    expect(readGeminiTtsSettings()).toEqual({ voice: "charon", persona: "causo", pace: "calmo", expressiveness: "alta" });
  });

  it("escolha feita depois da troca fica valendo, inclusive a Fronteira Técnica", () => {
    expect(GEMINI_TTS_SETTINGS_KEY).toBe("gaucho:gemini-tts:v2");
    localStorage.setItem("gaucho:gemini-tts:v1", JSON.stringify({ persona: "causo" }));
    localStorage.setItem(GEMINI_TTS_SETTINGS_KEY, JSON.stringify({ persona: "tecnica" }));
    expect(readGeminiTtsSettings()).toMatchObject({ persona: "tecnica" });
  });
});
