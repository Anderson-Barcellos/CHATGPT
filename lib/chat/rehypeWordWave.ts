import type { Element, Root, RootContent } from "hast";

function wrap(
  tagName: string,
  start: number,
  end: number,
  structural: boolean,
  child: Element
): Element {
  return {
    type: "element",
    tagName,
    properties: { start, end, ...(structural ? { structural: true } : {}) },
    children: [child],
  };
}

// Marca a árvore já processada por GFM e KaTeX. Os componentes de controle
// não criam nós no DOM para prosa, e adicionam `end` + `structural` para
// assinaturas isoladas por intervalo na WaveStore e entrada suave de blocos.
export function rehypeWordWave() {
  return (tree: Root) => {
    let total = 0;

    function mark(node: RootContent, parent: string): RootContent {
      const start = total;
      if (node.type === "text") {
        const matches = Array.from(node.value.matchAll(/\S+/gu));
        if (!matches.length) return node;
        total += matches.length;
        return {
          type: "element",
          tagName: "wave-text",
          properties: { start, end: total },
          data: {
            words: matches.map((match) => [
              match.index,
              match.index + match[0].length,
            ]),
          },
          children: [node],
        } as Element;
      }
      if (node.type !== "element") return node;
      const tag = node.tagName;
      const classes = node.properties.className;
      let structural = false;

      if (tag === "code" && parent === "pre") {
        const text = node.children[0];
        const value = text?.type === "text" ? text.value : "";
        total += Math.max(1, value.replace(/\n$/, "").split("\n").length);
        node.tagName = "wave-code";
        node.properties.start = start;
        node.properties.end = total;
        structural = true;
      } else if (
        tag === "tr" ||
        tag === "code" ||
        tag === "img" ||
        tag === "hr" ||
        (Array.isArray(classes) &&
          classes.some((name) => name === "katex" || name === "katex-display"))
      ) {
        total++;
        structural = true;
      } else {
        node.children = node.children.map(
          (child) => mark(child, tag) as typeof child
        );
      }
      return wrap("wave-group", start, total, structural, node);
    }

    const children = tree.children.map((node) => mark(node, "root"));
    tree.children = [
      {
        type: "element",
        tagName: "wave-body",
        properties: { total },
        children,
      } as Element,
    ];
  };
}
