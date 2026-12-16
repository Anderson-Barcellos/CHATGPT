// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommandComposerContainerV2 } from "@/components/workspace-v2/CommandComposerContainerV2";
import { useSettingsStore } from "@/stores/settingsStore";
import { useChatStore } from "@/stores/chatStore";
import type { SendMessageOptions } from "@/types";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));

let root: Root | null = null;
let container: HTMLDivElement | null = null;

async function settle(ms = 5) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  if (typeof window.matchMedia !== "function") {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList;
  }
  container = document.createElement("div");
  // O jsdom não implementa rolagem física ao focar o campo após enviar.
  if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = vi.fn();
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root?.unmount();
  });
  container?.remove();
  useChatStore.setState({ activeConversationId: null });
  root = null;
  container = null;
});

describe("CommandComposerContainerV2 quick actions", () => {
  async function openDraft(id: string, sendMessage: (content: string, options?: SendMessageOptions) => Promise<boolean>) {
    await act(async () => {
      useChatStore.setState({ activeConversationId: id });
      root!.render(createElement(CommandComposerContainerV2, {
        key: id, sendMessage, stopGeneration: () => undefined, isLoading: false, error: null,
      }));
    });
  }

  async function compose() {
    const input = container!.querySelector("textarea")!;
    const picker = container!.querySelector('input[type=file]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(input, "Outro assunto");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      Object.defineProperty(picker, "files", { value: [new File(["conteúdo isolado"], "nota.txt", { type: "text/plain" })] });
      picker.dispatchEvent(new Event("change", { bubbles: true }));
      window.dispatchEvent(new CustomEvent("gaucho:set-response-mode", { detail: { mode: "document" } }));
    });
    await settle(40);
    expect(container!.textContent).toContain("nota.txt");
    expect(input.value).toBe("Outro assunto");
    expect(input.placeholder).toContain("documento");
  }

  it.each(["Continue.", "Encurte a resposta acima."])("isola %s do texto, modo e arquivo pendentes", async (text) => {
    const sent: Array<[string, SendMessageOptions?]> = [];
    await openDraft(text, async (content, options) => { sent.push([content, options]); return true; });
    await compose();
    await act(async () => { window.dispatchEvent(new CustomEvent("gaucho:send-message", { detail: { text } })); });
    expect(sent.map(([content, options]) => [content, options?.responseMode ?? "default", options?.attachments ?? []]))
      .toEqual([[text, "default", []]]);
    expect(container!.querySelector("textarea")!.value).toBe("Outro assunto");
    expect(container!.querySelector("textarea")!.placeholder).toContain("documento");
    expect(container!.textContent).toContain("nota.txt");
  });

  it("guarda rascunhos por conversa e só os limpa no envio aceito da própria conversa", async () => {
    let accepted = false;
    const send = async () => accepted;
    await openDraft("a", send);
    await compose();
    await openDraft("b", send);
    expect(container!.querySelector("textarea")!.value).toBe("");
    expect(container!.textContent).not.toContain("nota.txt");
    await openDraft("a", send);
    const input = container!.querySelector("textarea")!;
    expect(input.value).toBe("Outro assunto");
    expect(input.placeholder).toContain("documento");
    const submit = container!.querySelector<HTMLButtonElement>('button[aria-label="Enviar mensagem"]')!;
    await act(async () => submit.click());
    expect(input.value).toBe("Outro assunto");
    expect(container!.textContent).toContain("nota.txt");
    accepted = true;
    await act(async () => submit.click());
    await openDraft("b", send);
    await openDraft("a", send);
    expect(container!.querySelector("textarea")!.value).toBe("");
    expect(container!.textContent).not.toContain("nota.txt");
  });

  it("lista Claude no seletor aberto, sem Astra ou Gemini, e mantém anexos de imagem", async () => {
    await act(async () => {
      root!.render(
        createElement(CommandComposerContainerV2, {
          sendMessage: async () => false,
          stopGeneration: () => undefined,
          isLoading: false,
          error: null,
        })
      );
    });

    const modelTrigger = container!.querySelector<HTMLButtonElement>(
      '[aria-label="Selecionar modelo"]'
    );
    expect(modelTrigger).not.toBeNull();

    await act(async () => {
      modelTrigger!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      modelTrigger!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await settle();

    expect(document.body.textContent).toContain("Claude Sonnet 5.5");
    expect(document.body.textContent).toContain("Claude Opus 5.5");
    expect(document.body.textContent).not.toContain("GPT-6 Astra");
    expect(document.body.textContent).not.toContain("Gemini 3.8 Flash");
    expect(container!.querySelector('input[type="file"]')?.getAttribute("accept")).toContain(
      "image/jpeg"
    );
  });

  it("mostra Luna medium no Documento com Claude sem alterar a preferência salva", async () => {
    useSettingsStore.getState().updateParameters({
      model: "claude-sonnet-5-5",
      reasoningEffort: "high",
    });

    await act(async () => {
      root!.render(
        createElement(CommandComposerContainerV2, {
          sendMessage: async () => false,
          stopGeneration: () => undefined,
          isLoading: false,
          error: null,
          responseMode: "document",
        })
      );
    });

    const modelTrigger = container!.querySelector<HTMLButtonElement>(
      '[aria-label="Selecionar modelo"]'
    );
    const reasoningTrigger = container!.querySelector<HTMLButtonElement>(
      '[aria-label="Ajustar nível de raciocínio"]'
    );

    expect(modelTrigger?.textContent).toContain("GPT-6 Luna");
    expect(modelTrigger?.getAttribute("title")).toContain(
      "Documento usa GPT-6 Luna com Raciocínio médio."
    );
    expect(reasoningTrigger?.hasAttribute("disabled")).toBe(true);
    expect(useSettingsStore.getState().parameters).toMatchObject({
      model: "claude-sonnet-5-5",
      reasoningEffort: "high",
    });
  });

  it("sends the quick-action text through the current sendMessage (B3)", async () => {
    const sendMessage = vi.fn<(content: string, options?: SendMessageOptions) => Promise<boolean>>().mockResolvedValue(true);
    await act(async () => {
      root!.render(
        createElement(CommandComposerContainerV2, {
          sendMessage,
          stopGeneration: () => undefined,
          isLoading: false,
          error: null,
        })
      );
    });
    await settle();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("gaucho:send-message", { detail: { text: "Continue." } })
      );
    });
    await settle(20);

    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(sendMessage).toHaveBeenCalledWith("Continue.", { responseMode: "default" });
  });
});
