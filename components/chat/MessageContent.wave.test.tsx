// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { MessageStreamStatus } from "@/types";
import { MessageContent } from "./MessageContent";

vi.mock("@/hooks/useArtifactSessionPersistence", () => ({
  useArtifactSessionPersistence: () => async () => undefined,
}));

let root: Root;
let host: HTMLDivElement;
let reduce: boolean;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  reduce = false;
  vi.stubGlobal("matchMedia", () => ({
    matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
  host = document.createElement("div");
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function show(content: string, streamStatus: MessageStreamStatus = "streaming", id = "wave") {
  act(() => root.render(<MessageContent message={{
    id, content, role: "assistant", timestamp: new Date(0), streamStatus,
  }} />));
}
function tick(ms: number) {
  act(() => { vi.advanceTimersByTime(ms); });
}
const text = () => host.querySelector('[aria-live="polite"]')?.textContent;
const words = (count: number) => Array.from({ length: count }, (_, i) => `termo${i}`).join(" ");

it("sobrepõe a prosa pela duração do vídeo e resolve referências entre blocos", () => {
  show("");
  show("Veja [o guia][fonte] agora.\n\n[fonte]: https://example.org", "completed");
  tick(360);
  expect.soft(host.querySelectorAll("[data-wave-word]").length).toBeGreaterThanOrEqual(3);
  tick(1100);
  expect(host.querySelector("a")?.getAttribute("href")).toBe("https://example.org");
  expect(text()?.trim()).toBe("Veja o guia agora.");
});

it("reúne fragmentos, sobrepõe palavras inteiras e mantém a animação já iniciada", () => {
  show("Gaú");
  tick(100);
  expect(text()).toBe("");
  show("Gaúcho **da** fronteira, 🧉 ");
  tick(65);
  expect(text()?.trim()).toBe("Gaúcho da");
  const first = host.querySelector("[data-wave-word]");
  expect(first?.textContent).toBe("Gaúcho");
  expect(host.querySelector("strong")?.textContent).toBe("da");
  show("Gaúcho **da** fronteira, 🧉 tchê!");
  tick(100);
  expect(host.querySelector("[data-wave-word]")).toBe(first);
  expect(host.querySelector("[data-streaming-cursor]")).toBeNull();
  tick(500);
  expect(host.querySelector("[data-wave-word]")).toBe(first);
  tick(400);
  expect(text()?.trim()).toBe("Gaúcho da fronteira, 🧉");
  expect(host.querySelector("[data-wave-word]")).toBeNull();
  show("Gaúcho **da** fronteira, 🧉 tchê!", "completed");
  tick(400);
  expect(host.querySelector("[data-wave-word]")?.textContent).toBe("tchê!");
  tick(480);
  expect(text()).toBe("Gaúcho da fronteira, 🧉 tchê!");
  expect(host.querySelector("[data-streaming]")).toBeNull();
});

it.each([100, 500])("distribui %i palavras e desacelera no fim sem despejar a fila", (count) => {
  show("");
  show(words(count), "completed");
  const times: number[] = [];
  for (let elapsed = 16; elapsed <= 6000; elapsed += 16) {
    tick(16);
    const total = text()?.trim().split(/\s+/).filter(Boolean).length ?? 0;
    while (times.length < total) times.push(elapsed);
    if (elapsed === 2000 && count === 100) {
      expect(total).toBeGreaterThan(42);
      expect(total).toBeLessThan(56);
    }
  }
  expect(times).toHaveLength(count);
  expect(times[0]).toBeLessThanOrEqual(32);
  expect(times[count - 1]).toBeGreaterThan(count === 100 ? 3800 : 5200);
  expect(times[count - 1] - times[count - 4]).toBeGreaterThan(180);
  expect(text()).toBe(words(count));
  expect(host.querySelector("[data-streaming], [data-wave-word]")).toBeNull();
});

it("preserva os instantes individuais quando um quadro entrega várias palavras", () => {
  // Um único quadro demorado, em vez das várias chamadas de 16 ms do jsdom.
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) =>
    window.setTimeout(() => fn(performance.now()), 200)
  );
  vi.stubGlobal("cancelAnimationFrame", window.clearTimeout);
  show("");
  show(words(500), "completed");
  tick(200);
  const wordsInFrame = Array.from(host.querySelectorAll<HTMLElement>("[data-wave-word]"));
  const delays = wordsInFrame.map(el => parseFloat(el.style.animationDelay));
  expect(delays.length).toBeGreaterThan(6);
  expect(delays.every((ms, i) => ms <= 0 && ms >= -220 && (!i || ms > delays[i - 1]))).toBe(true);
  tick(200);
  expect(host.querySelector("[data-wave-word]")).toBe(wordsInFrame[0]);
  tick(400);
  expect(host.querySelector("[data-wave-word]")).not.toBe(wordsInFrame[0]);
});

it("preserva a ordem entre quadros quando o navegador apresenta dois lotes juntos", () => {
  // O jsdom não tem compositor. Duas entregas ficam prontas em tempos
  // diferentes, mas o CSS de ambas só começa a rodar no mesmo instante.
  const animations = new WeakMap<HTMLElement, { startTime: number }>();
  function animationFor(element: HTMLElement) {
    if (!animations.has(element)) animations.set(element, { startTime: 205 });
    return animations.get(element)!;
  }
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "getAnimations");
  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true, value(this: HTMLElement) { return [animationFor(this)]; },
  });
  try {
    show("");
    show(words(100), "completed");
    tick(64);
    tick(128);
    const starts = Array.from(host.querySelectorAll<HTMLElement>("[data-wave-word]"), el =>
      animationFor(el).startTime + parseFloat(el.style.animationDelay)
    );
    expect(starts.length).toBeGreaterThan(3);
    for (let i = 1; i < starts.length; ++i) {
      expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(38);
      expect(starts[i] - starts[i - 1]).toBeLessThanOrEqual(45);
    }
  } finally {
    if (original) Object.defineProperty(HTMLElement.prototype, "getAnimations", original);
    else Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
  }
});

it("não corta uma linha de código, uma linha de tabela ou uma fórmula", () => {
  const markdown = "Antes\n\n```\nabc def ghi\nxyz ijk\n```\n\n| A | B |\n|---|---|\n| duas palavras | aqui |\n\n$e=mc^2$";
  show("");
  show(markdown, "completed");
  tick(20);
  expect(host.querySelector("table,pre,.katex")).toBeNull();
  for (let step = 0; step < 40; step++) {
    tick(16);
    expect(host.querySelector("pre [data-wave-word], tr [data-wave-word], .katex [data-wave-word]")).toBeNull();
    const code = host.querySelector("pre")?.textContent?.trim();
    if (code) expect(["abc def ghi", "abc def ghi\nxyz ijk"]).toContain(code);
    const line = host.querySelector("tbody tr");
    if (line) expect(line.textContent).toBe("duas palavrasaqui");
  }
  expect(host.querySelector("pre")?.textContent?.trim()).toBe("abc def ghi\nxyz ijk");
  expect(host.querySelectorAll("tr")).toHaveLength(2);
  expect(host.querySelector(".katex")).toBeTruthy();
});

it.each(["failed", "interrupted", "aborted"] as const)("libera o texto imediatamente em %s", status => {
  show(words(60));
  tick(64);
  show(words(60), status);
  expect(text()).toBe(words(60));
  expect(host.querySelector("[data-streaming], [data-wave-word]")).toBeNull();
});

it("não reanima histórico, troca de mensagem nem texto corrigido", () => {
  show(words(50));
  tick(60);
  show("Texto anterior", "completed", "old");
  expect(text()).toBe("Texto anterior");
  show("Texto revisado", "completed", "old");
  expect(text()).toBe("Texto revisado");
  show("Texto", "completed", "old");
  tick(1000);
  expect(text()).toBe("Texto");
  expect(host.querySelector("[data-wave-word]")).toBeNull();
});

it("respeita movimento reduzido inclusive com a última palavra sem espaço", () => {
  reduce = true;
  show(words(100));
  tick(16);
  expect(text()).toBe(words(100));
  expect(host.querySelector("[data-wave-word], [data-streaming-cursor]")).toBeNull();
});

it("não esconde o prefixo estável nem acumula velocidade durante pausas", () => {
  show("Início ");
  tick(800);
  show("Início da conversa com calma ");
  expect(text()?.trim()).toBe("Início");
  tick(16);
  expect(text()?.trim()).toBe("Início da");
  tick(170);
  show("Início da conversa com calma e mais algumas palavras ");
  tick(16);
  expect(text()?.trim()).toBe("Início da conversa com calma e");
});

it("espera o restante da linha de código e da linha de tabela quando o pacote acaba no meio", () => {
  show("```\ncomando completo\noutra linha par");
  tick(500);
  expect(host.querySelector("pre")?.textContent?.trim()).toBe("comando completo");
  show("| Coluna | Outra |\n|---|---|\n| valor um | valor incom", "streaming", "table");
  tick(500);
  expect(host.querySelectorAll("tbody tr")).toHaveLength(0);
  show("| Coluna | Outra |\n|---|---|\n| valor um | valor inteiro |", "completed", "table");
  tick(500);
  expect(host.querySelector("tbody tr")?.textContent).toBe("valor umvalor inteiro");
});

it("descarta o trabalho visual no fim sem manter ouvintes no histórico", () => {
  const remove = vi.spyOn(document, "removeEventListener");
  try {
    show("Fim.");
    show("Fim.", "completed");
    tick(500);
    expect(host.querySelector("[data-wave-word]")).not.toBeNull();
    tick(400);
    expect(remove).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
    show("Fim corrigido.", "completed");
    tick(32);
    expect(text()).toBe("Fim corrigido.");
    expect(host.querySelector("[data-wave-word]")).toBeNull();
  } finally {
    remove.mockRestore();
  }
});
