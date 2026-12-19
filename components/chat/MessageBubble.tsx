"use client";

import { memo, useState, useCallback, useRef, useEffect, type ComponentType } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MessageContent } from "./MessageContent";
import { ReasoningPanel } from "./ReasoningPanel";
import { Message } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/useIsMobile";
import { Pencil, X, Send, Globe, ExternalLink, Trash2, MoreHorizontal, FileIcon, FileText, Sparkles } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ClaudeIcon, DeepSeekIcon, OpenAIIcon } from "@/components/ui/icons";
import { QuickActionsBar } from "@/components/chat/QuickActionsBar";
import { useNotes } from "@/hooks/useNotes";
import { StickyNote } from "lucide-react";
import { useUIStore } from "@/stores/uiStore";
import { useChatStore } from "@/stores/chatStore";
import { useMessageLongPress } from "@/hooks/useMessageLongPress";
import { getChatModel, inferChatModelProvider, type ChatModelProvider } from "@/lib/models/chatModelCatalog";

interface MessageBubbleProps {
  message: Message;
  onEdit?: (id: string, newContent: string) => void | boolean | Promise<void | boolean>;
  editDisabled?: boolean;
  onDelete?: (id: string) => void;
  onRegenerate?: () => void;
}

const APP_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const USER_AVATAR_SRC = `${APP_BASE_PATH}/images/anders-avatar.png`;

const ASSISTANT_PROVIDER_BADGES: Record<
  ChatModelProvider,
  { label: string; letter: string; Icon?: ComponentType<{ className?: string }> }
> = {
  openai: { label: "OpenAI", letter: "O", Icon: OpenAIIcon },
  anthropic: { label: "Anthropic · Claude", letter: "A", Icon: ClaudeIcon },
  deepseek: { label: "DeepSeek", letter: "D", Icon: DeepSeekIcon },
  google: { label: "Google · Gemini", letter: "G" },
};

export function getAssistantProvider(modelId?: string): ChatModelProvider {
  return modelId ? getChatModel(modelId)?.provider ?? inferChatModelProvider(modelId) ?? "openai" : "openai";
}

export function getWebSearchIndicatorStatus(
  message: Pick<Message, "isSearching" | "didSearch">
): "searching" | "completed" | null {
  if (message.isSearching) return "searching";
  if (message.didSearch) return "completed";
  return null;
}

function formatTime(date: Date): string {
  try {
    return new Date(date).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export const MessageBubble = memo(function MessageBubble({ message, onEdit, onDelete, onRegenerate, editDisabled = false }: MessageBubbleProps) {
  const shouldReduceMotion = useReducedMotion();
  // No celular a animação `layout` por balão custa GPU durante a rolagem e o streaming.
  const isMobile = useIsMobile();
  const isUser = message.role === "user";
  const assistantProvider = getAssistantProvider(message.modelId);
  const assistantProviderBadge = ASSISTANT_PROVIDER_BADGES[assistantProvider];
  const webSearchStatus = getWebSearchIndicatorStatus(message);
  const { appendToNotes } = useNotes();
  const openContextPanel = useUIStore((state) => state.openContextPanel);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchorOffscreen, setMenuAnchorOffscreen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const editRef = useRef<HTMLTextAreaElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  // Só o componente de prosa anuncia uma fila visual. Canvas e imagens não o montam.
  const [isVisuallyStreaming, setIsVisuallyStreaming] = useState(false);
  const handleVisualStreamingChange = useCallback((active: boolean) => {
    setIsVisuallyStreaming(active);
  }, []);
  const liveEditDisabled = useChatStore((state) => (isEditing ? state.isStreaming : false));
  const effectiveEditDisabled = editDisabled || liveEditDisabled;
  const openMenu = useCallback(() => {
    const bounds = menuTriggerRef.current?.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? window.innerHeight);
    setMenuAnchorOffscreen(Boolean(bounds && (bounds.top < top || bounds.bottom > bottom)));
    setMenuOpen(true);
    navigator.vibrate?.(30);
  }, []);
  const longPress = useMessageLongPress(!isEditing && Boolean(onEdit || onDelete), openMenu);
  const deleteTitle = isUser ? "Excluir este turno?" : "Excluir esta resposta?";
  const deleteDescription = isUser
    ? "Isso remove a tua mensagem e a resposta gerada a partir dela. Use editar se tu quiser refazer esse ponto da conversa."
    : "Isso remove somente esta resposta do assistente desta conversa.";
  const deleteLabel = isUser ? "Excluir turno" : "Excluir resposta";

  useEffect(() => {
    if (!isEditing || !editRef.current) return;
    const textarea = editRef.current;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
    textarea.focus({ preventScroll: true });
    let frame: number | null = null;
    const reveal = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const panel = editPanelRef.current;
        const viewport = panel?.closest<HTMLElement>("[data-radix-scroll-area-viewport]");
        if (!panel || !viewport) return;
        const area = viewport.getBoundingClientRect();
        const bounds = panel.getBoundingClientRect();
        if (bounds.top < area.top + 8) viewport.scrollTop += bounds.top - area.top - 8;
        else if (bounds.bottom > area.bottom - 8) viewport.scrollTop += bounds.bottom - area.bottom + 8;
      });
    };
    reveal();
    window.visualViewport?.addEventListener("resize", reveal);
    window.visualViewport?.addEventListener("scroll", reveal);
    textarea.addEventListener("focus", reveal);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("resize", reveal);
      window.visualViewport?.removeEventListener("scroll", reveal);
      textarea.removeEventListener("focus", reveal);
    };
  }, [isEditing]);

  const handleSaveEdit = useCallback(async () => {
    if (!editContent.trim() || !onEdit || effectiveEditDisabled || editPending) return;
    setEditPending(true);
    setEditError(null);
    try {
      const accepted = await onEdit(message.id, editContent.trim());
      if (accepted === false) setEditError("Não consegui reenviar. Teu texto está preservado para tentar novamente.");
      else setIsEditing(false);
    } catch {
      setEditError("Não consegui reenviar. Teu texto está preservado para tentar novamente.");
    } finally { setEditPending(false); }
  }, [editContent, message.id, onEdit, effectiveEditDisabled, editPending]);

  const handleCancelEdit = useCallback(() => {
    setEditContent(message.content);
    setIsEditing(false);
  }, [message.content]);

  const handlePulseDraft = useCallback(() => {
    openContextPanel("pulse");
    window.dispatchEvent(
      new CustomEvent("gaucho:pulse-draft-from-text", {
        detail: { text: message.content },
      })
    );
  }, [message.content, openContextPanel]);

  return (
    <motion.div
      layout={false}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.15,
        ease: [0.2, 0, 0, 1],
      }}
      className={cn(
        "gc-message-row group flex gap-[0.46rem] md:gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
      data-message-id={message.id}
    >
      <div className={cn("gc-message-frame w-full max-w-full min-w-0", isUser && "order-first")}>
        <Card
          data-pressing={longPress.pressing || undefined}
          className={cn(
            "gc-message-card relative w-full min-w-0 gap-0 overflow-hidden break-words border px-3 py-2.5 text-left text-body-sm leading-relaxed md:px-5 md:py-4 md:text-body",
            isUser
              ? "gc-user-bubble rounded-2xl rounded-br-md"
              : "gc-assistant-bubble rounded-[1.6rem] rounded-bl-md text-foreground/90"
          )}
          onTouchStart={longPress.onTouchStart}
          onTouchEnd={longPress.onTouchEnd}
          onTouchMove={longPress.onTouchMove}
          onTouchCancel={longPress.onTouchCancel}
          onContextMenu={longPress.onContextMenu}
        >
          {!isUser && (
            <div className="gc-bubble-header">
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className="gc-message-avatar gc-message-avatar-inside gc-refined-accent-surface flex size-6 shrink-0 items-center justify-center rounded-lg border shadow-[0_6px_18px_rgba(0,70,113,0.16)] md:size-7 md:rounded-xl"
                  title={assistantProviderBadge.label}
                >
                  {assistantProviderBadge.Icon ? (
                    <assistantProviderBadge.Icon className="size-3.5 text-primary md:size-4" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-4 items-center justify-center rounded-full bg-[var(--gc-surface-control)] text-[0.68rem] font-semibold leading-none text-foreground md:size-[1.125rem] md:text-xs"
                    >
                      {assistantProviderBadge.letter}
                    </span>
                  )}
                  <span className="sr-only">Provider: {assistantProviderBadge.label}</span>
                </div>
                <span className="truncate text-nano font-semibold tracking-tight text-muted-foreground/85 md:text-micro">
                  {assistantProviderBadge.label}
                </span>
              </div>
            </div>
          )}

          {message.attachments && message.attachments.length > 0 && !isEditing && (
            <div className="mb-2 space-y-1.5 md:space-y-2">
              {message.attachments.some((a) => a.type === "image") && (
                <div className={cn(
                  "flex flex-wrap gap-1.5",
                  message.attachments.filter((a) => a.type === "image").length === 1 ? "max-w-[280px]" : ""
                )}>
                  {message.attachments
                    .filter((a) => a.type === "image")
                    .map((att) => (
                      /* eslint-disable-next-line @next/next/no-img-element -- data URI thumbnail */
                      <img
                        key={att.id}
                        src={att.dataUrl || att.thumbnailUrl}
                        alt={att.name}
                        className={cn(
                          "rounded-lg object-cover shadow-sm",
                          message.attachments!.filter((a) => a.type === "image").length === 1
                            ? "w-full max-h-[220px] md:max-h-[240px]"
                            : "h-16 w-16 md:h-20 md:w-20"
                        )}
                      />
                    ))}
                </div>
              )}
              {message.attachments.some((a) => a.type !== "image") && (
                <div className="flex flex-wrap gap-1.5">
                  {message.attachments
                    .filter((a) => a.type !== "image")
                    .map((att) => (
                      <div
                        key={att.id}
                        className={cn(
                          "flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-nano md:text-micro",
                          isUser
                            ? "border-white/15 bg-white/15 text-white/90"
                            : "gc-refined-soft-surface text-foreground/75"
                        )}
                      >
                        {att.type === "pdf" ? (
                          <FileIcon className="h-3 w-3 shrink-0" />
                        ) : (
                          <FileText className="h-3 w-3 shrink-0" />
                        )}
                        <span className="max-w-[140px] truncate">{att.name}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {isEditing ? (
            <div ref={editPanelRef} className="gc-message-editor flex flex-col gap-2">
              <textarea
                aria-label="Editar mensagem"
                disabled={editPending}
                ref={editRef}
                value={editContent}
                onChange={(e) => {
                  setEditContent(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${e.target.scrollHeight}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isMobile && !e.nativeEvent.isComposing) { e.preventDefault(); void handleSaveEdit(); }
                  if (e.key === "Escape") handleCancelEdit();
                }}
                className="min-h-[var(--gc-mobile-textarea-min-height)] w-full resize-none rounded-lg bg-background/50 px-[var(--gc-mobile-textarea-px)] pb-[var(--gc-mobile-textarea-pb)] pt-[var(--gc-mobile-textarea-pt)] text-body-sm leading-relaxed text-foreground outline-none ring-1 ring-primary/30 focus:ring-primary/60 md:min-h-[40px] md:p-2 md:text-sm"
              />
              <p className="text-micro leading-relaxed text-muted-foreground/80">
                {effectiveEditDisabled ? "Aguarde a resposta terminar para reenviar. Teu texto está preservado." : "Ao salvar, o chat refaz a conversa a partir desta mensagem."}
              </p>
              {editError && <p role="alert" className="text-xs text-destructive">{editError}</p>}
              <div className="flex justify-end gap-1.5">
                <Button variant="ghost" size="sm" disabled={editPending} className="h-10 px-3 text-xs md:h-7 md:px-2" onClick={handleCancelEdit}>
                  <X className="h-3 w-3 mr-1" />Cancelar
                </Button>
                <Button size="sm" className="h-10 px-3 text-xs md:h-7 md:px-2" onClick={() => void handleSaveEdit()} disabled={!editContent.trim() || effectiveEditDisabled || editPending}>
                  <Send className="h-3 w-3 mr-1" />Enviar
                </Button>
              </div>
            </div>
          ) : isUser ? (
            <div className="gc-user-bubble-row flex items-start gap-2.5">
              <div className="gc-message-avatar-inside mt-0.5 flex size-[1.6rem] shrink-0 items-center justify-center overflow-hidden rounded-[0.46rem] border border-[color:var(--gc-bubble-user-border)] bg-[var(--gc-surface-control)] shadow-[0_4px_12px_rgba(2,24,38,0.22)] md:size-7 md:rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element -- small local avatar */}
                <img
                  src={USER_AVATAR_SRC}
                  alt="Anders"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <MessageContent message={message} />
              </div>
            </div>
          ) : (
            <>
              {!message.isGeneratingImage && <ReasoningPanel message={message} />}
              <MessageContent
                message={message}
                onVisualStreamingChange={handleVisualStreamingChange}
              />
            </>
          )}

          {webSearchStatus && (
            <div className="gc-refined-soft-surface mt-3 flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-nano">
              <Globe
                className={cn(
                  "h-4 w-4 text-emerald-500",
                  webSearchStatus === "searching" && "animate-pulse"
                )}
              />
              <span
                className={cn(
                  "font-medium text-emerald-600 dark:text-emerald-400",
                  webSearchStatus === "searching" && "animate-pulse"
                )}
              >
                {webSearchStatus === "searching"
                  ? "Pesquisando na web..."
                  : "Pesquisa na web concluída"}
              </span>
              {webSearchStatus === "searching" && (
                <div className="flex gap-1 ml-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500/60 animate-bounce"
                      style={{ animationDelay: `${i * 0.2}s`, animationDuration: "1.2s" }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {message.citations && message.citations.length > 0 && (
            <div className="gc-refined-citation-surface mt-4 rounded-2xl border px-3 py-3 md:px-4">
              <div className="flex items-center gap-1 text-nano font-semibold text-muted-foreground/60 uppercase tracking-label">
                <Globe className="h-2 w-2" />
                Referências
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {message.citations.map((cite, i) => (
                  <a
                    key={i}
                    href={cite.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-micro font-medium leading-none transition-colors",
                      "gc-refined-chip hover:border-primary/25 hover:text-primary",
                      "max-w-[180px] truncate"
                    )}
                    title={cite.url}
                  >
                    <span className="shrink-0 text-nano font-semibold text-primary/80">
                      [{i + 1}]
                    </span>
                    <ExternalLink className="h-1.5 w-1.5 shrink-0" />
                    {cite.title || new URL(cite.url).hostname}
                  </a>
                ))}
              </div>
            </div>
          )}
        </Card>

        <div className={cn(
          "gc-message-meta mt-2 flex items-center gap-2 px-1 text-xs text-muted-foreground/60",
          isUser ? "justify-end" : "justify-start"
        )}>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-1 text-micro font-medium",
              isUser
                ? "gc-user-meta-chip"
                : "gc-refined-chip"
            )}
          >
            {formatTime(message.timestamp)}
          </span>
          {!isEditing && (onEdit || onDelete) && (
            <DropdownMenu open={menuOpen} onOpenChange={(open) => {
              setMenuOpen(open);
              if (!open) setMenuAnchorOffscreen(false);
            }}>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={menuTriggerRef}
                  variant="ghost"
                  size="icon-xs"
                  className={cn(
                    "rounded-full text-muted-foreground/70 hover:text-foreground",
                    "opacity-70 transition-opacity md:opacity-0 md:group-hover:opacity-100"
                  )}
                >
                  <MoreHorizontal className="h-3 w-3" />
                  <span className="sr-only">Acoes da mensagem</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align={isUser ? "end" : "start"}
                // Radix só desloca no eixo paralelo ao lado. Para uma âncora fora
                // da tela, o lado lateral permite limitar a posição vertical.
                side={menuAnchorOffscreen ? "right" : "bottom"}
                sticky={menuAnchorOffscreen ? "always" : "partial"}
                collisionPadding={8}
                className="gc-chat-ui w-52 gc-workspace-type"
              >
                {isUser && onEdit && (
                  <DropdownMenuItem
                    disabled={editDisabled}
                    onClick={() => {
                      setEditError(null);
                      setEditContent(message.content);
                      setIsEditing(true);
                      setMenuOpen(false);
                    }}
                    className="gap-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar e refazer daqui
                  </DropdownMenuItem>
                )}
                {!isUser && message.content && (
                  <DropdownMenuItem
                    onClick={() => {
                      appendToNotes(message.content, message.id);
                      setMenuOpen(false);
                    }}
                    className="gap-2 text-xs"
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                    Adicionar à nota
                  </DropdownMenuItem>
                )}
                {message.content && (
                  <DropdownMenuItem
                    onClick={() => {
                      setMenuOpen(false);
                      handlePulseDraft();
                    }}
                    className="gap-2 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Criar Pulse
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem
                    onClick={() => {
                      setDeleteDialogOpen(true);
                      setMenuOpen(false);
                    }}
                    className="gap-2 text-xs text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isUser ? "Excluir este turno" : "Excluir esta resposta"}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {!isUser &&
          message.streamStatus !== "streaming" &&
          (!isVisuallyStreaming || message.artifact || message.imageBase64) &&
          (message.content ||
            (message.artifact?.kind === "document" ? message.artifact.content : "")) && (
          <div
            className="gc-message-quick-actions gc-refined-action-surface mt-[0.46rem] animate-in fade-in slide-in-from-bottom-1 duration-200 rounded-2xl border px-2.5 py-2 md:mt-2 md:px-3"
          >
            <QuickActionsBar
              content={
                message.artifact?.kind === "document"
                  ? message.artifact.content
                  : message.content
              }
              messageId={message.id}
              streamStatus={message.streamStatus}
              onRegenerate={onRegenerate}
              alwaysVisible
              className="w-full justify-start"
            />
          </div>
        )}
      </div>

      {onDelete && (
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={deleteTitle}
          description={deleteDescription}
          confirmLabel={deleteLabel}
          onConfirm={() => onDelete(message.id)}
        />
      )}
    </motion.div>
  );
});
