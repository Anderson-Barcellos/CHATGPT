"use client";

import {
  type KeyboardEvent,
  type ClipboardEvent,
  type DragEventHandler,
  type Ref,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Archive,
  Activity,
  AudioLines,
  Brain,
  CalendarCheck,
  ChevronDown,
  CloudSun,
  FileText,
  ImageIcon,
  Menu,
  Mic,
  Newspaper,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PencilLine,
  Paperclip,
  Search,
  Send,
  Settings,
  StickyNote,
  Square,
  Upload,
  X,
  ClipboardList,
  LoaderCircle,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FadeIn } from "@/components/motion/FadeIn";
import { SlideIn } from "@/components/motion/SlideIn";
import { GPTLogo } from "@/components/ui/gpt-logo";
import { useCommandPaletteContext } from "@/components/command/CommandPaletteProvider";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import {
  CONTEXT_SIDEBAR_BREAKPOINT,
  CONTEXT_EXPANDED_SIDEBAR_BREAKPOINT,
  THREE_COLUMN_FULL_BREAKPOINT,
} from "@/lib/layout/breakpoints";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";
import type { FileAttachment, ResponseMode } from "@/types";

const RESPONSE_MODE_LABELS: Record<ResponseMode, string> = {
  default: "Chat",
  document: "Documento",
  deepsearch_medium: "Deepsearch Medium",
  deepsearch_high: "Deepsearch High",
  quiz: "Quiz",
};

const DESKTOP_RAIL_QUERY = "(min-width: 1024px)";
const DESKTOP_CONTEXT_QUERY = `(min-width: ${CONTEXT_SIDEBAR_BREAKPOINT}px)`;
const EXPANDED_CONTEXT_QUERY = `(min-width: ${CONTEXT_EXPANDED_SIDEBAR_BREAKPOINT}px)`;
const THREE_COLUMN_QUERY = `(min-width: ${THREE_COLUMN_FULL_BREAKPOINT}px)`;
function subscribeDesktopContext(callback: () => void) {
  const queries = [DESKTOP_RAIL_QUERY, DESKTOP_CONTEXT_QUERY, EXPANDED_CONTEXT_QUERY, THREE_COLUMN_QUERY].map((query) =>
    window.matchMedia(query)
  );
  queries.forEach((query) => query.addEventListener("change", callback));
  return () => queries.forEach((query) => query.removeEventListener("change", callback));
}
const getDesktopContextSnapshot = () =>
  window.matchMedia(THREE_COLUMN_QUERY).matches
    ? 3
    : window.matchMedia(EXPANDED_CONTEXT_QUERY).matches
      ? 2
      : window.matchMedia(DESKTOP_CONTEXT_QUERY).matches
        ? 1
        : window.matchMedia(DESKTOP_RAIL_QUERY).matches ? 0 : -1;
const getDesktopContextServerSnapshot = () => 0;

interface WorkspaceFrameV2Props {
  sidebar: ReactNode;
  chat: ReactNode;
  composer: ReactNode;
  contextPanel: ReactNode;
  mobileSidebar: ReactNode;
  mobileContextPanel: ReactNode;
  tabletSidebar?: ReactNode;
  activeConversationTitle: string;
  currentModelName: string;
  onNewConversation: () => void;
  onOpenSettings: () => void;
  exportControl?: ReactNode;
  activeResponseMode?: ResponseMode;
  reasoningLabel?: string;
  artifactCount?: number;
  mobileSidebarOpen?: boolean;
  onMobileSidebarOpenChange?: (open: boolean) => void;
  mobileContextOpen?: boolean;
  onMobileContextOpenChange?: (open: boolean) => void;
}

interface CommandComposerV2Props {
  value: string;
  placeholder: string;
  attachments: FileAttachment[];
  isLoading: boolean;
  waitingToSend?: boolean;
  retryHistory?: () => void;
  isProcessing: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  audioLevel?: number;
  speechSupported: boolean;
  speechStatusLabel: string;
  hasContent: boolean;
  modelName: string;
  reasoningLabel: string;
  hasReasoning: boolean;
  responseMode: ResponseMode;
  modelControl?: ReactNode;
  reasoningControl?: ReactNode;
  proControl?: ReactNode;
  error?: string | null;
  speechError?: string | null;
  fileErrors?: string[];
  recordingDurationLabel?: string | null;
  onValueChange: (value: string) => void;
  textareaRef?: Ref<HTMLTextAreaElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
  onSubmit: () => void;
  onStop: () => void;
  onFileSelect: () => void;
  onImageSelect: () => void;
  onMicrophoneClick: () => void;
  onSelectDocumentMode: (mode: Extract<ResponseMode, "document" | "deepsearch_medium" | "deepsearch_high">) => void;
  onToggleQuiz: () => void;
  onDragEnter?: DragEventHandler<HTMLDivElement>;
  onDragLeave?: DragEventHandler<HTMLDivElement>;
  onDragOver?: DragEventHandler<HTMLDivElement>;
  onDrop?: DragEventHandler<HTMLDivElement>;
  onRemoveAttachment?: (id: string) => void;
  isDragging?: boolean;
}

function IconButton({
  label,
  children,
  className,
  onClick,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          onClick={onClick}
          className={cn(
            "gc-clinical-input-surface size-[var(--gc-mobile-icon-button-size)] rounded-lg border border-[color:var(--gc-border-soft)] text-muted-foreground shadow-[0_1px_4px_rgba(15,23,42,0.05)] hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground md:size-8",
            className
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

type DocumentResponseMode = Extract<ResponseMode, "document" | "deepsearch_medium" | "deepsearch_high">;

/** Modos que devolvem documento no Canvas; mobile (lupa) e desktop (Documento) usam a mesma lista. */
export const COMPOSER_MODE_OPTIONS: { mode: DocumentResponseMode; label: string; icon: typeof FileText }[] = [
  { mode: "document", label: "Documento", icon: FileText },
  { mode: "deepsearch_medium", label: "Deepsearch Medium", icon: Search },
  { mode: "deepsearch_high", label: "Deepsearch High", icon: Search },
];

const COMPOSER_CONTROL_BUTTON_CLASS =
  "border border-[color:var(--gc-composer-control-border)] bg-[var(--gc-composer-control-bg)] text-[var(--gc-composer-control-fg)] hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground";

export function WorkspaceFrameV2({
  sidebar,
  chat,
  composer,
  contextPanel,
  mobileSidebar,
  mobileContextPanel,
  tabletSidebar,
  activeConversationTitle,
  currentModelName,
  onNewConversation,
  onOpenSettings,
  exportControl,
  activeResponseMode,
  reasoningLabel,
  artifactCount,
  mobileSidebarOpen,
  onMobileSidebarOpenChange,
  mobileContextOpen,
  onMobileContextOpenChange,
}: WorkspaceFrameV2Props) {
  const { setOpen: openCommandPalette } = useCommandPaletteContext();
  const openContextPanel = useUIStore((state) => state.openContextPanel);
  const isMobile = useIsMobile();
  const contextDockSpace = useSyncExternalStore(subscribeDesktopContext, getDesktopContextSnapshot, getDesktopContextServerSnapshot);
  useVisualViewport(isMobile);
  const [internalSidebarOpen, setInternalSidebarOpen] = useState(false);
  const sidebarOpen = mobileSidebarOpen ?? internalSidebarOpen;
  const setSidebarOpen = onMobileSidebarOpenChange ?? setInternalSidebarOpen;
  const [internalContextOpen, setInternalContextOpen] = useState(false);
  const [contextExpanded, setContextExpanded] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [desktopSidebarPinnedOpen, setDesktopSidebarPinnedOpen] = useState(false);
  const desktopContext = contextDockSpace >= (contextExpanded ? 2 : 1) && !isMobile;
  const contextOpen = mobileContextOpen ?? internalContextOpen;
  const contextCollapsed = !contextOpen;
  const setContextOpen = onMobileContextOpenChange ?? setInternalContextOpen;
  // Entre 1280px e 1679px, abrir o painel direito auto-recolhe a sidebar esquerda
  // para 52px (salvo se o usuário expandi-la explicitamente), mantendo o chat largo.
  const autoCollapseSidebar = contextOpen && desktopContext && contextDockSpace < 3 && !desktopSidebarPinnedOpen;
  const isDesktopSidebarCompact = desktopSidebarCollapsed || autoCollapseSidebar;
  const handleToggleDesktopSidebar = useCallback(() => {
    if (autoCollapseSidebar) {
      setDesktopSidebarPinnedOpen(true);
      setDesktopSidebarCollapsed(false);
    } else if (desktopSidebarPinnedOpen && contextOpen && contextDockSpace < 3) {
      setDesktopSidebarPinnedOpen(false);
      setDesktopSidebarCollapsed(true);
    } else {
      setDesktopSidebarCollapsed((prev) => !prev);
    }
  }, [autoCollapseSidebar, contextDockSpace, contextOpen, desktopSidebarPinnedOpen]);
  // Flutuante não é modal: Esc fecha, salvo quando outro diálogo está por cima.
  useEffect(() => {
    if (isMobile || desktopContext || !contextOpen) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')) return;
      setContextOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMobile, desktopContext, contextOpen, setContextOpen]);
  useEffect(() => useUIStore.subscribe((state, previous) => {
    if (state.contextPanelOpen && !previous.contextPanelOpen) {
      setSidebarOpen(false);
    }
  }), [setSidebarOpen]);
  const handleFocusComposer = useCallback(() => {
    const composerInput = document.querySelector<HTMLTextAreaElement>(".gc-composer-dock textarea");
    const composerShell = composerInput?.closest("footer");
    composerShell?.scrollIntoView({ behavior: "smooth", block: "end" });
    composerInput?.focus();
  }, []);

  return (
    <div
      className="gc-chat-ui gc-atmosphere-shell gc-device-frame relative overflow-clip text-foreground"
      data-visual-theme="atmosphere-glass"
    >
      <div
        aria-hidden="true"
        className="gc-workspace-backdrop pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 flex h-full flex-col p-[var(--gc-shell-gutter)]">
        <div className="gc-clinical-shell gc-safe-x relative flex min-h-0 flex-1 overflow-hidden border border-[color:var(--gc-border-soft)]">
          {!isMobile && contextDockSpace >= 0 && (
            <aside
              data-workspace-region="sidebar"
              data-sidebar-compact={isDesktopSidebarCompact ? "true" : "false"}
              className={cn(
                "gc-clinical-rail hidden min-h-0 shrink-0 overflow-hidden border-r border-[color:var(--gc-border)] transition-[width] duration-200 ease-out lg:block",
                isDesktopSidebarCompact ? "w-[3.25rem]" : "w-[var(--gc-shell-rail-width)]"
              )}
            >
              <FadeIn duration={0.2} className="h-full">
                {isDesktopSidebarCompact && tabletSidebar ? tabletSidebar : sidebar}
              </FadeIn>
            </aside>
          )}

          {tabletSidebar && !isMobile && contextDockSpace < 0 && (
            <aside
              data-workspace-region="tablet-rail"
              className="gc-clinical-rail hidden min-h-0 w-[3.25rem] shrink-0 overflow-hidden border-r border-[color:var(--gc-border)] md:block lg:hidden"
            >
              <FadeIn duration={0.2} className="h-full">
                {tabletSidebar}
              </FadeIn>
            </aside>
          )}

          <div className="gc-chat-column flex min-h-0 min-w-0 flex-1 flex-col">
            <header className="gc-clinical-header shrink-0 border-b border-[color:var(--gc-border-soft)] gc-safe-top md:border-[color:var(--gc-border)] md:pt-0">
              <div className="gc-header-row relative flex items-center justify-center md:justify-between">
                <IconButton
                  label="Abrir conversas"
                  onClick={() => setSidebarOpen(true)}
                  className="absolute left-[0.6875rem] top-1/2 -translate-y-1/2 border-transparent bg-transparent shadow-none md:hidden"
                >
                  <Menu className="size-[1.15rem]" />
                </IconButton>

                <div className="flex items-center gap-[0.6875rem] md:hidden">
                  <GPTLogo size={36} className="size-[var(--gc-mobile-brand-size)] shrink-0" />
                  <h1 className="gc-header-title text-h3 font-semibold leading-tight tracking-[-0.03em] text-foreground">
                    Gaucho Chat
                  </h1>
                </div>

                <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex md:gap-2.5">
                  <IconButton
                    label="Abrir conversas"
                    onClick={() => setSidebarOpen(true)}
                    className="lg:hidden"
                  >
                    <Menu className="size-4" />
                  </IconButton>
                  <IconButton
                    label={isDesktopSidebarCompact ? "Expandir conversas" : "Recolher conversas"}
                    onClick={handleToggleDesktopSidebar}
                    className="hidden lg:inline-flex"
                  >
                    {isDesktopSidebarCompact ? (
                      <PanelLeftOpen className="size-4" />
                    ) : (
                      <PanelLeftClose className="size-4" />
                    )}
                  </IconButton>
                  <GPTLogo size={36} className="shrink-0" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <h1 title={activeConversationTitle} className="gc-header-title min-w-0 truncate text-h3 font-semibold leading-tight tracking-[-0.02em] text-foreground">
                        {activeConversationTitle}
                      </h1>
                      {activeResponseMode && activeResponseMode !== "default" && (
                        <span className="hidden shrink-0 rounded-md border border-primary/30 bg-primary/12 px-1.5 py-0.5 text-nano font-semibold text-primary sm:inline-flex">
                          {RESPONSE_MODE_LABELS[activeResponseMode]}
                        </span>
                      )}
                    </div>
                    <p className="gc-header-caption flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-micro leading-tight text-muted-foreground">
                      <span className="gc-header-product shrink-0">Gaucho Chat</span>
                      <span aria-hidden="true" className="gc-header-product shrink-0 text-muted-foreground/45">·</span>
                      <span className="min-w-0 truncate font-medium text-foreground/85">
                        {currentModelName}
                      </span>
                      {reasoningLabel && reasoningLabel !== "—" && (
                        <span className="shrink-0 rounded border border-[color:var(--gc-border-soft)] bg-[var(--gc-surface-control)] px-1 text-nano font-medium text-muted-foreground">
                          {reasoningLabel}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Buscar comandos"
                  onClick={() => openCommandPalette(true)}
                  className="gc-header-search gc-clinical-input-surface hidden h-8 shrink-0 items-center gap-2 rounded-xl border border-[color:var(--gc-border-soft)] px-3 text-left text-micro text-muted-foreground transition-colors hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground"
                >
                  <Search className="size-3.5 shrink-0" />
                  <span className="min-w-0 truncate">Buscar comandos…</span>
                  <kbd className="ml-auto shrink-0 whitespace-nowrap rounded-md border border-[color:var(--gc-border-soft)] bg-background/70 px-1.5 py-0.5 font-sans text-nano text-muted-foreground">
                    Cmd K
                  </kbd>
                </button>

                <div className="absolute right-[0.6875rem] top-1/2 flex shrink-0 -translate-y-1/2 items-center gap-0.5 md:static md:translate-y-0 md:gap-1.5">
                  <span className="hidden md:inline-flex">{exportControl ?? null}</span>
                  <IconButton
                    label="Buscar comandos"
                    onClick={() => openCommandPalette(true)}
                    className="gc-header-search-trigger hidden md:inline-flex"
                  >
                    <Search className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Ir para o campo de mensagem"
                    onClick={handleFocusComposer}
                    className="hidden sm:inline-flex"
                  >
                    <PencilLine className="size-4" />
                  </IconButton>
                  <IconButton label="Configurações" onClick={onOpenSettings}>
                    <Settings className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Painel contextual"
                    onClick={() => setContextOpen(!contextOpen)}
                    className="relative hidden md:max-[1280px]:inline-flex"
                  >
                    <PanelRightOpen className="size-4" />
                    {!!artifactCount && artifactCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold leading-none text-primary-foreground">
                        {artifactCount > 9 ? "9+" : artifactCount}
                      </span>
                    )}
                  </IconButton>
                </div>
              </div>

              <div className="gc-clinical-subheader border-t border-[color:var(--gc-border-soft)] px-[0.575rem] pb-[0.575rem] pt-[0.115rem] md:hidden">
                <div data-mobile-primary-nav className="grid h-[var(--gc-mobile-primary-nav-height)] min-h-[3.375rem] grid-cols-[minmax(0,1.3fr)_repeat(5,minmax(0,1fr))] items-center gap-[0.23rem] rounded-[1.15rem] border border-[color:var(--gc-border-soft)] bg-background/84 p-[0.23rem] shadow-[0_9px_22px_rgba(2,24,38,0.12)] max-[360px]:grid-cols-6 max-[360px]:gap-px">
                  <button
                    type="button"
                    onClick={onNewConversation}
                    aria-label="Nova conversa"
                    className="flex h-full min-w-0 flex-col items-center justify-center gap-0.25 rounded-[0.875rem] bg-primary px-1 text-[length:var(--gc-mobile-tab-font-size)] font-semibold text-primary-foreground shadow-[0_9px_20px_rgba(0,70,113,0.22)]"
                  >
                    <Plus className="size-[1.035rem]" />
                    <span className="text-center leading-tight">Nova<span className="gc-new-conversation-suffix"> conversa</span></span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openContextPanel("activity")}
                    className="relative flex h-full flex-col items-center justify-center gap-0.25 rounded-xl text-[length:var(--gc-mobile-tab-font-size)] font-medium text-muted-foreground"
                  >
                    <span className="absolute top-[0.345rem] size-[0.345rem] rounded-full bg-primary" />
                    <Activity className="size-[1.035rem]" />
                    Pulse
                  </button>
                  <button
                    type="button"
                    onClick={() => openContextPanel("discover")}
                    className="flex h-full min-w-0 flex-col items-center justify-center gap-0.25 rounded-xl text-[length:var(--gc-mobile-tab-font-size)] font-medium text-muted-foreground"
                  >
                    <Newspaper className="size-[1.035rem]" />
                    Descobrir
                  </button>
                  <button
                    type="button"
                    onClick={() => openContextPanel("weather")}
                    className="flex h-full min-w-0 flex-col items-center justify-center gap-0.25 rounded-xl text-[length:var(--gc-mobile-tab-font-size)] font-medium text-muted-foreground"
                  >
                    <CloudSun className="size-[1.035rem]" />
                    Tempo
                  </button>
                  <button
                    type="button"
                    onClick={() => openContextPanel("notes")}
                    className="flex h-full flex-col items-center justify-center gap-0.25 rounded-xl text-[length:var(--gc-mobile-tab-font-size)] font-medium text-muted-foreground"
                  >
                    <StickyNote className="size-[1.035rem]" />
                    Notas
                  </button>
                  <button
                    type="button"
                    onClick={() => openContextPanel("pulse")}
                    className="flex h-full flex-col items-center justify-center gap-0.25 rounded-xl text-[length:var(--gc-mobile-tab-font-size)] font-medium text-muted-foreground"
                  >
                    <CalendarCheck className="size-[1.035rem]" />
                    Rotinas
                  </button>
                </div>
              </div>
            </header>

            <main data-workspace-region="chat" className="gc-clinical-canvas min-h-0 flex-1">
              <FadeIn delay={0.04} duration={0.24} className="h-full">
                {chat}
              </FadeIn>
            </main>

            {composer ? (
              <SlideIn from="bottom" distance={10} duration={0.24}>
                {composer}
              </SlideIn>
            ) : null}
          </div>

            {!isMobile && <aside
              data-workspace-region="context"
              data-collapsed={contextCollapsed}
              data-expanded={contextExpanded}
              data-context-mode={desktopContext ? "docked" : "floating"}
              className={cn(
                // O trilho recolhido aparece desde 1280px; aberto, o encaixe considera também a ampliação (1440px).
                "gc-clinical-panel min-h-0 overflow-hidden min-[1280px]:block min-[1280px]:shrink-0 min-[1280px]:border-l min-[1280px]:border-[color:var(--gc-border)] min-[1280px]:transition-[width] min-[1280px]:duration-200",
                contextCollapsed
                  ? "hidden w-[2.85rem]"
                  : cn(
                      !desktopContext && "gc-context-floating",
                      contextExpanded
                        ? "w-[var(--gc-shell-context-expanded-width)]"
                        : "w-[var(--gc-shell-context-width)]"
                    )
              )}
            >
            {contextCollapsed ? (
              <div className="flex h-full flex-col items-center gap-3 py-3">
                <IconButton label="Abrir painel" onClick={() => setContextOpen(true)}>
                  <PanelRightOpen className="size-4" />
                </IconButton>
                <div className="h-px w-6 bg-[var(--gc-border-soft)]" />
                <span className="rotate-90 whitespace-nowrap text-nano font-medium uppercase tracking-eyebrow text-muted-foreground">
                  Painel
                </span>
              </div>
            ) : (
                <div className="flex h-full flex-col">
                  <div className="gc-clinical-section-header flex h-[3.1rem] items-center justify-between border-b border-[color:var(--gc-border)] px-3">
                    <p className="text-body-sm font-semibold text-foreground">Painel operacional</p>
                  <div className="flex items-center gap-1">
                    <IconButton
                      label={contextExpanded ? "Reduzir painel" : "Expandir painel"}
                      onClick={() => setContextExpanded((current) => !current)}
                    >
                      {contextExpanded ? (
                        <Minimize2 className="size-4" />
                      ) : (
                        <Maximize2 className="size-4" />
                      )}
                    </IconButton>
                    <IconButton label="Recolher painel" onClick={() => setContextOpen(false)}>
                      <PanelRightClose className="size-4" />
                    </IconButton>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <SlideIn from="right" distance={12} duration={0.24} className="h-full">
                    {contextPanel}
                  </SlideIn>
                </div>
              </div>
            )}
          </aside>}
        </div>
      </div>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="gc-chat-ui gc-workspace-sheet gc-clinical-rail w-[92vw] max-w-[20rem] gap-0 border-[color:var(--gc-border)] p-0 gc-safe-top gc-safe-left"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Conversas</SheetTitle>
            <SheetDescription>Navegação de conversas do Gaucho Chat.</SheetDescription>
          </SheetHeader>
          {mobileSidebar}
        </SheetContent>
      </Sheet>

      {isMobile && (
        <Sheet open={contextOpen} onOpenChange={setContextOpen}>
          <SheetContent
            side="right"
            showCloseButton={false}
            overlayClassName="gc-context-drawer-overlay"
            className="gc-context-drawer gc-chat-ui gc-workspace-sheet gc-clinical-panel w-full max-w-none gap-0 border-0 p-0 gc-safe-top gc-safe-right sm:max-w-none"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Painel contextual</SheetTitle>
              <SheetDescription>Pulse, Descobrir, Tempo, Notas e Rotinas.</SheetDescription>
            </SheetHeader>
            {mobileContextPanel}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export function CommandComposerV2({
  value,
  placeholder,
  attachments,
  isLoading,
  waitingToSend,
  retryHistory,
  isProcessing,
  isRecording,
  isTranscribing,
  audioLevel = 0,
  speechSupported,
  speechStatusLabel,
  hasContent,
  modelName,
  hasReasoning,
  responseMode,
  modelControl,
  reasoningControl,
  proControl,
  error,
  speechError,
  fileErrors = [],
  recordingDurationLabel,
  onValueChange,
  textareaRef,
  onKeyDown,
  onPaste,
  onSubmit,
  onStop,
  onFileSelect,
  onImageSelect,
  onMicrophoneClick,
  onSelectDocumentMode,
  onToggleQuiz,
  onDragEnter,
  onDragLeave,
  onDragOver,
  onDrop,
  onRemoveAttachment,
  isDragging = false,
}: CommandComposerV2Props) {
  const disabled = isLoading || isTranscribing;
  const statusMessage = error || speechError || fileErrors[0] || null;
  const isDocumentMode = COMPOSER_MODE_OPTIONS.some((option) => option.mode === responseMode);
  const isQuizMode = responseMode === "quiz";
  const modeMenuItems = COMPOSER_MODE_OPTIONS.map(({ mode, label, icon: Icon }) => (
    <DropdownMenuItem key={mode} onClick={() => onSelectDocumentMode(mode)}>
      <Icon
        className={cn(
          "mr-2 size-3.5",
          responseMode === mode ? "text-primary" : "text-muted-foreground"
        )}
      />
      <span className={responseMode === mode ? "text-primary" : ""}>{label}</span>
    </DropdownMenuItem>
  ));

  return (
    <footer className="gc-composer-dock shrink-0 border-t border-[color:var(--gc-border-soft)] bg-background/80 px-[var(--gc-mobile-composer-footer-x)] pb-[var(--gc-mobile-composer-footer-bottom)] pt-[var(--gc-mobile-composer-footer-top)] md:border-t-0 md:bg-transparent md:px-5 md:pb-4 md:pt-0">
      <div className="gc-composer-width mx-auto">
        {waitingToSend && (
          <p role="status" className="mb-2 text-xs text-muted-foreground">
            Conferindo o histórico antes de enviar…
          </p>
        )}
        {statusMessage && (
          <div className="mb-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {statusMessage}
            {retryHistory && (
              <button type="button" onClick={retryHistory} className="ml-2 font-medium underline">
                Tentar novamente
              </button>
            )}
          </div>
        )}

        <div
            className={cn(
              "gc-clinical-composer relative overflow-hidden rounded-[var(--gc-mobile-composer-radius)] border transition-colors md:rounded-[1.3rem]",
              "focus-within:border-primary/35 focus-within:shadow-[0_16px_40px_rgba(14,116,144,0.12)]",
              isDragging && "border-primary/55 bg-primary/8"
            )}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          {isDragging && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70 backdrop-blur-sm">
              <div className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-sm text-primary">
                <Upload className="size-4 animate-bounce" />
                Solte os arquivos aqui
              </div>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={placeholder}
            rows={1}
            disabled={disabled}
            readOnly={isRecording}
            className="min-h-[var(--gc-mobile-textarea-min-height)] max-h-[var(--gc-mobile-textarea-max-height)] w-full resize-none bg-transparent px-[var(--gc-mobile-textarea-px)] pb-[var(--gc-mobile-textarea-pb)] pt-[var(--gc-mobile-textarea-pt)] text-[length:var(--gc-mobile-textarea-font-size)] leading-relaxed outline-none placeholder:text-muted-foreground md:min-h-[42px] md:px-4 md:pb-2 md:pt-3 md:text-sm"
          />

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-2.5 pb-2 md:px-3">
              {attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="flex min-w-0 items-center gap-2 rounded-lg border border-[color:var(--gc-border-soft)] bg-[var(--gc-surface-control)] px-2 py-1.5 text-micro"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <FileText className="size-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block max-w-[8rem] truncate font-medium text-foreground/85">
                      {attachment.name}
                    </span>
                    <span className="block text-nano text-muted-foreground">
                      {formatFileSize(attachment.size)}
                    </span>
                  </span>
                  {onRemoveAttachment && (
                    <button
                      type="button"
                      aria-label={`Remover ${attachment.name}`}
                      onClick={() => onRemoveAttachment(attachment.id)}
                      className="rounded-md p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="gc-composer-strip flex flex-nowrap items-center gap-[var(--gc-mobile-composer-strip-gap)] border-t border-[color:var(--gc-border-soft)] bg-[var(--gc-surface-panel)]/48 px-[var(--gc-mobile-composer-footer-x)] py-[var(--gc-mobile-composer-controls-y)] md:flex-wrap md:gap-2 md:px-3 md:py-1.75">
            {/* Cápsula única no mobile: anexo, modo, modelo, raciocínio, Pro e Rec; no desktop vira `contents`. */}
            <div
              className="gc-composer-controls gc-composer-capsule flex min-w-0 flex-1 items-center md:contents"
              data-recording={isRecording ? "true" : "false"}
              style={isRecording ? {
                boxShadow: `0 0 ${5 + audioLevel * 10}px rgba(251,113,133,${(0.22 + audioLevel * 0.5).toFixed(2)})`,
              } : undefined}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled || isProcessing}
                    aria-label="Adicionar anexos"
                    className={cn(
                      "size-[var(--gc-mobile-composer-control-height)] shrink-0 rounded-full md:size-8 md:rounded-lg",
                      COMPOSER_CONTROL_BUTTON_CLASS
                    )}
                  >
                    {isProcessing ? (
                      <LoaderCircle className="size-[0.9375rem] animate-spin md:size-3.5" />
                    ) : (
                      <>
                        <Plus className="size-[1.0625rem] md:hidden" strokeWidth={2.1} />
                        <Paperclip className="hidden size-3.5 md:block" />
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" collisionPadding={12} className="gc-chat-ui gc-composer-menu min-w-[10.125rem] md:min-w-[11rem]">
                  <DropdownMenuItem onClick={onFileSelect}>
                    <Paperclip className="mr-2 size-3.5 text-muted-foreground" />
                    Arquivo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onImageSelect}>
                    <ImageIcon className="mr-2 size-3.5 text-muted-foreground" />
                    Imagem
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    aria-label="Selecionar modo de resposta"
                    data-active={isQuizMode || isDocumentMode ? "true" : undefined}
                    title={isQuizMode || isDocumentMode ? RESPONSE_MODE_LABELS[responseMode] : "Modos"}
                    className={cn(
                      "size-[var(--gc-mobile-composer-control-height)] shrink-0 rounded-full border p-0 md:hidden",
                      isQuizMode
                        ? "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                        : isDocumentMode
                          ? "border-primary/30 bg-primary/12 text-primary"
                          : COMPOSER_CONTROL_BUTTON_CLASS
                    )}
                  >
                    {isQuizMode ? (
                      <ClipboardList className="size-[0.9375rem]" />
                    ) : isDocumentMode ? (
                      <FileText className="size-[0.9375rem]" />
                    ) : (
                      <Search className="size-[0.9375rem]" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" collisionPadding={12} className="gc-chat-ui gc-composer-menu min-w-[11rem] md:min-w-[12rem]">
                  {modeMenuItems}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onToggleQuiz}>
                    <ClipboardList
                      className={cn(
                        "mr-2 size-3.5",
                        isQuizMode ? "text-amber-600 dark:text-amber-300" : "text-muted-foreground"
                      )}
                    />
                    <span className={isQuizMode ? "text-amber-700 dark:text-amber-300" : ""}>Quiz</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {modelControl ?? (
                <button
                  type="button"
                  data-composer-segment="model"
                  className={cn(
                    "flex h-[var(--gc-mobile-composer-control-height)] max-w-[6rem] items-center gap-1 rounded-lg px-1.5 text-[length:var(--gc-mobile-control-font-size)] font-medium md:h-8 md:max-w-[6.5rem] md:text-nano",
                    COMPOSER_CONTROL_BUTTON_CLASS
                  )}
                >
                  <span className="truncate">{modelName}</span>
                  <ChevronDown className="size-3.5 shrink-0" />
                </button>
              )}

              {hasReasoning && (
                reasoningControl ?? (
                  <button
                    type="button"
                    aria-label="Ajustar nível de raciocínio"
                    className={cn(
                      "flex size-[var(--gc-mobile-composer-control-height)] items-center justify-center rounded-lg p-0 md:h-8 md:w-8 md:rounded-lg",
                      COMPOSER_CONTROL_BUTTON_CLASS
                    )}
                  >
                    <Brain className="size-3.5" />
                  </button>
                )
              )}

              {proControl}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isLoading || isTranscribing || (!speechSupported && !isRecording)}
                onClick={onMicrophoneClick}
                aria-label={isRecording ? "Encerrar gravação" : "Gravar áudio"}
                aria-pressed={isRecording}
                data-composer-segment="voice"
                className={cn(
                  "flex h-[var(--gc-mobile-composer-control-height)] min-w-[var(--gc-mobile-composer-control-height)] shrink-0 items-center justify-center gap-[0.25rem] rounded-full border px-[0.6rem] text-[length:var(--gc-mobile-control-font-size)] font-semibold tabular-nums transition-shadow has-[>svg]:px-[0.6rem] max-[359px]:px-0 md:hidden",
                  isRecording && "min-w-[3.6rem]",
                  isRecording
                    ? "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                    : isTranscribing
                      ? "border-primary/25 bg-primary/10 text-primary"
                      : COMPOSER_CONTROL_BUTTON_CLASS
                )}
              >
                {isTranscribing ? (
                  <LoaderCircle className="size-[0.875rem] animate-spin" />
                ) : isRecording ? (
                  <AudioLines
                    aria-hidden="true"
                    className="size-[0.875rem] origin-center animate-pulse transition-transform duration-150 motion-reduce:!animate-none motion-reduce:!transform-none"
                    style={{ transform: `scaleY(${0.75 + audioLevel * 0.45})` }}
                  />
                ) : (
                  <Mic className="size-[0.875rem]" />
                )}
                <span className={cn(!isRecording && "max-[359px]:sr-only")}>
                  {isRecording ? recordingDurationLabel ?? "Rec" : "Rec"}
                </span>
              </Button>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  className={cn(
                    "hidden h-8 rounded-lg border px-2 text-micro md:flex",
                    isDocumentMode
                      ? "border-primary/25 bg-primary/10 text-primary"
                      : COMPOSER_CONTROL_BUTTON_CLASS
                  )}
                >
                  <FileText className="mr-1 size-3.5" />
                  {isDocumentMode ? RESPONSE_MODE_LABELS[responseMode] : "Documento"}
                  <ChevronDown className="ml-1 size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top" className="gc-chat-ui gc-workspace-type min-w-[14rem]">
                {modeMenuItems}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={onToggleQuiz}
              className={cn(
                "hidden h-8 rounded-lg border px-2 text-micro md:flex",
                isQuizMode
                  ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : COMPOSER_CONTROL_BUTTON_CLASS
              )}
            >
              <ClipboardList className="mr-1 size-3.5" />
              Quiz
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isLoading || isTranscribing || (!speechSupported && !isRecording)}
              onClick={onMicrophoneClick}
              aria-label={isRecording ? "Encerrar gravação" : "Gravar áudio"}
              style={isRecording ? {
                boxShadow: `0 0 ${8 + audioLevel * 14}px rgba(251,113,133,${(0.3 + audioLevel * 0.6).toFixed(2)})`,
              } : undefined}
              className={cn(
                "hidden h-8 rounded-lg border px-2 text-micro transition-shadow md:flex",
                isRecording
                  ? "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  : isTranscribing
                    ? "border-primary/25 bg-primary/10 text-primary"
                    : COMPOSER_CONTROL_BUTTON_CLASS
              )}
            >
              {isTranscribing ? (
                <LoaderCircle className="mr-1 size-3.5 animate-spin" />
              ) : (
                <Mic className={cn("mr-1 size-3.5", isRecording && "animate-pulse")} />
              )}
              <span className="hidden sm:inline">{speechStatusLabel}</span>
              {recordingDurationLabel && (
                <span className="tabular-nums">{recordingDurationLabel}</span>
              )}
            </Button>

            <div className="flex shrink-0 items-center md:ml-auto md:gap-1.5">
              {isLoading ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onStop}
                  aria-label={waitingToSend ? "Cancelar envio pendente" : "Parar geração"}
                  className="size-[var(--gc-mobile-composer-send-size)] rounded-full p-0 text-[length:var(--gc-mobile-send-font-size)] max-[359px]:has-[>svg]:px-0 min-[360px]:w-auto min-[360px]:px-3 md:h-8 md:rounded-lg md:px-3 md:text-xs"
                >
                  <Square className="size-3.5 min-[360px]:mr-1.5" />
                  <span className="hidden min-[360px]:inline">{waitingToSend ? "Cancelar" : "Parar"}</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={!!retryHistory || !hasContent || isRecording || isProcessing || isTranscribing}
                  onClick={onSubmit}
                  aria-label={isTranscribing ? "Transcrevendo áudio" : "Enviar mensagem"}
                  className="size-[var(--gc-mobile-composer-send-size)] rounded-full bg-primary p-0 text-primary-foreground shadow-[0_8px_20px_rgba(15,118,110,0.24)] hover:bg-primary/90 disabled:opacity-30 disabled:shadow-none md:h-8 md:w-auto md:rounded-lg md:px-3 md:text-xs"
                >
                  {isTranscribing ? (
                    <LoaderCircle className="size-4 animate-spin md:size-3.5" />
                  ) : (
                    <Send className="size-4 md:size-3.5" />
                  )}
                </Button>
              )}
            </div>
          </div>

        </div>

        <div className="mt-1.5 hidden items-center gap-2 text-nano text-muted-foreground md:flex">
          <Archive className="size-3" />
          <span>Enter envia · Shift+Enter quebra linha · arraste arquivos ou cole imagens</span>
        </div>
      </div>
    </footer>
  );
}
