import { describe, expect, it } from "vitest";
import {
  holdIncompleteTail,
  remendInlineMarkdown,
  splitMarkdownBlocks,
} from "./markdownBlockSplitter";

describe("splitMarkdownBlocks", () => {
  it("separa parágrafos em blocos estáveis + bloco ativo sem quebrar cercas de código", () => {
    const md = [
      "Primeiro parágrafo.",
      "",
      "```ts",
      "const a = 1;",
      "",
      "const b = 2;",
      "```",
      "",
      "Parágrafo final em escrita",
    ].join("\n");

    const { stableBlocks, activeBlock } = splitMarkdownBlocks(md);
    expect(stableBlocks).toEqual([
      "Primeiro parágrafo.",
      "```ts\nconst a = 1;\n\nconst b = 2;\n```",
    ]);
    expect(activeBlock).toBe("Parágrafo final em escrita");
  });

  it("mantém bloco de fórmula display $$ unido mesmo com linha em branco interna", () => {
    const md = "Intro\n\n$$\na = b\n\nc = d\n$$\n\nDepois";
    const { stableBlocks, activeBlock } = splitMarkdownBlocks(md);
    expect(stableBlocks).toEqual(["Intro", "$$\na = b\n\nc = d\n$$"]);
    expect(activeBlock).toBe("Depois");
  });
});

describe("remendInlineMarkdown", () => {
  it("fecha negrito, itálico, inline code e LaTeX inline abertos durante streaming", () => {
    expect(remendInlineMarkdown("Texto com **negrito")).toBe("Texto com **negrito**");
    expect(remendInlineMarkdown("Texto com *itálico")).toBe("Texto com *itálico*");
    expect(remendInlineMarkdown("Usando `const x")).toBe("Usando `const x`");
    expect(remendInlineMarkdown("Fórmula $e = mc^2")).toBe("Fórmula $e = mc^2$");
  });

  it("não fecha valor monetário nem bloco de código cercado", () => {
    expect(remendInlineMarkdown("O mate custa $15")).toBe("O mate custa $15");
    expect(remendInlineMarkdown("```js\nconst a = **")).toBe("```js\nconst a = **");
  });
});

describe("holdIncompleteTail", () => {
  it("segura a última palavra sem espaço e meias linhas dentro de cerca aberta", () => {
    expect(holdIncompleteTail("Gaúcho da front")).toBe("Gaúcho da ");
    expect(holdIncompleteTail("```\nlinha 1\nlinha incomp")).toBe("```\nlinha 1\n");
  });
});
