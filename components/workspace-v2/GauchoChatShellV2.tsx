"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ChatRecoveryState } from "@/components/chat/ChatRecoveryState";
import { SplashScreen } from "@/components/ui/splash-screen";
import { SettingsDrawer } from "@/components/settings/SettingsDrawer";
import { SoundCasePanel } from "@/components/soundcase/SoundCasePanel";
import { SoundCaseRealtimeBar } from "@/components/soundcase/SoundCaseRealtimeBar";
import { SoundCaseRealtimeProvider } from "@/components/soundcase/SoundCaseRealtimeProvider";
import { ChatCanvasV2 } from "@/components/workspace-v2/ChatCanvasV2";
import { CommandComposerContainerV2 } from "@/components/workspace-v2/CommandComposerContainerV2";
import { ContextPanelV2 } from "@/components/workspace-v2/ContextPanelV2";
import { ConversationRailV2 } from "@/components/workspace-v2/ConversationRailV2";
import { WorkspaceFrameV2 } from "@/components/workspace-v2/WorkspaceLayoutV2";
import { ExportDropdown } from "@/components/workspace-v2/ExportDropdown";
import { getReasoningLabel } from "@/lib/models/modelConfig";
import type { Conversation } from "@/types";
import { useDraftField } from "@/stores/composerDrafts";
import { useChat } from "@/hooks/useChat";
import { NotesProvider } from "@/components/workspace-v2/NotesProvider";
import { SelectionToolbar } from "@/components/chat/SelectionToolbar";
import { useTextSelection } from "@/hooks/useTextSelection";
import { CommandPaletteProvider } from "@/components/command/CommandPaletteProvider";
import { CommandPalette } from "@/components/command/CommandPalette";
import { useConversations } from "@/hooks/useConversations";
import { useComponentPreloader } from "@/lib/performance/lazy";
import { getChatModel } from "@/lib/models/chatModelCatalog";
import { useChatModelCatalog } from "@/hooks/useChatModelCatalog";
import { useChatStore } from "@/stores/chatStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useUIStore } from "@/stores/uiStore";
import { toast } from "sonner";
import {
  CONTEXT_SIDEBAR_BREAKPOINT,
  MOBILE_MEDIA_QUERY,
} from "@/lib/layout/breakpoints";

export function GauchoChatShellV2() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const openSidebar = useCallback(() => setMobileSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setMobileSidebarOpen(false), []);
  const [responseMode, setResponseMode] = useDraftField("mode");
  const isHydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );
  const showSplash =
    isHydrated &&
    !splashDismissed &&
    !window.sessionStorage.getItem("gpt-splash-shown");

  useComponentPreloader();
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const messages = useChatStore((state) => state.messages);
  const isStreaming = useChatStore((state) => state.isStreaming);
  const setActiveConversationId = useChatStore((state) => state.setActiveConversationId);
  const { conversations, createConversation } = useConversations();
  const parameters = useSettingsStore((state) => state.parameters);
  const chatModelCatalog = useSettingsStore((state) => state.chatModelCatalog);
  useChatModelCatalog();
  const contextPanelOpen = useUIStore((state) => state.contextPanelOpen);
  const setContextPanelOpen = useUIStore((state) => state.setContextPanelOpen);
  const closeContextPanel = useUIStore((state) => state.closeContextPanel);
  const closeMobileContextPanel = useCallback(() => {
    // Trocar/criar conversa fecha a gaveta, preservando a lateral desktop aberta.
    if (window.matchMedia(`(min-width: ${CONTEXT_SIDEBAR_BREAKPOINT}px)`).matches && !window.matchMedia(MOBILE_MEDIA_QUERY).matches) return;
    closeContextPanel();
  }, [closeContextPanel]);
  const textSelection = useTextSelection();
  const {
    messages: chatMessages,
    isLoading: isChatLoading,
    waitingToSend,
    retryHistory,
    regeneratingMessageId,
    error: composerError,
    recoveryError,
    isRecovering,
    reloadConversations,
    sendMessage,
    editAndResend,
    deleteMessage,
    stopGeneration,
  } = useChat();

  const activeConversation = useMemo(() => {
    if (!activeConversationId) return null;
    const conversation = conversations.find((item) => item.id === activeConversationId);
    return conversation
      ? { ...conversation, messages }
      : {
          id: activeConversationId,
          title: "Workspace",
          messages,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
  }, [activeConversationId, conversations, messages]);

  const currentModel = getChatModel(parameters.model, chatModelCatalog);
  const reasoningLabel = currentModel?.capabilities.includes("reasoning")
    ? getReasoningLabel(parameters.reasoningEffort)
    : "";
  const artifactCount = chatMessages.filter((m) => m.artifact).length;
  const recentConversations = useMemo<
    Pick<Conversation, "id" | "title" | "updatedAt">[]
  >(
    () =>
      [...conversations]
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 4)
        .map(({ id, title, updatedAt }) => ({ id, title, updatedAt })),
    [conversations]
  );
  const shouldShowRecoveryState =
    Boolean(recoveryError) || isRecovering || !activeConversationId;
  const handleSplashComplete = useCallback(() => {
    sessionStorage.setItem("gpt-splash-shown", "1");
    setSplashDismissed(true);
  }, []);

  useEffect(() => {
    const handler = () => setSettingsOpen(true);
    window.addEventListener("gaucho:open-settings", handler);
    return () => window.removeEventListener("gaucho:open-settings", handler);
  }, []);

  const handleNewConversation = useCallback(async () => {
    if (isStreaming) {
      toast.info("Aguarde a resposta terminar para abrir uma nova conversa.");
      return;
    }

    try {
      const id = await createConversation("Nova conversa");
      setActiveConversationId(id);
      setMobileSidebarOpen(false);
      closeMobileContextPanel();
    } catch (creationError) {
      console.error("[GauchoChatShellV2] Falha ao criar conversa:", creationError);
      toast.error("Nao consegui abrir uma nova conversa agora.");
    }
  }, [closeMobileContextPanel, createConversation, isStreaming, setActiveConversationId]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (id === activeConversationId) {
        setMobileSidebarOpen(false);
        return;
      }
      if (isStreaming) {
        toast.info("Aguarde a resposta terminar para trocar de conversa.");
        return;
      }
      setActiveConversationId(id);
      setMobileSidebarOpen(false);
      closeMobileContextPanel();
    },
    [activeConversationId, closeMobileContextPanel, isStreaming, setActiveConversationId]
  );

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <CommandPaletteProvider
        onNewConversation={() => void handleNewConversation()}
        onOpenSettings={openSettings}
      >
      <NotesProvider>
      <div>
        <WorkspaceFrameV2
          activeConversationTitle={activeConversation?.title || "Workspace"}
          currentModelName={currentModel?.name || parameters.model}
          onNewConversation={() => void handleNewConversation()}
          activeResponseMode={responseMode}
          reasoningLabel={reasoningLabel}
          artifactCount={artifactCount}
          mobileSidebarOpen={mobileSidebarOpen}
          onMobileSidebarOpenChange={setMobileSidebarOpen}
          sidebar={<ConversationRailV2 onOpenSettings={openSettings} />}
          tabletSidebar={
            <ConversationRailV2
              compact
              onOpenSettings={openSettings}
              onClose={openSidebar}
            />
          }
          mobileSidebar={
            <ConversationRailV2
              onOpenSettings={openSettings}
              onClose={closeSidebar}
            />}
          chat={
            shouldShowRecoveryState ? (
              <ChatRecoveryState
                error={recoveryError}
                isRecovering={isRecovering}
                onRetry={() => {
                  void reloadConversations();
                }}
              />
            ) : (
              <ChatCanvasV2
                messages={chatMessages}
                isLoading={isChatLoading}
                regeneratingMessageId={regeneratingMessageId}
                editAndResend={editAndResend}
                deleteMessage={deleteMessage}
                recentConversations={recentConversations}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onOpenConversations={openSidebar}
              />
            )
          }
          composer={
            shouldShowRecoveryState ? null : (
              <CommandComposerContainerV2
                key={activeConversationId}
                sendMessage={sendMessage}
                stopGeneration={stopGeneration}
                isLoading={isChatLoading || waitingToSend}
                waitingToSend={waitingToSend}
                retryHistory={retryHistory}
                error={composerError}
                responseMode={responseMode}
                onResponseModeChange={setResponseMode}
              />
            )
          }
          contextPanel={<ContextPanelV2 />}
          mobileContextPanel={<ContextPanelV2 />}
          mobileContextOpen={contextPanelOpen}
          onMobileContextOpenChange={setContextPanelOpen}
          onOpenSettings={openSettings}
          exportControl={<ExportDropdown />}
        />
      </div>
        <SelectionToolbar selection={textSelection} />
      </NotesProvider>
      <SettingsDrawer isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <SoundCaseRealtimeProvider>
        <SoundCasePanel />
        <SoundCaseRealtimeBar />
      </SoundCaseRealtimeProvider>
      <CommandPalette />
      </CommandPaletteProvider>
    </>
  );
}
