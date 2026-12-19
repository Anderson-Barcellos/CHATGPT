"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Code,
  FileText,
  Lightbulb,
  Languages,
  ArrowDown,
  Scan,
  Wand2,
  PanelRightOpen,
  ShieldCheck,
  MessageCircle,
  ChevronRight,
  ImageIcon,
  CircleHelp,
  LoaderCircle,
} from "lucide-react";
import { GPTLogo } from "@/components/ui/gpt-logo";
import {
  AUTO_SCROLL_THRESHOLD,
  deriveScrollState,
  getDistanceFromBottom,
  shouldAutoScroll,
} from "@/lib/chat/scrollState";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { getChatModel } from "@/lib/models/chatModelCatalog";
import type { Conversation, Message } from "@/types";

const SUGGESTIONS = [
  { icon: Code, label: "Escrever código", desc: "Crie, refatore ou depure", prompt: "Me ajude a escrever um código em ", accent: "from-primary/20 to-accent/10", iconColor: "text-primary" },
  { icon: Scan, label: "Analisar imagem", desc: "DICOM, exames, fotos", prompt: "Analise a seguinte imagem: ", accent: "from-accent/20 to-primary/10", iconColor: "text-accent" },
  { icon: Lightbulb, label: "Explicar conceito", desc: "Simples, com exemplos", prompt: "Explique de forma simples e com exemplos o conceito de ", accent: "from-amber-500/20 to-primary/10", iconColor: "text-amber-600 dark:text-amber-300" },
  { icon: Wand2, label: "Gerar imagem", desc: "Descreva a cena", prompt: "Gere uma imagem de ", accent: "from-rose-500/20 to-primary/10", iconColor: "text-rose-600 dark:text-rose-300", requiresImageGeneration: true },
  { icon: FileText, label: "Resumir texto", desc: "Conciso e claro", prompt: "Resuma o seguinte texto de forma clara e concisa:\n\n", accent: "from-primary/20 to-accent/10", iconColor: "text-primary" },
  { icon: Languages, label: "Traduzir", desc: "Qualquer idioma", prompt: "Traduza o seguinte texto para ", accent: "from-emerald-500/20 to-accent/10", iconColor: "text-emerald-700 dark:text-emerald-300" },
];

const MOBILE_ACTIONS = [
  { icon: ImageIcon, label: "Analisar imagem", prompt: "Analise a seguinte imagem: " },
  { icon: FileText, label: "Criar relatório", prompt: "Crie um relatório clínico sobre " },
  { icon: Wand2, label: "Revisar texto", prompt: "Revise o seguinte texto mantendo clareza clínica:\n\n" },
  { icon: CircleHelp, label: "Perguntar algo", prompt: "Quero perguntar sobre " },
];

export function getWelcomeSuggestions(canGenerateImages: boolean) {
  return canGenerateImages
    ? SUGGESTIONS
    : SUGGESTIONS.filter((suggestion) => !suggestion.requiresImageGeneration);
}

function formatConversationDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

interface WelcomeScreenProps {
  onSuggestionClick: (prompt: string) => void;
  recentConversations: Pick<Conversation, "id" | "title" | "updatedAt">[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onOpenConversations: () => void;
  onOpenContextPanel: () => void;
  canGenerateImages: boolean;
}

function WelcomeScreen({
  onSuggestionClick,
  recentConversations,
  activeConversationId,
  onSelectConversation,
  onOpenConversations,
  onOpenContextPanel,
  canGenerateImages,
}: WelcomeScreenProps) {
  const suggestions = getWelcomeSuggestions(canGenerateImages);

  return (
    <div className="flex flex-1 items-start justify-center px-[var(--gc-mobile-welcome-outer-x)] py-[var(--gc-mobile-welcome-outer-y)] md:items-center md:px-5 md:py-8">
      <div className="w-full max-w-5xl">
        <div className="space-y-[1.15rem] md:hidden">
          <section>
            <div className="mb-[0.46rem] flex items-center justify-between px-[0.23rem]">
              <h2 className="text-[0.875rem] font-semibold tracking-[-0.02em] text-foreground">Conversas</h2>
              <button
                type="button"
                className="inline-flex items-center gap-[0.23rem] text-[0.75rem] font-medium text-primary"
                onClick={onOpenConversations}
              >
                Ver todas
                <ChevronRight className="size-[0.92rem]" />
              </button>
            </div>
            <div className="-mx-[0.23rem] flex gap-[0.46rem] overflow-x-auto px-[0.23rem] pb-[0.23rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {recentConversations.length === 0 ? (
                <div className="flex min-h-[4.1rem] min-w-full items-center rounded-[0.965rem] border border-dashed border-[color:var(--gc-border-soft)] bg-background/58 px-[0.6875rem] text-[0.75rem] text-muted-foreground">
                  Tuas conversas recentes vão aparecer aqui.
                </div>
              ) : recentConversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  aria-current={conversation.id === activeConversationId ? "page" : undefined}
                  onClick={() => onSelectConversation(conversation.id)}
                  className={cn(
                    "flex min-h-[4.1rem] min-w-[7.27rem] flex-col justify-between rounded-[0.965rem] border bg-background/72 p-[0.515rem] text-left shadow-[0_9px_20px_rgba(15,23,42,0.06)]",
                    conversation.id === activeConversationId
                      ? "border-primary/60 bg-primary/5"
                      : "border-[color:var(--gc-border-soft)]"
                  )}
                >
                  <span className="flex items-start gap-[0.345rem]">
                    <MessageCircle className="mt-0.5 size-[0.8125rem] shrink-0 text-primary" />
                    <span className="line-clamp-2 text-[0.78rem] font-medium leading-snug text-foreground">{conversation.title || "Nova conversa"}</span>
                  </span>
                  <span className="pl-[1.15rem] text-[0.6875rem] text-muted-foreground">{formatConversationDate(conversation.updatedAt)}</span>
                </button>
              ))}
            </div>
          </section>

          <button
            type="button"
            onClick={onOpenContextPanel}
            className="flex w-full items-center gap-[0.575rem] rounded-[1.2rem] border border-[color:var(--gc-border-soft)] bg-background/78 px-[0.75rem] py-[0.625rem] text-left shadow-[0_11px_24px_rgba(15,23,42,0.06)]"
          >
            <span className="flex size-[2.3rem] shrink-0 items-center justify-center rounded-[0.92rem] border border-[color:var(--gc-border-soft)] bg-muted/48 text-foreground">
              <PanelRightOpen className="size-[1.15rem]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.865rem] font-semibold text-foreground">Painel contextual</span>
              <span className="block text-[0.72rem] leading-snug text-muted-foreground">Pulse, notas e rotinas</span>
            </span>
            <ChevronRight className="size-[1.035rem] shrink-0 text-foreground" />
          </button>

          <section className="rounded-[1.24rem] border border-[color:var(--gc-border-soft)] bg-background/78 px-[0.75rem] py-[0.805rem] text-center shadow-[0_14px_31px_rgba(15,23,42,0.06)]">
            <div className="mx-auto flex size-[2.5rem] items-center justify-center rounded-[0.92rem] border border-primary/20 bg-primary/8">
              <ShieldCheck className="size-[1.38rem] text-primary" />
            </div>
            <h2 className="mt-[0.575rem] text-[length:var(--gc-mobile-welcome-title-size)] font-semibold leading-tight tracking-normal text-foreground">
              Olá, Anders
            </h2>
            <p className="mt-[0.23rem] text-[length:var(--gc-mobile-welcome-subtitle-size)] text-muted-foreground">Como posso ajudar você hoje?</p>
            <div className="mt-[0.805rem] grid grid-cols-4 gap-[0.23rem]">
              {MOBILE_ACTIONS.map(({ icon: Icon, label, prompt }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onSuggestionClick(prompt)}
                  className="inline-flex min-h-[2.575rem] flex-col items-center justify-center gap-[0.115rem] rounded-[0.83rem] border border-[color:var(--gc-border-soft)] bg-background/80 px-[0.23rem] text-[length:var(--gc-mobile-welcome-action-font-size)] font-medium leading-[1.08] text-foreground shadow-[0_7px_17px_rgba(15,23,42,0.04)]"
                >
                  <Icon className="size-[0.75rem] text-primary" />
                  <span className="line-clamp-2 break-words">{label}</span>
                </button>
              ))}
            </div>
            <p className="mt-[0.805rem] flex items-center justify-center gap-[0.345rem] text-[length:var(--gc-mobile-welcome-footnote-size)] text-muted-foreground">
              <ShieldCheck className="size-[0.8125rem] text-primary" />
              Confidencial e seguro.
            </p>
          </section>

        </div>

        <div className="gc-welcome-desktop gc-refined-panel hidden rounded-[2rem] border p-5 md:block chat-wide:p-7">
          <div className="gc-welcome-grid grid grid-cols-1 gap-6 chat-wide:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)] chat-wide:gap-9">
            <div className="flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-2.5 py-0.5 text-nano font-semibold uppercase tracking-label text-primary md:px-3 md:py-1 md:text-micro md:tracking-eyebrow">
                  <Sparkles className="h-3.5 w-3.5" />
                  Gaúcho Chat
                </div>

                <GPTLogo size={96} className="mt-5 animate-float" />

                <h2 className="gc-welcome-heading mt-3 font-semibold leading-none tracking-[-0.04em] text-foreground md:mt-6">
                  Olá, Anders.
                </h2>
                <p className="mt-2 max-w-md text-body-sm leading-relaxed text-muted-foreground md:mt-3 md:text-base">
                  No que posso te ajudar? Escolhe uma sugestão pra começar tua mensagem.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenContextPanel}
                className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-[color:var(--gc-border-soft)] bg-background/62 px-3 py-3 text-left text-body-sm leading-relaxed text-muted-foreground/86 transition-colors hover:border-primary/30 hover:bg-primary/5 md:mt-6 md:px-4"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                  <PanelRightOpen className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-foreground">Painel contextual</span>
                  <span className="block text-micro">Pulse, Descobrir, Tempo, Notas e Rotinas ao lado da conversa.</span>
                </span>
              </button>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-micro font-semibold uppercase tracking-eyebrow text-muted-foreground">
                    Sugestões de partida
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Escolhe um atalho e seguimos dali.
                  </p>
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-[var(--gc-mobile-welcome-suggestion-gap)] md:gap-2.5">
                  {suggestions.map(({ icon: Icon, label, desc, prompt, accent, iconColor }) => (
                  <button
                    key={label}
                    onClick={() => onSuggestionClick(prompt)}
                    className={cn(
                      "gc-refined-panel group flex min-h-[var(--gc-mobile-welcome-suggestion-min-height)] flex-col items-start gap-[var(--gc-mobile-welcome-suggestion-gap)] rounded-[1rem] border p-[var(--gc-mobile-welcome-suggestion-pad)] text-left transition-all duration-200 md:min-h-[10.5rem] md:gap-3 md:rounded-[1.4rem] md:p-4",
                      "hover:-translate-y-0.5 hover:shadow-[0_18px_36px_rgba(15,118,110,0.10)]",
                      "active:scale-[0.99]"
                    )}
                  >
                    <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-[0_10px_24px_rgba(15,118,110,0.08)] md:h-10 md:w-10 md:rounded-2xl", accent)}>
                      <Icon className={cn("h-3.5 w-3.5 md:h-4 md:w-4", iconColor)} />
                    </div>
                    <div className="space-y-1">
                      <span className="block text-body-sm font-semibold leading-tight text-foreground md:text-sm">{label}</span>
                      <span className="block text-micro leading-snug text-muted-foreground/85 md:text-xs md:leading-relaxed">{desc}</span>
                    </div>
                    <span className="mt-auto inline-flex items-center rounded-full border border-[color:var(--gc-border-soft)] px-2 py-0.5 text-nano font-medium text-muted-foreground/75 md:px-2.5 md:py-1 md:text-micro">
                      Usar
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-micro text-muted-foreground/70 md:mt-4 md:text-xs">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          <span>Confidencial e seguro. Revise informacoes importantes.</span>
        </div>
      </div>
    </div>
  );
}

interface ChatContainerProps {
  messages: Message[];
  isLoading: boolean;
  regeneratingMessageId?: string | null;
  editAndResend: (messageId: string, newContent: string) => Promise<void | boolean>;
  deleteMessage: (messageId: string) => Promise<void>;
  recentConversations: Pick<Conversation, "id" | "title" | "updatedAt">[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onOpenConversations: () => void;
}

export function getChatMessageRenderKey(message: Message): string {
  return message.id;
}

function getLatestMessageMarker(message: Message | undefined): string {
  if (!message) return "";

  return [
    message.id,
    message.streamStatus ?? "completed",
    message.reasoningStatus ?? "",
    message.content.length,
    message.reasoningSummary?.length ?? 0,
    message.reasoningText?.length ?? 0,
    message.artifact?.id ?? "",
    message.imageBase64 ? "img" : "",
  ].join(":");
}

export function ChatContainer({
  messages,
  isLoading,
  regeneratingMessageId = null,
  editAndResend,
  deleteMessage,
  recentConversations,
  activeConversationId,
  onSelectConversation,
  onOpenConversations,
}: ChatContainerProps) {
  const openContextPanel = useUIStore((state) => state.openContextPanel);
  const canGenerateImages = useSettingsStore(({ parameters, chatModelCatalog }) => {
    const model = getChatModel(parameters.model, chatModelCatalog);
    return model?.provider !== "anthropic" && model?.supportsResponsesTools !== false;
  });
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  const isLoadingRef = useRef(isLoading);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);
  const regenerateLastMessage = useCallback(() => {
    const list = messagesRef.current;
    const lastAssistantIdx = [...list].reverse().findIndex((m) => m.role === "assistant");
    if (lastAssistantIdx === -1) return;
    const beforeAssistant = list.slice(0, list.length - 1 - lastAssistantIdx);
    const lastUserMsg = [...beforeAssistant].reverse().find((m) => m.role === "user");
    if (!lastUserMsg?.content?.trim()) return;
    void editAndResend(lastUserMsg.id, lastUserMsg.content);
  }, [editAndResend]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isTrackingBottomRef = useRef(true);
  const previousTopRef = useRef(0);
  const initialLoadCompleteRef = useRef(false);
  const scrollFrameRef = useRef<number | null>(null);
  const syncFrameRef = useRef<number | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [hasUnreadUpdates, setHasUnreadUpdates] = useState(false);
  const latestMessageMarkerRef = useRef<string>("");
  const pendingUnreadRef = useRef(false);

  const queueUnreadReset = useCallback(() => {
    window.requestAnimationFrame(() => {
      setHasUnreadUpdates(false);
    });
  }, []);

  const getViewport = useCallback(() => {
    return scrollAreaRef.current?.querySelector<HTMLDivElement>(
      "[data-radix-scroll-area-viewport]"
    ) ?? null;
  }, []);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior | "damped" = "auto") => {
      const container = getViewport();
      if (!container) return;

      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
      }

      if (behavior === "damped") {
        const step = () => {
          if (
            !isTrackingBottomRef.current ||
            container.querySelector(".gc-message-editor")
          ) {
            scrollFrameRef.current = null;
            return;
          }
          const target = Math.max(0, container.scrollHeight - container.clientHeight);
          const diff = target - container.scrollTop;
          if (Math.abs(diff) <= 1.5) {
            container.scrollTop = container.scrollHeight;
            scrollFrameRef.current = null;
            return;
          }
          // Em uma rajada de vários parágrafos, manter o amortecimento
          // dentro da mesma faixa usada para acompanhar o fim da conversa.
          container.scrollTop += Math.max(diff * 0.28, diff - AUTO_SCROLL_THRESHOLD);
          scrollFrameRef.current = window.requestAnimationFrame(step);
        };
        scrollFrameRef.current = window.requestAnimationFrame(step);
        return;
      }

      scrollFrameRef.current = window.requestAnimationFrame(() => {
        // O editor tem prioridade sobre o acompanhamento do fim da conversa,
        // inclusive quando resize/streaming agendou este frame antes de abrir.
        if (container.querySelector(".gc-message-editor")) {
          scrollFrameRef.current = null;
          return;
        }
        if (behavior === "smooth") {
          container.scrollTo({
            top: container.scrollHeight,
            behavior,
          });
        } else {
          container.scrollTop = container.scrollHeight;
        }
        scrollFrameRef.current = null;
      });
    },
    [getViewport]
  );

  const syncScrollState = useCallback(() => {
    const container = getViewport();
    if (!container) return;

    const snapshot = deriveScrollState({
      distanceFromBottom: getDistanceFromBottom(container),
      hasMessages: messagesRef.current.length > 0,
      isTrackingBottom: isTrackingBottomRef.current,
      initialLoadComplete: initialLoadCompleteRef.current,
    });

    if (snapshot.mode === "reading-history") {
      isTrackingBottomRef.current = false;
      container.style.overflowAnchor = "";
      if (pendingUnreadRef.current) {
        pendingUnreadRef.current = false;
        setHasUnreadUpdates(true);
      }
    } else if (snapshot.isNearBottom) {
      isTrackingBottomRef.current = true;
      container.style.overflowAnchor = "none";
      queueUnreadReset();
      pendingUnreadRef.current = false;
    }

    setShowScrollBtn((current) =>
      current === snapshot.shouldShowScrollButton
        ? current
        : snapshot.shouldShowScrollButton
    );
  }, [getViewport, queueUnreadReset]);

  const scheduleScrollStateSync = useCallback(() => {
    if (syncFrameRef.current !== null) {
      cancelAnimationFrame(syncFrameRef.current);
    }

    syncFrameRef.current = window.requestAnimationFrame(() => {
      syncScrollState();
      syncFrameRef.current = null;
    });
  }, [syncScrollState]);

  useEffect(() => {
    initialLoadCompleteRef.current = false;
    isTrackingBottomRef.current = true;
    latestMessageMarkerRef.current = "";
    pendingUnreadRef.current = false;
    queueUnreadReset();
    scheduleScrollStateSync();
  }, [activeConversationId, queueUnreadReset, scheduleScrollStateSync]);

  useEffect(() => {
    const container = getViewport();
    if (!container) return;

    scheduleScrollStateSync();

    previousTopRef.current = container.scrollTop;
    const cancelSmoothTracking = () => {
      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY < 0) {
        isTrackingBottomRef.current = false;
        container.style.overflowAnchor = "";
        cancelSmoothTracking();
      }
    };
    const handleScroll = () => {
      // A fila visual pode continuar aumentando o balão depois do fim do
      // stream. Subir no histórico tem prioridade sobre o próximo resize.
      const movedUp = container.scrollTop < previousTopRef.current;
      previousTopRef.current = container.scrollTop;
      if (movedUp && getDistanceFromBottom(container) > AUTO_SCROLL_THRESHOLD) {
        isTrackingBottomRef.current = false;
        container.style.overflowAnchor = "";
        cancelSmoothTracking();
      }
      syncScrollState();
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    container.addEventListener("wheel", handleWheel, { passive: true });
    container.addEventListener("touchstart", cancelSmoothTracking, { passive: true });

    return () => {
      container.removeEventListener("scroll", handleScroll);
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", cancelSmoothTracking);
    };
  }, [getViewport, scheduleScrollStateSync, syncScrollState]);

  useEffect(() => {
    if (messages.length === 0) {
      initialLoadCompleteRef.current = true;
      isTrackingBottomRef.current = true;
      latestMessageMarkerRef.current = "";
      pendingUnreadRef.current = false;
      queueUnreadReset();
      scheduleScrollStateSync();
      return;
    }

    const container = getViewport();
    const distanceFromBottom = container ? getDistanceFromBottom(container) : 0;
    const snapshot = deriveScrollState({
      distanceFromBottom,
      hasMessages: messages.length > 0,
      isTrackingBottom: isTrackingBottomRef.current,
      initialLoadComplete: initialLoadCompleteRef.current,
    });
    const lastMessage = messages[messages.length - 1];
    const forceAutoScroll = !initialLoadCompleteRef.current || lastMessage?.role === "user";

    if (
      shouldAutoScroll({
        initialLoadComplete: initialLoadCompleteRef.current,
        isTrackingBottom: isTrackingBottomRef.current,
        isNearBottom: snapshot.isNearBottom,
        force: forceAutoScroll,
      })
    ) {
      scrollToBottom("auto");
      isTrackingBottomRef.current = true;
      initialLoadCompleteRef.current = true;
      pendingUnreadRef.current = false;
      queueUnreadReset();
      latestMessageMarkerRef.current = getLatestMessageMarker(lastMessage);
      return;
    }

    const latestMarker = getLatestMessageMarker(lastMessage);
    if (
      initialLoadCompleteRef.current &&
      snapshot.mode === "reading-history" &&
      latestMarker !== latestMessageMarkerRef.current
    ) {
      pendingUnreadRef.current = true;
    }

    latestMessageMarkerRef.current = latestMarker;

    initialLoadCompleteRef.current = true;
    scheduleScrollStateSync();
  }, [
    getViewport,
    isLoading,
    messages,
    queueUnreadReset,
    scheduleScrollStateSync,
    scrollToBottom,
  ]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(() => {
      if (messagesRef.current.length === 0) {
        syncScrollState();
        return;
      }

      const container = getViewport();
      const distance = container ? getDistanceFromBottom(container) : 0;
      // Ao sumir o indicador, o navegador pode reduzir scrollTop até o novo
      // fim. Registrar esse limite antes que a onda cresça e chegue o evento
      // de scroll atrasado, sem confundi-lo com uma subida de quem está lendo.
      if (container && distance <= 1) previousTopRef.current = container.scrollTop;
      const isNearBottom = distance <= AUTO_SCROLL_THRESHOLD;

      if (
        shouldAutoScroll({
          initialLoadComplete: initialLoadCompleteRef.current,
          isTrackingBottom: isTrackingBottomRef.current,
          isNearBottom,
        })
      ) {
        const isStreamingVisually =
          isLoadingRef.current || Boolean(content.querySelector("[data-streaming]"));
        scrollToBottom(isStreamingVisually ? "damped" : "auto");
      } else {
        syncScrollState();
      }
    });

    observer.observe(content);
    return () => observer.disconnect();
  }, [getViewport, scrollToBottom, syncScrollState]);

  useEffect(() => {
    return () => {
      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
      }
      if (syncFrameRef.current !== null) {
        cancelAnimationFrame(syncFrameRef.current);
      }
    };
  }, []);

  const handleSuggestion = useCallback((prompt: string) => {
    const textarea = document.querySelector<HTMLTextAreaElement>("textarea");
    if (textarea) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value"
      )?.set;
      nativeSetter?.call(textarea, prompt);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.focus();
    }
  }, []);

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <ScrollArea ref={scrollAreaRef} className="h-full">
        <div
          ref={contentRef}
          className="gc-chat-thread mx-auto flex w-full flex-col gap-[var(--gc-mobile-chat-content-gap)] px-[var(--gc-mobile-chat-content-x)] py-[var(--gc-mobile-chat-content-y)] md:gap-5 md:px-5 md:py-7"
        >
          {messages.length === 0 ? (
            <WelcomeScreen
              onSuggestionClick={handleSuggestion}
              recentConversations={recentConversations}
              activeConversationId={activeConversationId}
              onSelectConversation={onSelectConversation}
              onOpenConversations={onOpenConversations}
              onOpenContextPanel={() => openContextPanel("activity")}
              canGenerateImages={canGenerateImages}
            />
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((message, idx) => {
                const isLastAssistant =
                  message.role === "assistant" &&
                  !isLoading &&
                  idx === messages.length - 1;
                return (
                  <MessageBubble
                    key={getChatMessageRenderKey(message)}
                    message={message}
                    onEdit={editAndResend}
                    onDelete={deleteMessage}
                    onRegenerate={isLastAssistant ? regenerateLastMessage : undefined}
                  />
                );
              })}
            </AnimatePresence>
          )}

          {regeneratingMessageId && (
            <div
              role="status"
              aria-live="polite"
              className="gc-refined-soft-surface inline-flex w-fit items-center gap-2 self-start rounded-full border border-primary/25 px-3.5 py-1.5 text-xs font-medium text-primary animate-in fade-in slide-in-from-bottom-1 duration-150"
            >
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              <span>Refazendo resposta… histórico anterior protegido</span>
            </div>
          )}

          {isLoading &&
            !regeneratingMessageId &&
            !(
              messages.at(-1)?.role === "assistant" &&
              (messages.at(-1)?.streamStatus === "streaming" ||
                messages.at(-1)?.reasoningStatus === "thinking")
            ) && <TypingIndicator />}
        </div>
      </ScrollArea>

      {showScrollBtn && messages.length > 0 && (
        <Button
          size="icon"
          variant="secondary"
          className={cn(
            "absolute bottom-3 left-1/2 -translate-x-1/2 z-10 md:bottom-4",
            "h-9 w-9 rounded-full shadow-lg md:h-10 md:w-10",
            "bg-background/90 backdrop-blur-sm border",
            "transition-all duration-200 hover:scale-110"
          )}
          onClick={() => {
            isTrackingBottomRef.current = true;
            pendingUnreadRef.current = false;
            setShowScrollBtn(false);
            setHasUnreadUpdates(false);
            scrollToBottom("smooth");
          }}
        >
          <ArrowDown className="h-4 w-4" />
          {hasUnreadUpdates && (
            <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-primary" />
          )}
          <span className="sr-only">Ir para mensagens mais recentes</span>
        </Button>
      )}
    </div>
  );
}
