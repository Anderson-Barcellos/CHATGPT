// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ChatContainer } from "./ChatContainer";

vi.mock("./MessageBubble", () => ({ MessageBubble: () => <p>Resposta em andamento</p> }));

it("suspende o acompanhamento ao subir, inclusive com quadro pendente, e retoma ao voltar", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  let resize: () => void = () => { throw new Error("Observador ausente"); };
  vi.stubGlobal("ResizeObserver", class {
    constructor(private callback: () => void) {}
    observe(target: Element) {
      if (target.matches(".gc-chat-thread")) resize = this.callback;
    }
    unobserve() {}
    disconnect() {}
  });
  const host = document.createElement("div");
  const root = createRoot(host);
  const tick = () => act(() => { vi.advanceTimersByTime(32); });
  try {
    act(() => root.render(
      <ChatContainer
        messages={[{ id: "a", role: "assistant", timestamp: new Date(), content: "Texto" }]}
        isLoading={false}
        editAndResend={async () => undefined}
        deleteMessage={async () => undefined}
        activeConversationId="onda"
        recentConversations={[]}
        onSelectConversation={() => undefined}
        onOpenConversations={() => undefined}
      />
    ));
    const view = host.querySelector<HTMLElement>("[data-radix-scroll-area-viewport]")!;
    let height = 1000;
    let top = 0;
    Object.defineProperties(view, {
      clientHeight: { value: 300 },
      scrollHeight: { get: () => height },
      scrollTop: { get: () => top, set: value => { top = Math.min(value, height - 300); } },
    });
    const scroll = (y: number) => act(() => {
      view.scrollTop = y;
      view.dispatchEvent(new Event("scroll"));
    });
    tick();
    expect(top).toBe(700);
    scroll(700);
    // O indicador desaparece, o navegador limita o scrollTop ao novo fim.
    // Antes do evento scroll, a onda acrescenta mais de uma linha.
    height = 940;
    view.scrollTop = 700;
    expect(top).toBe(640);
    act(resize);
    height = 1060;
    scroll(640);
    act(resize);
    tick();
    expect(top).toBe(760);
    scroll(760);
    height = 1000;
    scroll(700);
    height += 100;
    act(resize);
    scroll(190);
    tick();
    expect(top).toBe(190);
    height += 120;
    act(resize);
    tick();
    expect(top).toBe(190);
    expect(host.textContent).toContain("Ir para mensagens mais recentes");
    scroll(920);
    height += 150;
    act(resize);
    tick();
    expect(top).toBe(1070);
    // Uma rajada de vários parágrafos entre pinturas não pode deixar a
    // última linha legível fora da área de acompanhamento.
    host.querySelector(".gc-chat-thread p")!.setAttribute("data-streaming", "");
    height += 230;
    act(resize);
    act(() => { vi.advanceTimersByTime(16); });
    expect(height - view.clientHeight - top).toBeLessThanOrEqual(80);
    expect(top).toBeLessThan(1300);
    scroll(650);
    tick();
    expect(top).toBe(650);
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
