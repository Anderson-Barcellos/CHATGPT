"use client";

import {
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Brain,
  ChevronDown,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CommandComposerV2 } from "@/components/workspace-v2/WorkspaceLayoutV2";
import { useFileAttachments } from "@/hooks/useFileAttachments";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useSettingsStore } from "@/stores/settingsStore";
import { useDraftField } from "@/stores/composerDrafts";
import { useSpeechToText } from "@/hooks/useSpeechToText";
import {
  getSupportedReasoningEfforts,
  isDeepSeekModel,
  MODELS,
  modelSupportsReasoningMode,
} from "@/lib/models/modelConfig";
import { getChatModel } from "@/lib/models/chatModelCatalog";
import { resolveDeepsearchProfile } from "@/lib/chat/deepsearchConfig";
import { resolveDocumentFallbackProfile } from "@/lib/chat/documentConfig";
import { canSubmitComposerMessage } from "@/lib/chat/composerSubmit";
import { composeSpeechTranscriptPreview } from "@/lib/chat/speechComposer";
import {
  QUIZ_FORCED_MODEL,
  QUIZ_FORCED_REASONING_EFFORT,
  QUIZ_MIN_QUESTION_COUNT,
} from "@/lib/artifacts/quizArtifacts";
import { cn } from "@/lib/utils";
import type { ReasoningEffort, ResponseMode, SendMessageOptions } from "@/types";

const REASONING_OPTIONS: { value: ReasoningEffort; label: string; desc: string }[] = [
  { value: "none", label: "Sem", desc: "Resposta direta" },
  { value: "minimal", label: "Minimo", desc: "Pensamento minimo" },
  { value: "low", label: "Baixo", desc: "Raciocinio leve" },
  { value: "medium", label: "Medio", desc: "Equilibrado" },
  { value: "high", label: "Alto", desc: "Raciocinio profundo" },
  { value: "xhigh", label: "Muito alto", desc: "Analise exaustiva" },
  { value: "max", label: "Maximo", desc: "Qualidade extrema" },
];

const REASONING_OPACITY: Record<ReasoningEffort, number> = {
  none: 0.3,
  minimal: 0.38,
  low: 0.45,
  medium: 0.6,
  high: 0.8,
  xhigh: 0.9,
  max: 1,
};

const IMAGE_ATTACHMENT_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const FILE_ATTACHMENT_ACCEPT =
  "application/pdf,.txt,.md,.csv,.json,.xml,.log,.yaml,.yml,.toml,.ini,.sh,.py,.js,.ts,.tsx,.jsx,.html,.css";
const DEFAULT_ATTACHMENT_ACCEPT = `${IMAGE_ATTACHMENT_ACCEPT},${FILE_ATTACHMENT_ACCEPT}`;

interface CommandComposerContainerV2Props {
  sendMessage: (content: string, options?: SendMessageOptions) => Promise<boolean>;
  stopGeneration: () => void;
  isLoading: boolean;
  waitingToSend?: boolean;
  retryHistory?: () => void;
  error: string | null;
  responseMode?: ResponseMode;
  onResponseModeChange?: (mode: ResponseMode) => void;
}

function formatRecordingDuration(durationMs: number) {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export const CommandComposerContainerV2 = memo(function CommandComposerContainerV2({
  sendMessage,
  stopGeneration,
  isLoading,
  waitingToSend,
  retryHistory,
  error,
  responseMode: externalResponseMode,
  onResponseModeChange,
}: CommandComposerContainerV2Props) {
  const isMobile = useIsMobile();
  const [input, setInput] = useDraftField("text");
  const [internalResponseMode, setInternalResponseMode] = useDraftField("mode");
  const responseMode = externalResponseMode ?? internalResponseMode;
  const setResponseMode = onResponseModeChange ?? setInternalResponseMode;
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const speechInputBaseRef = useRef("");
  const speechActionRef = useRef(false);
  const handleTranscriptPreview = useCallback((preview: string) => {
    setInput(
      composeSpeechTranscriptPreview(speechInputBaseRef.current, preview)
    );
  }, [setInput]);
  const {
    attachments,
    isProcessing,
    errors: fileErrors,
    addFiles,
    removeFile,
    clearFiles,
  } = useFileAttachments();
  const {
    audioLevel,
    error: speechError,
    isSupported: speechSupported,
    recordingDurationMs,
    status: speechStatus,
    toggleRecording,
  } = useSpeechToText({ onTranscriptPreview: handleTranscriptPreview });
  const { parameters, updateParameters, chatModelCatalog } = useSettingsStore();

  const modelList = chatModelCatalog.rows.filter((row) => row.visible).map((row) => row.model);
  const currentModel = getChatModel(parameters.model, chatModelCatalog);
  const supportedReasoningEfforts = getSupportedReasoningEfforts(parameters.model, currentModel);
  const hasReasoning = supportedReasoningEfforts.length > 0;
  const isDeepsearchMode =
    responseMode === "deepsearch_medium" || responseMode === "deepsearch_high";
  const documentFallback =
    responseMode === "document"
      ? resolveDocumentFallbackProfile(parameters.model, currentModel)
      : null;
  const usesDocumentFallback = documentFallback !== null;
  const isDeepSeekSelected = isDeepSeekModel(parameters.model);
  const fixedReasoningEffort = currentModel?.fixedReasoningEffort;
  const hasProMode =
    modelSupportsReasoningMode(parameters.model, "pro", currentModel) &&
    responseMode !== "quiz" &&
    !isDeepsearchMode;
  const deepsearchModelId = resolveDeepsearchProfile(
    responseMode === "deepsearch_high" ? "deepsearch_high" : "deepsearch_medium"
  ).model;
  const effectiveModelId = isDeepsearchMode
    ? deepsearchModelId
    : documentFallback?.model ?? parameters.model;
  const displayModel = getChatModel(effectiveModelId, chatModelCatalog) ?? currentModel;
  const deepsearchModelLabel = MODELS[deepsearchModelId]?.name ?? deepsearchModelId;
  const documentFallbackLabel = documentFallback
    ? `${displayModel?.name ?? documentFallback.model} com Raciocínio médio`
    : null;
  const effectiveReasoningEffort =
    documentFallback?.reasoningEffort ?? parameters.reasoningEffort;
  const effectiveSupportedReasoningEfforts = documentFallback
    ? [documentFallback.reasoningEffort]
    : supportedReasoningEfforts;
  const currentReasoning = REASONING_OPTIONS.find(
    (option) => option.value === effectiveReasoningEffort
  );
  const isRecording = speechStatus === "recording";
  const isTranscribing = speechStatus === "transcribing";
  const hasContent = input.trim().length > 0 || attachments.length > 0;
  const speechStatusLabel = useMemo(() => {
    if (isRecording) return "Gravando";
    if (isTranscribing) return "Transcrevendo";
    if (speechStatus === "error") return "Falha";
    return "Voz";
  }, [isRecording, isTranscribing, speechStatus]);

  const placeholder = isRecording
    ? "Gravando teu audio..."
    : responseMode === "document"
    ? "Descreva o documento que tu quer elaborar..."
    : responseMode === "deepsearch_medium"
    ? "Descreva o tema da pesquisa (Deepsearch Medium)..."
    : responseMode === "deepsearch_high"
    ? "Descreva o tema da pesquisa (Deepsearch High)..."
    : responseMode === "quiz"
    ? `Descreva o assunto do quiz. O modo quiz entrega no minimo ${QUIZ_MIN_QUESTION_COUNT} questoes...`
    : attachments.length > 0
    ? "Adicione uma mensagem sobre os arquivos..."
    : "Mensagem para o modelo...";

  const submitMessage = useCallback(
    async (content: string) => {
      const contentHasText = content.trim().length > 0 || attachments.length > 0;
      if (!canSubmitComposerMessage({ hasContent: contentHasText, isProcessing })) {
        return false;
      }

      const sent = await sendMessage(content, {
        responseMode,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      if (sent) {
        setResponseMode("default");
        clearFiles();
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
        }
        textareaRef.current?.focus();
      }
      return sent;
    },
    [attachments, clearFiles, isProcessing, responseMode, sendMessage, setResponseMode]
  );

  const handleSubmit = useCallback(async () => {
    if (isRecording || isTranscribing) return;
    if (!canSubmitComposerMessage({ hasContent, isProcessing })) return;
    const sent = await submitMessage(input);
    if (sent) setInput("");
  }, [hasContent, input, isProcessing, submitMessage, isRecording, isTranscribing, setInput]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        void handleSubmit();
      }
    },
    [handleSubmit]
  );

  const handleMicrophoneClick = useCallback(async () => {
    if (speechActionRef.current) return;
    speechActionRef.current = true;
    try {
      if (!isRecording) {
        speechInputBaseRef.current = input;
      }
      const transcript = await toggleRecording();
      if (!transcript) return;

      setInput(() => {
        const current = speechInputBaseRef.current;
        const trimmed = current.trim();
        if (!trimmed) return transcript;
        return `${current}${current.endsWith("\n") ? "" : "\n"}${transcript}`;
      });
      requestAnimationFrame(() => {
        if (!textareaRef.current) return;
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
        textareaRef.current.focus();
      });
    } finally {
      speechActionRef.current = false;
    }
  }, [input, isRecording, toggleRecording, setInput]);

  const openAttachmentPicker = useCallback((mode: "file" | "image") => {
    const input = fileInputRef.current;
    if (!input) return;

    input.accept = mode === "image" ? IMAGE_ATTACHMENT_ACCEPT : FILE_ATTACHMENT_ACCEPT;
    input.click();
  }, []);

  const handlePaste = useCallback(
    (event: ClipboardEvent<HTMLTextAreaElement>) => {
      const imageFiles: File[] = [];
      for (const item of Array.from(event.clipboardData.items)) {
        if (!item.type.startsWith("image/")) continue;
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }

      if (imageFiles.length > 0) {
        event.preventDefault();
        addFiles(imageFiles);
      }
    },
    [addFiles]
  );

  const handleDragEnter = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current++;
    if (event.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      dragCounter.current = 0;
      setIsDragging(false);
      if (event.dataTransfer.files.length > 0) {
        addFiles(event.dataTransfer.files);
      }
    },
    [addFiles]
  );

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => {
    const handler = (e: Event) => {
      const { text } = (e as CustomEvent<{ text: string }>).detail;
      setInput((current) => {
        const prefix = current.trim() ? `${current.trim()}\n\n` : "";
        return `${prefix}> ${text}\n\n`;
      });
      textareaRef.current?.focus();
    };
    window.addEventListener("gaucho:quote-text", handler);
    return () => window.removeEventListener("gaucho:quote-text", handler);
  }, [setInput]);

  useEffect(() => {
    const handler = (e: Event) => {
      const { mode } = (e as CustomEvent<{ mode: string }>).detail;
      setResponseMode(mode as ResponseMode);
    };
    window.addEventListener("gaucho:set-response-mode", handler);
    return () => window.removeEventListener("gaucho:set-response-mode", handler);
  }, [setResponseMode]);

  useEffect(() => {
    // As ações do balão são independentes do texto, modo e anexos em preparação.
    const handler = (e: Event) => {
      const { text } = (e as CustomEvent<{ text: string }>).detail;
      if (text?.trim() && !isLoading && !isRecording && !isTranscribing) {
        void sendMessage(text, { responseMode: "default" });
      }
    };
    window.addEventListener("gaucho:send-message", handler);
    return () => window.removeEventListener("gaucho:send-message", handler);
  }, [sendMessage, isLoading, isRecording, isTranscribing]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleFocus = () => {
      if (isMobile) return;
      window.setTimeout(() => {
        textarea.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 350);
    };

    textarea.addEventListener("focus", handleFocus);
    return () => textarea.removeEventListener("focus", handleFocus);
  }, [isMobile]);

  const modelControl = (
    <Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            disabled={isLoading || isTranscribing || isDeepsearchMode}
            aria-label="Selecionar modelo"
            data-composer-segment="model"
            title={isDeepsearchMode
              ? `Deepsearch usa modelo fixo (${deepsearchModelLabel}).`
              : documentFallbackLabel
                ? `Documento usa ${documentFallbackLabel}.`
                : undefined}
            className="h-[var(--gc-mobile-composer-control-height)] max-md:max-w-none gap-[0.1875rem] rounded-lg border border-[color:var(--gc-composer-control-border)] bg-[var(--gc-composer-control-bg)] px-[0.375rem] text-[length:var(--gc-mobile-control-font-size)] font-medium text-[var(--gc-composer-control-fg)] has-[>svg]:px-[0.375rem] hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground md:h-8 md:max-w-[10rem] md:gap-1 md:rounded-lg md:px-2.5 md:text-nano md:has-[>svg]:px-2.5"
          >
            <span className="truncate">{displayModel?.name || parameters.model}</span>
            <ChevronDown className="size-[0.8125rem] shrink-0 md:size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" collisionPadding={isMobile ? 12 : undefined} className="gc-chat-ui gc-composer-menu gc-composer-model-menu w-64">
          <DropdownMenuLabel>Modelo</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {modelList.map((model) => (
            <DropdownMenuItem
              key={model.id}
              onClick={() => updateParameters({ model: model.id })}
              className={cn(
                "flex flex-col items-start gap-0.5 py-2",
                parameters.model === model.id && "bg-primary/10 text-foreground"
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="min-w-0 break-words text-[0.6875rem] font-medium md:text-xs">{model.name}</span>
                {model.badge && (
                  <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-nano font-semibold text-primary">
                    {model.badge}
                  </span>
                )}
              </div>
              <span className="line-clamp-1 text-nano text-muted-foreground">
                {model.description}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {(isDeepsearchMode || documentFallbackLabel) && (
        <TooltipContent>
          {isDeepsearchMode
            ? `Deepsearch usa modelo fixo (${deepsearchModelLabel}).`
            : `Documento usa ${documentFallbackLabel}.`}
        </TooltipContent>
      )}
    </Tooltip>
  );

  const reasoningOpacity = REASONING_OPACITY[effectiveReasoningEffort] ?? 0.6;

  const reasoningControl = (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              disabled={isLoading || isTranscribing || isDeepSeekSelected || usesDocumentFallback}
              aria-label="Ajustar nível de raciocínio"
              className="size-[var(--gc-mobile-composer-control-height)] rounded-lg border border-[color:var(--gc-composer-control-border)] bg-[var(--gc-composer-control-bg)] p-0 text-[length:var(--gc-mobile-control-font-size)] text-[var(--gc-composer-control-fg)] hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground md:h-8 md:w-8 md:rounded-lg md:text-nano"
            >
              <Brain className="size-[0.8125rem] md:size-3.5" style={{ opacity: reasoningOpacity }} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          {usesDocumentFallback
            ? `Documento usa ${documentFallbackLabel}.`
            : isDeepSeekSelected
            ? "DeepSeek usa raciocinio baixo fixo"
            : fixedReasoningEffort
            ? `Raciocinio fixo: ${currentReasoning?.label || "Medio"}`
            : `Raciocínio: ${currentReasoning?.label || "Medio"}`}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" collisionPadding={isMobile ? 12 : undefined} className="gc-chat-ui gc-composer-menu w-48">
        <DropdownMenuLabel>Raciocinio</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {REASONING_OPTIONS.filter((option) =>
          effectiveSupportedReasoningEfforts.includes(option.value)
        ).map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => updateParameters({ reasoningEffort: option.value })}
            disabled={isDeepSeekSelected || usesDocumentFallback || !!fixedReasoningEffort}
            className={cn(
              "flex flex-col items-start gap-0.5",
              effectiveReasoningEffort === option.value && "bg-primary/10 text-foreground"
            )}
          >
            <span className="text-[0.6875rem] font-medium md:text-xs">{option.label}</span>
            <span className="text-nano text-muted-foreground">{option.desc}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const proControl = hasProMode ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isLoading || isTranscribing}
          aria-label={parameters.reasoningMode === "pro" ? "Desativar modo Pro" : "Ativar modo Pro"}
          aria-pressed={parameters.reasoningMode === "pro"}
          onClick={() =>
            updateParameters({
              reasoningMode: parameters.reasoningMode === "pro" ? "standard" : "pro",
            })
          }
          className={cn(
            "size-[var(--gc-mobile-composer-control-height)] rounded-lg border p-0 md:h-8 md:w-8",
            parameters.reasoningMode === "pro"
              ? "border-amber-500/45 bg-amber-500/15 text-amber-600 hover:bg-amber-500/20 dark:text-amber-300"
              : "border-[color:var(--gc-composer-control-border)] bg-[var(--gc-composer-control-bg)] text-[var(--gc-composer-control-fg)] hover:bg-[var(--gc-surface-control-hover)] hover:text-foreground"
          )}
        >
          <Zap className="size-[0.8125rem] md:size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {parameters.reasoningMode === "pro"
          ? "Pro ativo: mais qualidade, latencia e uso de tokens"
          : "Pro: mais qualidade, latencia e uso de tokens"}
      </TooltipContent>
    </Tooltip>
  ) : undefined;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={DEFAULT_ATTACHMENT_ACCEPT}
        onChange={(event) => {
          if (event.target.files && event.target.files.length > 0) {
            addFiles(event.target.files);
            event.target.value = "";
          }
        }}
        className="hidden"
      />
      <CommandComposerV2
        textareaRef={textareaRef}
        value={input}
        placeholder={placeholder}
        attachments={attachments}
        isLoading={isLoading}
        waitingToSend={waitingToSend}
        retryHistory={retryHistory}
        isProcessing={isProcessing}
        isRecording={isRecording}
        isTranscribing={isTranscribing}
        audioLevel={audioLevel}
        speechSupported={speechSupported}
        speechStatusLabel={speechStatusLabel}
        hasContent={hasContent}
        modelName={currentModel?.name || parameters.model}
        reasoningLabel={currentReasoning?.label || "Medio"}
        hasReasoning={hasReasoning}
        responseMode={responseMode}
        error={error}
        speechError={speechError}
        fileErrors={fileErrors.map((fileError) => `${fileError.fileName}: ${fileError.error}`)}
        recordingDurationLabel={
          isRecording ? formatRecordingDuration(recordingDurationMs) : null
        }
        modelControl={modelControl}
        reasoningControl={hasReasoning ? reasoningControl : undefined}
        proControl={proControl}
        onValueChange={setInput}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onSubmit={() => {
          void handleSubmit();
        }}
        onStop={stopGeneration}
        onFileSelect={() => openAttachmentPicker("file")}
        onImageSelect={() => openAttachmentPicker("image")}
        onMicrophoneClick={() => {
          void handleMicrophoneClick();
        }}
        onSelectDocumentMode={(mode) =>
          setResponseMode(responseMode === mode ? "default" : mode)
        }
        onToggleQuiz={() =>
          setResponseMode(responseMode === "quiz" ? "default" : "quiz")
        }
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onRemoveAttachment={removeFile}
        isDragging={isDragging}
      />
      {(responseMode === "document" ||
        responseMode === "deepsearch_medium" ||
        responseMode === "deepsearch_high") && (
        <div className="sr-only">
          Documento e Deepsearch geram conteúdo em formato de documento e retornam no Canvas.
        </div>
      )}
      {isDeepsearchMode && (
        <div className="sr-only">
          Em Deepsearch, o seletor de modelo fica bloqueado para preservar o perfil da pesquisa.
        </div>
      )}
      {responseMode === "quiz" && (
        <div className="sr-only">
          Quiz usa {QUIZ_FORCED_MODEL} com reasoning {QUIZ_FORCED_REASONING_EFFORT}.
        </div>
      )}
    </>
  );
});
