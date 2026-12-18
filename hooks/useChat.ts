"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useChatStore } from "@/stores/chatStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useUIStore } from "@/stores/uiStore";
import { parseApiErrorResponse } from "@/lib/api/errors";
import {
  assistantStreamStateToMessagePatch,
  createInitialAssistantStreamState,
  extractSsePayloads,
  finalizeAssistantStreamState,
  reduceAssistantStreamEvent,
} from "@/lib/chat/streamMachine";
import { createStreamPatchScheduler } from "@/lib/chat/streamPatchScheduler";
import { buildInputFromMessages } from "@/lib/openai/buildInput";
import {
  listConversations,
  getConversation,
  saveConversationMessages,
  saveConversationMessagesAndTitle,
  saveConversationMessagesViaBeacon,
  createConversation,
} from "@/lib/storage/conversations";
import { withConversationPersistenceRetry } from "@/lib/storage/conversationPersistence";
import {
  Message,
  ResponseMode,
  SendMessageOptions,
} from "@/types";
import { useCustomInstructions } from "@/hooks/useCustomInstructions";
import { useMemories } from "@/hooks/useMemories";
import { buildSystemPrompt } from "@/lib/openai/contextBuilder";
import { searchMemoryContext } from "@/lib/storage/memoryRag";
import { refreshConversationMemoryLayer } from "@/lib/chat/memoryRefresh";
import { apiUrl } from "@/lib/utils";
import { buildEditResendOptions } from "@/lib/chat/resendOptions";
import { buildQuizCompletionPatch } from "@/lib/chat/quizCompletion";
import { buildAbortedAssistantMessagePatch } from "@/lib/chat/abortCompletion";
import { buildReasoningConfig } from "@/lib/chat/reasoningConfig";
import { resolveDeepsearchProfile } from "@/lib/chat/deepsearchConfig";
import { resolveDocumentFallbackProfile } from "@/lib/chat/documentConfig";
import { appendChatModeInstructions } from "@/lib/chat/chatModeInstructions";
import { createThrottle } from "@/lib/performance/throttle";
import { getChatModel } from "@/lib/models/chatModelCatalog";
import { conversationKeys } from "@/hooks/queries/useConversationQuery";
import { toast } from "sonner";
import { createMessageArtifact } from "@/lib/artifacts/messageArtifacts";
import { deserializeMessage } from "@/lib/storage/serializers";
import {
  QUIZ_FORCED_MODEL,
  QUIZ_FORCED_REASONING_EFFORT,
} from "@/lib/artifacts/quizArtifacts";

const STREAM_AUTO_SAVE_INTERVAL_MS = 5000;
const BACKGROUND_POLL_INTERVAL_MS = 5000;

function isPendingBackgroundMessage(message: Message): boolean {
  return (
    message.role === "assistant" &&
    !!message.backgroundJob?.responseId &&
    (message.backgroundJob.status === "queued" ||
      message.backgroundJob.status === "in_progress")
  );
}

function normalizeStreamingMessages(messages: Message[]): Message[] {
  return messages.map((message) => {
    if (message.role !== "assistant" || message.streamStatus !== "streaming") {
      return message;
    }

    if (isPendingBackgroundMessage(message)) {
      return message;
    }

    const reasoningCleanup =
      message.reasoningStatus === "thinking"
        ? { reasoningStatus: "complete" as const }
        : {};

    return {
      ...message,
      streamStatus: "interrupted" as const,
      isGeneratingImage: false,
      isSearching: false,
      ...reasoningCleanup,
    };
  });
}

function isDocumentLikeMode(responseMode: ResponseMode): boolean {
  return (
    responseMode === "document" ||
    responseMode === "deepsearch_medium" ||
    responseMode === "deepsearch_high"
  );
}

function getPreferredDisplayMode(responseMode: ResponseMode) {
  if (isDocumentLikeMode(responseMode)) return "document" as const;
  if (responseMode === "quiz") return "quiz" as const;
  return undefined;
}

function cloneMessagesForStorage(messages: Message[]): Message[] {
  return messages.map((message) => ({
    ...message,
    attachments: message.attachments?.map((attachment) => ({
      ...attachment,
    })),
  }));
}

/**
 * Lê as mensagens do store somente se ele ainda pertence à conversa do envio.
 * Depois de Parar, o rail libera a troca de conversa antes do stream antigo
 * terminar de encerrar; sem esta cerca o snapshot da conversa nova iria parar
 * no id da antiga (B1).
 */
function readOwnedConversationMessages(conversationId: string): Message[] | null {
  const state = useChatStore.getState();
  return state.activeConversationId === conversationId ? state.messages : null;
}

async function persistConversationSnapshot(
  conversationId: string,
  queryClient: ReturnType<typeof useQueryClient>
) {
  const finalMessages = readOwnedConversationMessages(conversationId);
  if (!finalMessages) {
    console.warn(
      "[useChat] Snapshot ignorado: o store já pertence a outra conversa.",
      conversationId
    );
    return;
  }
  const messagesForStorage = cloneMessagesForStorage(finalMessages);
  const userMessages = finalMessages.filter((message) => message.role === "user");

  if (userMessages.length === 1) {
    const snippet = userMessages[0].content.slice(0, 60).trim();
    const title = snippet + (userMessages[0].content.length > 60 ? "..." : "");
    await withConversationPersistenceRetry(() =>
      saveConversationMessagesAndTitle(conversationId, messagesForStorage, title)
    );
    queryClient.setQueryData(
      conversationKeys.detail(conversationId),
      (previous: import("@/types").Conversation | undefined) =>
        previous
          ? { ...previous, title, messages: messagesForStorage, updatedAt: new Date() }
          : undefined
    );
  } else {
    await withConversationPersistenceRetry(() =>
      saveConversationMessages(conversationId, messagesForStorage)
    );
    queryClient.setQueryData(
      conversationKeys.detail(conversationId),
      (previous: import("@/types").Conversation | undefined) =>
        previous
          ? { ...previous, messages: messagesForStorage, updatedAt: new Date() }
          : undefined
    );
  }

  await queryClient.invalidateQueries({ queryKey: conversationKeys.lists() });
  await queryClient.invalidateQueries({
    queryKey: conversationKeys.detail(conversationId),
  });
}

async function refreshMemoryLayerForConversation(
  conversationId: string,
  status: "completed" | "aborted" | "interrupted" | "failed"
) {
  try {
    await refreshConversationMemoryLayer(conversationId, status);
  } catch (error) {
    console.warn("[useChat] Falha ao atualizar camada de memoria:", error);
  }
}

async function persistConversationSnapshotSafely(
  conversationId: string,
  queryClient: ReturnType<typeof useQueryClient>,
  errorMessage: string
) {
  try {
    await persistConversationSnapshot(conversationId, queryClient);
  } catch (saveErr) {
    console.error("[useChat] Falha ao salvar conversa:", saveErr);
    toast.error(errorMessage);
  }
}

export function useChat() {
  const queryClient = useQueryClient();
  const imageQuality = useUIStore((state) => state.imageQuality);
  const imageSize = useUIStore((state) => state.imageSize);
  const messages = useChatStore((state) => state.messages);
  const setMessages = useChatStore((state) => state.setMessages);
  const setIsStreaming = useChatStore((state) => state.setIsStreaming);
  const updateMessage = useChatStore((state) => state.updateMessage);
  const deleteMessagePair = useChatStore((state) => state.deleteMessagePair);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const setActiveConversationId = useChatStore((state) => state.setActiveConversationId);
  const parameters = useSettingsStore((state) => state.parameters);
  const chatModelCatalog = useSettingsStore((state) => state.chatModelCatalog);
  const { contextAboutUser, responsePreferences, customSystemInstructions, getPersonalDraft } = useCustomInstructions();
  const { memories } = useMemories();
  const [isLoading, setIsLoading] = useState(false);
  const [regeneratingMessageId, setRegeneratingMessageId] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [isRecovering, setIsRecovering] = useState(true);
  const [conversationLoadNonce, setConversationLoadNonce] = useState(0);
  const isLoadingRef = useRef(isLoading);
  const isRecoveringRef = useRef(isRecovering);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);
  useEffect(() => {
    isRecoveringRef.current = isRecovering;
  }, [isRecovering]);
  const abortControllerRef = useRef<AbortController | null>(null);
  // Uma edição em andamento é provisória. Não publicar esse recorte no pagehide.
  const pendingEditRef = useRef<string | null>(null);
  const activeBackgroundMessageRef = useRef<{
    conversationId: string;
    assistantMessageId: string;
    responseId: string;
  } | null>(null);
  const backgroundSyncInFlightRef = useRef<Set<string>>(new Set());
  const backgroundReconcileInFlightRef = useRef(false);
  const hasLoadedRef = useRef(false);
  const hasBeaconFiredRef = useRef(false);

  const reloadConversations = useCallback(async () => {
    setIsRecovering(true);
    setRecoveryError(null);

    try {
      const conversations = await listConversations();
      const activeId = useChatStore.getState().activeConversationId;
      const preferredConversation =
        activeId && conversations.some((conversation) => conversation.id === activeId)
          ? activeId
          : conversations[0]?.id;

      if (preferredConversation) {
        setActiveConversationId(preferredConversation);
        setConversationLoadNonce((current) => current + 1);
      } else {
        const newId = await createConversation("Nova conversa");
        setActiveConversationId(newId);
        setConversationLoadNonce((current) => current + 1);
        await queryClient.invalidateQueries({ queryKey: conversationKeys.lists() });
      }
    } catch (error) {
      console.error("[useChat] Erro ao inicializar conversa:", error);
      setActiveConversationId(null);
      setMessages([]);
      setRecoveryError(
        "Nao consegui inicializar as conversas. Recarrega a pagina para tentar de novo."
      );
      setIsRecovering(false);
    }
  }, [queryClient, setActiveConversationId, setMessages]);

  const applyServerMessagePatch = useCallback(
    (message: Message) => {
      const normalized = deserializeMessage(message);
      updateMessage(normalized.id, {
        content: normalized.content,
        streamStatus: normalized.streamStatus,
        responseMode: normalized.responseMode,
        preferredDisplayMode: normalized.preferredDisplayMode,
        reasoningSummary: normalized.reasoningSummary,
        reasoningText: normalized.reasoningText,
        reasoningStatus: normalized.reasoningStatus,
        imageBase64: normalized.imageBase64,
        imageMimeType: normalized.imageMimeType,
        isGeneratingImage: normalized.isGeneratingImage,
        isSearching: normalized.isSearching,
        didSearch: normalized.didSearch,
        citations: normalized.citations,
        artifact: normalized.artifact,
        inputTokens: normalized.inputTokens,
        outputTokens: normalized.outputTokens,
        cachedTokens: normalized.cachedTokens,
        reasoningTokens: normalized.reasoningTokens,
        backgroundJob: normalized.backgroundJob,
      });
    },
    [updateMessage]
  );

  const reconcileBackgroundJobs = useCallback(async () => {
    if (backgroundReconcileInFlightRef.current) return;
    backgroundReconcileInFlightRef.current = true;

    try {
      const response = await fetch(apiUrl("/api/chat/background/reconcile"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 8 }),
      });
      if (!response.ok) throw await parseApiErrorResponse(response);

      const payload = (await response.json()) as {
        results?: Array<{
          conversationId?: string;
          message?: Message;
        }>;
      };
      const touchedConversationIds = new Set<string>();

      for (const result of payload.results ?? []) {
        if (result.conversationId) {
          touchedConversationIds.add(result.conversationId);
        }
        if (result.message) {
          applyServerMessagePatch(result.message);
        }
      }

      if (touchedConversationIds.size > 0) {
        await queryClient.invalidateQueries({ queryKey: conversationKeys.lists() });
        for (const conversationId of touchedConversationIds) {
          await queryClient.invalidateQueries({
            queryKey: conversationKeys.detail(conversationId),
          });
        }
      }

      if ((payload.results?.length ?? 0) > 0 || activeBackgroundMessageRef.current) {
        const hasPendingBackground = useChatStore
          .getState()
          .messages.some(isPendingBackgroundMessage);
        // Um reconcile disparado por job de outra conversa (troca de aba do
        // navegador) não pode apagar o loading de um stream normal em curso (B2).
        const hasLiveStream = abortControllerRef.current !== null;
        setIsLoading(hasPendingBackground || hasLiveStream);
        setIsStreaming(hasPendingBackground || hasLiveStream);
        if (!hasPendingBackground) {
          activeBackgroundMessageRef.current = null;
        }
      }
    } catch (err) {
      console.warn("[useChat] Falha ao reconciliar background jobs:", err);
    } finally {
      backgroundReconcileInFlightRef.current = false;
    }
  }, [applyServerMessagePatch, queryClient, setIsStreaming]);

  const syncBackgroundMessage = useCallback(
    async (message: Message) => {
      if (!activeConversationId || !message.backgroundJob?.responseId) return;

      const key = `${activeConversationId}:${message.id}`;
      if (backgroundSyncInFlightRef.current.has(key)) return;
      backgroundSyncInFlightRef.current.add(key);

      try {
        const response = await fetch(apiUrl("/api/chat/background/sync"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId: activeConversationId,
            assistantMessageId: message.id,
            responseId: message.backgroundJob.responseId,
          }),
        });
        if (!response.ok) throw await parseApiErrorResponse(response);

        const payload = (await response.json()) as { message?: Message };
        if (payload.message) {
          applyServerMessagePatch(payload.message);
          const synced = deserializeMessage(payload.message);
          if (!isPendingBackgroundMessage(synced)) {
            activeBackgroundMessageRef.current = null;
            setIsLoading(false);
            setIsStreaming(false);
            await queryClient.invalidateQueries({
              queryKey: conversationKeys.lists(),
            });
            await queryClient.invalidateQueries({
              queryKey: conversationKeys.detail(activeConversationId),
            });
          }
        }
      } catch (err) {
        console.warn("[useChat] Falha ao sincronizar background job:", err);
      } finally {
        backgroundSyncInFlightRef.current.delete(key);
      }
    },
    [
      activeConversationId,
      applyServerMessagePatch,
      queryClient,
      setIsStreaming,
    ]
  );

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    void reloadConversations();
    void reconcileBackgroundJobs();
  }, [reconcileBackgroundJobs, reloadConversations]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void reconcileBackgroundJobs();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [reconcileBackgroundJobs]);

  useEffect(() => {
    if (!activeConversationId) return;

    let isCurrent = true;
    const cached = queryClient.getQueryData<import("@/types").Conversation>(
      conversationKeys.detail(activeConversationId)
    );
    const hasCachedMessages = Boolean(cached && Array.isArray(cached.messages));

    const recoveryTimer = window.setTimeout(() => {
      if (!isCurrent) return;
      setRecoveryError(null);
      setComposerError(null);

      if (hasCachedMessages && cached) {
        const cachedNormalized = normalizeStreamingMessages(cached.messages);
        setMessages(cachedNormalized);
        setIsRecovering(false);
      } else {
        setIsRecovering(true);
        setMessages([]);
      }

      getConversation(activeConversationId)
        .then((conversation) => {
          if (!isCurrent) return;

          if (conversation) {
            queryClient.setQueryData(
              conversationKeys.detail(activeConversationId),
              conversation
            );
          }

          if (conversation?.messages?.length) {
            const normalized = normalizeStreamingMessages(conversation.messages);
            setMessages(normalized);

            const wasInterrupted = normalized.some(
              (message, idx) => message !== conversation.messages[idx]
            );
            if (wasInterrupted) {
              void withConversationPersistenceRetry(() =>
                saveConversationMessages(
                  activeConversationId,
                  cloneMessagesForStorage(normalized)
                )
              )
                .then(() =>
                  refreshMemoryLayerForConversation(
                    activeConversationId,
                    "interrupted"
                  )
                )
                .catch((err) => {
                  console.warn(
                    "[useChat] Falha ao persistir normalização de interrupted:",
                    err
                  );
                });
            }
            if (normalized.some(isPendingBackgroundMessage)) {
              void reconcileBackgroundJobs();
            }
          } else if (hasCachedMessages) {
            setMessages([]);
          }
          setIsRecovering(false);
        })
        .catch((err) => {
          if (!isCurrent) return;
          console.error("[useChat] Erro ao carregar conversa:", err);
          if (!hasCachedMessages) {
            setMessages([]);
            setRecoveryError("Nao consegui carregar esta conversa agora.");
          }
          setIsRecovering(false);
        });
    }, 0);

    return () => {
      isCurrent = false;
      window.clearTimeout(recoveryTimer);
    };
  }, [activeConversationId, conversationLoadNonce, queryClient, reconcileBackgroundJobs, setMessages]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageHide = () => {
      // pagehide é o evento recomendado para beacon — beforeunload foi removido pois
      // ambos disparavam em sequência causando race condition no lock do arquivo JSON
      if (hasBeaconFiredRef.current) return;
      hasBeaconFiredRef.current = true;

      const state = useChatStore.getState();
      if (!state.isStreaming || !state.activeConversationId) return;
      if (pendingEditRef.current === state.activeConversationId) {
        abortControllerRef.current?.abort();
        return;
      }

      const hasPendingBackground = state.messages.some(isPendingBackgroundMessage);
      if (!hasPendingBackground) {
        abortControllerRef.current?.abort();
      }

      const normalized = hasPendingBackground
        ? state.messages
        : normalizeStreamingMessages(state.messages);
      saveConversationMessagesViaBeacon(
        state.activeConversationId,
        cloneMessagesForStorage(normalized)
      );
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      hasBeaconFiredRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!activeConversationId) return;

    const pending = messages.filter(isPendingBackgroundMessage);
    if (pending.length === 0) return;

    activeBackgroundMessageRef.current = {
      conversationId: activeConversationId,
      assistantMessageId: pending[0].id,
      responseId: pending[0].backgroundJob!.responseId!,
    };

    const syncAll = () => {
      for (const message of pending) {
        void syncBackgroundMessage(message);
      }
    };

    const initialSync = window.setTimeout(() => {
      setIsLoading(true);
      setIsStreaming(true);
      syncAll();
    }, 0);
    const interval = window.setInterval(syncAll, BACKGROUND_POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncAll();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(initialSync);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeConversationId, messages, setIsStreaming, syncBackgroundMessage]);

  const sendMessage = useCallback(
    async (content: string, options: SendMessageOptions = {}, replaceId?: string) => {
      const responseMode = options.responseMode ?? "default";
      const hasAttachments = (options.attachments?.length ?? 0) > 0;
      if (!content.trim() && !hasAttachments) return false;
      if (isLoadingRef.current || isRecoveringRef.current || useChatStore.getState().isStreaming) return false;

      if (useSettingsStore.getState().pendingModelId) {
        setComposerError("O modelo salvo ainda está carregando. Aguarde ou escolha um modelo no seletor.");
        return false;
      }

      if (!activeConversationId) {
        setComposerError("Ainda nao existe uma conversa pronta para enviar a mensagem.");
        return false;
      }

      const original = readOwnedConversationMessages(activeConversationId);
      if (!original) return false;
      const cut = replaceId === undefined ? original.length
        : original.findIndex(message => message.id === replaceId && message.role === "user");
      if (cut < 0) return false;
      const editing = replaceId !== undefined;
      if (editing) {
        pendingEditRef.current = activeConversationId;
        setRegeneratingMessageId(replaceId);
      }

      isLoadingRef.current = true;
      setIsLoading(true);
      setIsStreaming(true);
      setComposerError(null);
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: content.trim(),
        timestamp: new Date(),
        responseMode,
        attachments: options.attachments,
      };

      const requestMessages = [...original.slice(0, cut), userMessage];
      const input = buildInputFromMessages(requestMessages);

      const assistantMessageId = crypto.randomUUID();
      const deepsearchProfile =
        responseMode === "deepsearch_medium" || responseMode === "deepsearch_high"
          ? resolveDeepsearchProfile(responseMode)
          : null;
      const selectedModel = getChatModel(parameters.model, chatModelCatalog);
      const documentFallback = responseMode === "document"
        ? resolveDocumentFallbackProfile(parameters.model, selectedModel)
        : null;
      const requestModel = responseMode === "quiz"
        ? QUIZ_FORCED_MODEL
        : documentFallback
        ? documentFallback.model
        : responseMode === "deepsearch_medium" || responseMode === "deepsearch_high"
        ? deepsearchProfile!.model
        : parameters.model;
      const requestReasoningEffort =
        responseMode === "quiz"
          ? QUIZ_FORCED_REASONING_EFFORT
          : documentFallback
          ? documentFallback.reasoningEffort
          : responseMode === "deepsearch_medium" || responseMode === "deepsearch_high"
          ? deepsearchProfile!.reasoningEffort
          : parameters.reasoningEffort;
      const requestVerbosity =
        responseMode === "deepsearch_medium" || responseMode === "deepsearch_high"
          ? "high"
          : parameters.verbosity;
      const requestModelInfo = requestModel === parameters.model
        ? selectedModel
        : getChatModel(requestModel);
      const reasoning = buildReasoningConfig(
        requestModel,
        requestReasoningEffort,
        parameters.reasoningSummary,
        parameters.reasoningMode,
        requestModelInfo
      );
      const usesReasoning = !!reasoning && reasoning.effort !== "none" && responseMode !== "quiz";
      const preferredDisplayMode = getPreferredDisplayMode(responseMode);
      const nextMessages: Message[] = [...requestMessages, {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        modelId: requestModel,
        streamStatus: "streaming",
        responseMode,
        ...(preferredDisplayMode && { preferredDisplayMode }),
        ...(usesReasoning && { reasoningStatus: "thinking" as const }),
      }];
      if (!editing) setMessages(nextMessages);

      let streamState = createInitialAssistantStreamState(usesReasoning);
      const streamPatchScheduler = createStreamPatchScheduler({
        updateMessage,
      });

      const throttledAutoSave = createThrottle(() => {
        if (editing) return;
        const ownedMessages = readOwnedConversationMessages(activeConversationId);
        if (!ownedMessages) return;
        const snapshot = cloneMessagesForStorage(ownedMessages);
        void saveConversationMessages(activeConversationId, snapshot).catch(
          (err) => {
            console.warn("[useChat] Falha em auto-save throttled:", err);
          }
        );
      }, STREAM_AUTO_SAVE_INTERVAL_MS);

      let sent = false;
      let savedForBackground = false;

      try {
        if (!editing) {
          try {
            await withConversationPersistenceRetry(() =>
              saveConversationMessages(activeConversationId, cloneMessagesForStorage(nextMessages))
            );
          } catch (err) {
            console.warn("[useChat] Falha em flush imediato pré-stream (segue mesmo assim):", err);
          }
        }
        const [retrievedContext, personalResponse] = await Promise.all([
          searchMemoryContext(
            {
              query: content,
              excludeConversationId: activeConversationId,
              topK: 4,
            },
            { signal: abortController.signal }
          ).catch((error) => {
            if (abortController.signal.aborted) throw error;
            console.warn("[useChat] Falha ao recuperar contexto de memoria:", error);
            return [];
          }),
          fetch(apiUrl("/api/memory/personal"), {
            method: "POST", headers: { "Content-Type": "application/json" },
            // Retrieval uses an excerpt; the full message remains in the model input.
            body: JSON.stringify({ query: content.slice(0, 6000), draft: getPersonalDraft() }),
            signal: abortController.signal,
          }),
        ]);
        if (!personalResponse.ok) throw new Error("Não consegui consultar o contexto pessoal atual. Tenta enviar novamente.");
        const personal = await personalResponse.json() as {
          personalText: string;
          details: Array<{ sourceId: string; text: string }>;
          chatInstructions?: string | null;
          responsePreferences?: string;
          customSystemInstructions?: string;
        };
        const personalContext = [personal.personalText, ...personal.details.map(d => `[${d.sourceId}] ${d.text}`)].filter(Boolean).join("\n\n");

        const { systemMessage: baseSystemMessage } = buildSystemPrompt(
          parameters.systemPrompt,
          {
            id: "default",
            contextAboutUser,
            chatInstructions: personal.chatInstructions ?? undefined,
            responsePreferences: personal.responsePreferences ?? responsePreferences,
            customSystemInstructions: personal.customSystemInstructions ?? customSystemInstructions,
          },
          memories,
          retrievedContext,
          responseMode === "default",
          personalContext
        );
        const systemMessage = appendChatModeInstructions(baseSystemMessage, responseMode, content);

        const requestPayload = {
          input,
          model: requestModel,
          instructions: systemMessage,
          maxOutputTokens: parameters.maxOutputTokens,
          ...(requestModelInfo?.supportsTemperature && {
            temperature: parameters.temperature,
            topP: parameters.topP,
          }),
          ...(requestModelInfo?.supportsVerbosity && {
            verbosity: requestVerbosity,
          }),
          ...(requestModelInfo?.supportsCodeInterpreter && {
            codeInterpreterEnabled: parameters.codeInterpreterEnabled,
          }),
          imageQuality,
          imageSize,
          stream: responseMode !== "quiz",
          reasoning,
          responseMode,
        };

        if (isDocumentLikeMode(responseMode)) {
          abortController.signal.throwIfAborted();
          if (editing) setMessages(nextMessages);
          updateMessage(assistantMessageId, {
            content: "Processando no servidor. Pode trocar de aba que eu sincronizo quando voltares.",
            isSearching: true,
            backgroundJob: {
              status: "queued",
              startedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          });

          // O job precisa encontrar o balão no servidor antes de iniciar.
          const queued = readOwnedConversationMessages(activeConversationId);
          if (!queued) throw new Error("Conversa indisponível.");
          savedForBackground = true;
          await withConversationPersistenceRetry(() =>
            saveConversationMessages(activeConversationId, cloneMessagesForStorage(queued))
          );

          const response = await fetch(apiUrl("/api/chat/background"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...requestPayload,
              conversationId: activeConversationId,
              assistantMessageId,
            }),
            signal: abortController.signal,
          });

          if (!response.ok) {
            throw await parseApiErrorResponse(response);
          }

          const payload = (await response.json()) as {
            responseId?: string;
            message?: Message;
          };
          if (payload.message) {
            applyServerMessagePatch(payload.message);
          }

          const serverMessage = payload.message
            ? deserializeMessage(payload.message)
            : undefined;
          const responseId =
            serverMessage?.backgroundJob?.responseId ?? payload.responseId;

          if (responseId) {
            activeBackgroundMessageRef.current = {
              conversationId: activeConversationId,
              assistantMessageId,
              responseId,
            };
          }

          sent = true;
          return sent;
        }

        const response = await fetch(apiUrl("/api/chat"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw await parseApiErrorResponse(response);
        }

        let accumulated = "";
        abortController.signal.throwIfAborted();
        if (editing) {
          setMessages(nextMessages);
          setRegeneratingMessageId(null);
        }

        if (responseMode === "quiz") {
          const payload = (await response.json()) as { output_text?: string };
          accumulated = payload.output_text?.trim() || "";
        } else {
          const reader = response.body?.getReader();
          if (!reader) throw new Error("Stream indisponível");

          const decoder = new TextDecoder();
          let buffer = "";
          let completed = false;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const extraction = extractSsePayloads(buffer);
            buffer = extraction.buffer;

            for (const payload of extraction.payloads) {
              if (payload === "[DONE]") {
                completed = true;
                continue;
              }

              let event;
              try {
                event = JSON.parse(payload);
              } catch {
                continue;
              }
              if (editing && ["response.failed", "response.incomplete", "error"].includes(event?.type)) {
                throw new Error("Falha ao refazer a resposta. A conversa anterior foi preservada.");
              }
              if (event?.type) {
                completed = event.type === "response.completed";
                streamState = reduceAssistantStreamEvent(streamState, event);
                accumulated = streamState.content;
                streamPatchScheduler.schedule(
                  assistantMessageId,
                  assistantStreamStateToMessagePatch(streamState)
                );
                throttledAutoSave.call();
              }
            }
          }

          if (editing && !completed) {
            throw new Error("A conexão caiu antes do fim da resposta. A conversa anterior foi preservada.");
          }
          streamPatchScheduler.flush();
          streamState = finalizeAssistantStreamState(
            streamState,
            "completed",
            usesReasoning
          );
          accumulated = streamState.content;
          updateMessage(
            assistantMessageId,
            assistantStreamStateToMessagePatch(streamState)
          );
        }

        if (editing) abortController.signal.throwIfAborted();
        if (editing && !accumulated.trim() && !streamState.imageBase64) {
          throw new Error("Resposta vazia. A conversa anterior foi preservada.");
        }
        if (accumulated.trim().length > 0) {
          if (responseMode === "quiz") {
            const patch = buildQuizCompletionPatch(accumulated);
            if (!patch.artifact) {
              toast.error("Nao consegui montar o quiz interativo. Vou preservar a resposta bruta para tu revisar.");
            }
            updateMessage(assistantMessageId, patch);
          } else {
            const artifact =
              isDocumentLikeMode(responseMode)
                ? createMessageArtifact(accumulated, {
                    force: true,
                    displayMode: "document",
                    citations: streamState.citations,
                  })
                : undefined;
            if (artifact) {
              updateMessage(assistantMessageId, {
                content: artifact.summary,
                artifact,
              });
            }
          }
        } else if (responseMode === "quiz") {
          // Quiz retornou vazio — o path não-streaming nunca chamou finalizeAssistantStreamState,
          // então a mensagem ainda está em streamStatus:"streaming". Forçar falha explícita.
          updateMessage(assistantMessageId, {
            streamStatus: "failed",
            content: "⚠️ Não recebi resposta do servidor para gerar o quiz. Tente enviar de novo.",
          });
        }

        await persistConversationSnapshotSafely(
          activeConversationId,
          queryClient,
          "Mensagem enviada, mas não foi salva. Tente recarregar."
        );

        void refreshMemoryLayerForConversation(
          activeConversationId,
          "completed"
        );

        sent = true;
      } catch (err) {
        streamPatchScheduler.flush();
        if (editing) {
          if (readOwnedConversationMessages(activeConversationId) && abortControllerRef.current === abortController) {
            setMessages(original);
            if (!abortController.signal.aborted) {
              setComposerError(err instanceof Error ? err.message : "Não consegui refazer a resposta.");
            }
          }
          if (savedForBackground) {
            try {
              await withConversationPersistenceRetry(() =>
                saveConversationMessages(activeConversationId, cloneMessagesForStorage(original))
              );
            } catch {
              toast.error("Não consegui restaurar a conversa no servidor. A versão anterior continua aberta.");
            }
          }
          return false;
        }
        if (err instanceof DOMException && err.name === "AbortError") {
          updateMessage(assistantMessageId, {
            ...buildAbortedAssistantMessagePatch(streamState, usesReasoning),
          });

          await persistConversationSnapshotSafely(
            activeConversationId,
            queryClient,
            "A geração foi interrompida, mas não consegui salvar esse estado."
          );

          void refreshMemoryLayerForConversation(
            activeConversationId,
            "aborted"
          );

          sent = true;
        } else {
          const message =
            err instanceof Error ? err.message : "Erro desconhecido";
          setComposerError(message);
          updateMessage(assistantMessageId, {
            ...assistantStreamStateToMessagePatch(
              finalizeAssistantStreamState(
                streamState,
                "failed",
                usesReasoning
              )
            ),
          });
          updateMessage(assistantMessageId, {
            content: `❌ ${message}`,
          });

          await persistConversationSnapshotSafely(
            activeConversationId,
            queryClient,
            "A mensagem falhou e eu também não consegui persistir esse estado."
          );

          void refreshMemoryLayerForConversation(
            activeConversationId,
            "failed"
          );

          sent = false;
        }
      } finally {
        streamPatchScheduler.cancel();
        throttledAutoSave.cancel();
        // Só o envio mais recente decide o estado de loading. Um stream antigo
        // que encerra depois de Parar + reenviar não pode apagar o controller
        // nem as flags do envio novo (B1).
        if (abortControllerRef.current === abortController) {
          pendingEditRef.current = null;
          setRegeneratingMessageId(null);
          const hasPendingBackground = useChatStore
            .getState()
            .messages.some(isPendingBackgroundMessage);
          isLoadingRef.current = hasPendingBackground;
          setIsLoading(hasPendingBackground);
          setIsStreaming(hasPendingBackground);
          abortControllerRef.current = null;
        }
      }

      return sent;
    },
    [
      activeConversationId,
      setMessages,
      applyServerMessagePatch,
      contextAboutUser,
      getPersonalDraft,
      customSystemInstructions,
      memories,
      chatModelCatalog,
      parameters.maxOutputTokens,
      parameters.model,
      parameters.codeInterpreterEnabled,
      parameters.reasoningEffort,
      parameters.reasoningMode,
      parameters.reasoningSummary,
      parameters.systemPrompt,
      parameters.temperature,
      parameters.topP,
      parameters.verbosity,
      queryClient,
      responsePreferences,
      setIsStreaming,
      updateMessage,
      imageQuality,
      imageSize,
    ]
  );

  const editAndResend = useCallback(
    async (messageId: string, newContent: string) => {
      const originalMessage = useChatStore.getState().messages.find(message => message.id === messageId);
      if (!originalMessage) return false;
      return sendMessage(newContent, buildEditResendOptions(originalMessage), messageId);
    },
    [sendMessage]
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      deleteMessagePair(messageId);
      if (activeConversationId) {
        const finalMessages = cloneMessagesForStorage(useChatStore.getState().messages);
        try {
          await withConversationPersistenceRetry(() =>
            saveConversationMessages(activeConversationId, finalMessages)
          );
          await queryClient.invalidateQueries({ queryKey: conversationKeys.lists() });
        } catch (error) {
          console.error("[useChat] Falha ao persistir exclusao:", error);
          toast.error("A resposta sumiu da tela, mas nao consegui salvar essa exclusao.");
        }
      }
    },
    [activeConversationId, deleteMessagePair, queryClient]
  );

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      // Aguarda a restauração antes de liberar uma troca ou outro envio.
      if (pendingEditRef.current) return;
      setIsLoading(false);
      setIsStreaming(false);
      return;
    }

    const background = activeBackgroundMessageRef.current;
    if (!background) return;

    void fetch(apiUrl("/api/chat/background/cancel"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(background),
    })
      .then(async (response) => {
        if (!response.ok) throw await parseApiErrorResponse(response);
        return response.json() as Promise<{ message?: Message }>;
      })
      .then(async (payload) => {
        if (payload.message) {
          applyServerMessagePatch(payload.message);
        }
        activeBackgroundMessageRef.current = null;
        setIsLoading(false);
        setIsStreaming(false);
        if (activeConversationId) {
          await queryClient.invalidateQueries({
            queryKey: conversationKeys.lists(),
          });
          await queryClient.invalidateQueries({
            queryKey: conversationKeys.detail(activeConversationId),
          });
        }
      })
      .catch((err) => {
        console.warn("[useChat] Falha ao cancelar background job:", err);
        toast.error("Nao consegui cancelar a tarefa em segundo plano agora.");
      });
  }, [
    activeConversationId,
    applyServerMessagePatch,
    queryClient,
    setIsStreaming,
  ]);

  return {
    messages,
    isLoading,
    regeneratingMessageId,
    error: composerError,
    recoveryError,
    isRecovering,
    reloadConversations,
    sendMessage,
    editAndResend,
    deleteMessage,
    stopGeneration,
  };
}
