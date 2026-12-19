/**
 * Particionamento incremental de Markdown em blocos top-level estáveis + bloco
 * ativo em escrita, e auto-fechamento leve de sintaxe inline durante streaming.
 *
 * Mantém blocos já concluídos imutáveis e evita piscadas de
 * delimitadores crus (`**negrito`, `` `código ``, `$x^2`) enquanto o modelo
 * ainda escreve o trecho final.
 */

export interface SplitMarkdownResult {
  stableBlocks: string[];
  activeBlock: string;
}

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;
const TABLE_LINE_RE = /^\s*\|/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

/**
 * Divide um documento Markdown em blocos top-level (separados por linhas em
 * branco fora de cercas de código, blocos `$$` e tabelas). Todos os blocos
 * antes do último são considerados estáveis durante o streaming.
 */
export function splitMarkdownBlocks(markdown: string): SplitMarkdownResult {
  if (!markdown) {
    return { stableBlocks: [], activeBlock: "" };
  }

  const lines = markdown.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let activeFence: { char: string; length: number } | null = null;
  let inDisplayMath = false;

  const flush = () => {
    if (current.length > 0) {
      const joined = current.join("\n");
      if (joined.trim().length > 0) {
        blocks.push(joined);
      }
      current = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (activeFence) {
      current.push(line);
      const closeMatch = line.match(FENCE_RE);
      if (
        closeMatch &&
        closeMatch[1][0] === activeFence.char &&
        closeMatch[1].length >= activeFence.length &&
        trimmed.slice(closeMatch[1].length).trim() === ""
      ) {
        activeFence = null;
      }
      continue;
    }

    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      if (current.length > 0 && current[current.length - 1].trim() === "") {
        flush();
      }
      activeFence = { char: fenceMatch[1][0], length: fenceMatch[1].length };
      current.push(line);
      continue;
    }

    if (trimmed === "$$") {
      inDisplayMath = !inDisplayMath;
      current.push(line);
      continue;
    }

    if (inDisplayMath) {
      current.push(line);
      continue;
    }

    if (trimmed === "") {
      // Linha em branco fora de cercas/math encerra o bloco atual.
      flush();
      continue;
    }

    // Evita separar cabeçalho e linhas de uma tabela GFM que não têm linha em branco.
    if (
      current.length > 0 &&
      (TABLE_LINE_RE.test(line) || TABLE_SEP_RE.test(line))
    ) {
      current.push(line);
      continue;
    }

    current.push(line);
  }

  flush();

  if (blocks.length === 0) {
    return { stableBlocks: [], activeBlock: "" };
  }

  return {
    stableBlocks: blocks.slice(0, -1),
    activeBlock: blocks[blocks.length - 1],
  };
}

// Uma instância por resposta. Depois de uma linha em branco fora de cercas,
// a fronteira anterior ao bloco ativo pode ser reutilizada nos próximos deltas.
// Correções retroativas (p.ex. citações) invalidam o prefixo inteiro.
export function createBlockIndex() {
  let prefix = "";
  let stableBlocks: string[] = [];
  return (source: string): SplitMarkdownResult => {
    if (!source.startsWith(prefix)) {
      prefix = "";
      stableBlocks = [];
    }
    const tail = splitMarkdownBlocks(source.slice(prefix.length));
    if (tail.stableBlocks.length) {
      stableBlocks = stableBlocks.concat(tail.stableBlocks);
      // A fonte já está normalizada, sem quebras nem espaços no fim.
      prefix = source.slice(0, source.length - tail.activeBlock.length);
    }
    return { stableBlocks, activeBlock: tail.activeBlock };
  };
}

/**
 * Segura a última palavra/linha incompleta enquanto o stream está aberto,
 * impedindo que palavras cortadas, meias linhas de tabela ou cercas abertas
 * apareçam quebradas.
 */
export function holdIncompleteTail(content: string): string {
  if (!content) return "";
  const line = content.lastIndexOf("\n") + 1;
  const openFenceCount = content.match(/^ {0,3}(?:`{3,}|~{3,})/gm)?.length ?? 0;

  if (
    line < content.length &&
    (TABLE_LINE_RE.test(content.slice(line)) ||
      /(?:^|\n) *\|? *:?-{3,}:? *\|[^\n]*\n(?:[^\n]+\n)*[^\n]*$/.test(content) ||
      openFenceCount % 2 === 1)
  ) {
    return content.slice(0, line);
  }

  let end = content.length;
  while (end > 0 && !/\s/u.test(content[end - 1])) end--;
  return content.slice(0, end);
}

/**
 * Fecha delimitadores inline abertos no último bloco durante o streaming
 * (`**`, `*`, `~~`, `` ` ``, `$` inline) sem tocar em blocos de código cercados.
 */
export function remendInlineMarkdown(block: string): string {
  if (!block) return "";
  // Não interfere se o bloco contém cerca de código aberta ou tabela.
  const fenceCount = block.match(/^ {0,3}(?:`{3,}|~{3,})/gm)?.length ?? 0;
  if (fenceCount > 0 || TABLE_LINE_RE.test(block)) {
    return block;
  }

  let out = block;

  // 1. Inline code (`...`)
  const backticks = out.match(/(?<!`)`(?!`)/g)?.length ?? 0;
  if (backticks % 2 === 1) {
    return `${out}\``;
  }

  // 2. Negrito (**...**)
  const boldMarkers = out.match(/\*\*/g)?.length ?? 0;
  if (boldMarkers % 2 === 1) {
    // Só fecha se há texto após o último **
    if (!/\*\*\s*$/.test(out)) {
      out = `${out}**`;
    }
  }

  // 3. Tachado (~~...~~)
  const strikeMarkers = out.match(/~~/g)?.length ?? 0;
  if (strikeMarkers % 2 === 1 && !/~~\s*$/.test(out)) {
    out = `${out}~~`;
  }

  // 4. Itálico simples (*...*) ignorando ** e marcadores de lista no início da linha
  const withoutBoldAndList = out
    .replace(/\*\*/g, "")
    .replace(/(^|\n)[ \t]*\*(?=\s)/g, "$1");
  const italicMarkers = withoutBoldAndList.match(/\*/g)?.length ?? 0;
  if (italicMarkers % 2 === 1 && !/\*\s*$/.test(out)) {
    out = `${out}*`;
  }

  // 5. LaTeX inline ($...$) evitando valores monetários ($100) e display math ($$)
  const withoutDisplayMath = out.replace(/\$\$/g, "");
  const inlineMathOpen = withoutDisplayMath.match(/(?<!\\)\$(?!\s|\d)/g)?.length ?? 0;
  const inlineMathAll = withoutDisplayMath.match(/(?<!\\)\$/g)?.length ?? 0;
  if (inlineMathOpen > 0 && inlineMathAll % 2 === 1 && !/\$\s*$/.test(out)) {
    out = `${out}$`;
  }

  return out;
}
