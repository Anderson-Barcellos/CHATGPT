// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConversationRailV2 } from "@/components/workspace-v2/ConversationRailV2";
import { useChatStore } from "@/stores/chatStore";

const conversation = {
  id: "active-conversation",
  title: "Conversa ativa",
  messages: [],
  createdAt: new Date("2026-09-11T12:00:00.000Z"),
  updatedAt: new Date("2026-09-11T12:00:00.000Z"),
};

vi.mock("@/hooks/useConversations", () => ({
  useConversations: () => ({
    conversations: [conversation],
    isLoading: false,
    error: null,
    createConversation: vi.fn(),
    deleteConversation: vi.fn(),
  }),
}));

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes("767px"),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
  useChatStore.setState({ activeConversationId: conversation.id, isStreaming: false });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.removeItem("gaucho-pinned-conversations");
  container.remove();
});

describe("ConversationRailV2 mobile navigation", () => {
  it("seleciona a fixada pelo trilho sem abrir a gaveta de conversas", async () => {
    localStorage.setItem("gaucho-pinned-conversations", JSON.stringify([conversation.id]));
    useChatStore.setState({ activeConversationId: "outra" });
    const expand = vi.fn();
    await act(async () => root.render(<ConversationRailV2 compact onOpenSettings={() => undefined} onClose={expand} />));
    const shortcut = container.querySelector<HTMLButtonElement>(`button[title="${conversation.title}"]`)!;
    await act(async () => shortcut.click());
    expect(useChatStore.getState().activeConversationId).toBe(conversation.id);
    expect(expand).not.toHaveBeenCalled();
    expect(shortcut.getAttribute("aria-label")).toContain(conversation.title);
  });
  it("nomeia os controles de nova conversa e opções de cada conversa", async () => {
    await act(async () => root.render(<ConversationRailV2 onOpenSettings={() => undefined} />));
    expect(container.querySelector('button[aria-label="Nova conversa"]')).not.toBeNull();
    expect(container.querySelector('button[aria-haspopup="menu"]')?.getAttribute("aria-label")).toContain(conversation.title);
  });
  it("retira Descobrir do rail compacto e preserva os outros produtos", async () => {
    const expandConversations = vi.fn();
    await act(async () => root.render(<ConversationRailV2 compact onOpenSettings={() => undefined} onClose={expandConversations} />));
    expect(container.querySelector('a[href="/discover"]')).toBeNull();
    expect(container.querySelector('a[href="/studio"]')).not.toBeNull();
    expect(container.querySelector('a[href="/soundcase"]')).not.toBeNull();
    expect(expandConversations).not.toHaveBeenCalled();
  });
  it("retira Descobrir do rail completo sem alterar a conversa em streaming", async () => {
    useChatStore.setState({ isStreaming: true });
    const onClose = vi.fn();
    await act(async () => root.render(<ConversationRailV2 onOpenSettings={() => undefined} onClose={onClose} />));
    expect(container.querySelector('a[href="/discover"]')).toBeNull();
    expect(useChatStore.getState().activeConversationId).toBe(conversation.id);
    expect(useChatStore.getState().isStreaming).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });
  it("closes the rail when the active conversation is selected again", async () => {
    const onClose = vi.fn();
    await act(async () => {
      root.render(<ConversationRailV2 onOpenSettings={() => undefined} onClose={onClose} />);
    });

    const button = Array.from(container.querySelectorAll("button")).find((candidate) =>
      candidate.textContent?.includes(conversation.title)
    );
    expect(button).toBeDefined();

    await act(async () => button!.click());

    expect(onClose).toHaveBeenCalledOnce();
  });
});
