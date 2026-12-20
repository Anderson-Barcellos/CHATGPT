import { describe, expect, it } from "vitest";
import { appendChatModeInstructions } from "./chatModeInstructions";
import {
  appendDeepResearchInstructions,
  buildDeepResearchInstructions,
} from "@/lib/chat/deepResearchPrompt";

describe("buildDeepResearchInstructions", () => {
  it("descreve um único agente que apura e redige, sem subagentes nem scripts", () => {
    const prompt = buildDeepResearchInstructions("deepsearch_high");

    expect(prompt).toContain("## Deep Research — agente único");
    expect(prompt).toMatch(/quem apura não redige/i);
    expect(prompt).toMatch(/sem subagentes/i);
    expect(prompt).toMatch(/nenhum script/i);
    expect(prompt).toContain("web_search");
  });

  it("carrega as rodadas de apuração e as regras da prosa encadeada", () => {
    const prompt = buildDeepResearchInstructions("deepsearch_medium");

    for (const round of ["R1", "R2", "R3", "R4"]) {
      expect(prompt).toContain(round);
    }
    expect(prompt).toMatch(/given → new/);
    expect(prompt).toMatch(/Negrito como âncora/);
    expect(prompt).toMatch(/Fechamento que ecoa a abertura/);
    expect(prompt).toMatch(/Nunca invente/i);
    expect(prompt).toContain("## Referências");
    expect(prompt).toContain("## Nota de cobertura");
  });

  it("dimensiona o esforço pelo nível: médio mais brando, alto extenso", () => {
    const medium = buildDeepResearchInstructions("deepsearch_medium");
    const high = buildDeepResearchInstructions("deepsearch_high");

    expect(medium).toContain("Nível: Deepsearch Medium");
    expect(medium).toContain("5.000");
    expect(medium).toMatch(/5–7 seções/);
    expect(high).toContain("Nível: Deepsearch High");
    expect(high).toContain("10.000");
    expect(high).toMatch(/8–12 seções/);
    expect(high).not.toContain("Nível: Deepsearch Medium");
  });
});

describe("instruções finais da pesquisa no chat", () => {
  it.each([["deepsearch_medium", "5.000"], ["deepsearch_high", "10.000"]] as const)(
    "orienta o ensaio em %s sem inflar evidências", (mode, floor) => {
      const prompt = appendChatModeInstructions("Base", mode);
      expect(prompt).toContain(`Palavras no corpo | ${floor}`);
      expect(prompt).toContain("Prosa Cognitiva");
      expect(prompt).toMatch(/ensaio/i);
      expect(prompt).toMatch(/contrafactual/i);
      expect(prompt).toMatch(/saturação comprovada/i);
      expect(prompt).toMatch(/negrito proposicional/i);
      expect(prompt).toContain("## Referências");
      expect(prompt).toContain("## Nota de cobertura");
      expect(prompt).not.toMatch(/3\.500|8\.000|uma a três marcações/i);
    });

  it.each(["default", "quiz", "document"] as const)("não leva a regra para %s", (mode) => {
    expect(appendChatModeInstructions("Base", mode)).not.toContain("Prosa Cognitiva");
  });
});

describe("appendDeepResearchInstructions", () => {
  it("anexa o prompt de pesquisa ao system prompt sem o bloco do modo Documento", () => {
    const message = appendDeepResearchInstructions("Base do Gaúcho", "deepsearch_high");

    expect(message.startsWith("Base do Gaúcho\n\n---\n\n## Deep Research — agente único")).toBe(true);
    expect(message).toContain("## Âncora de estilo");
    expect(message).not.toContain("## Document Mode");
    expect(message).not.toContain("## Clinical Report Style");
  });
});
