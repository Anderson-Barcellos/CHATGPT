"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { Command } from "cmdk";
import {
  Activity,
  Bot,
  Brain,
  Check,
  FilePen,
  HelpCircle,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  StickyNote,
  AudioLines,
  Code2,
  CloudSun,
  Newspaper,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useCommandPaletteContext } from "@/components/command/CommandPaletteProvider";
import { getSupportedReasoningEfforts } from "@/lib/models/modelConfig";
import { getChatModel } from "@/lib/models/chatModelCatalog";
import { useStartNewConversation } from "@/hooks/useStartNewConversation";
import { useSettingsStore } from "@/stores/settingsStore";
import { useUIStore } from "@/stores/uiStore";
import type { ReasoningEffort } from "@/types";

const REASONING_LEVELS: { label: string; value: ReasoningEffort; hint: string }[] = [
  { label: "Sem raciocínio", value: "none", hint: "Rápido" },
  { label: "Raciocínio mínimo", value: "minimal", hint: "Minimal" },
  { label: "Raciocínio baixo", value: "low", hint: "Low" },
  { label: "Raciocínio médio", value: "medium", hint: "Medium" },
  { label: "Raciocínio alto", value: "high", hint: "High" },
  { label: "Raciocínio muito alto", value: "xhigh", hint: "xHigh" },
  { label: "Raciocínio máximo", value: "max", hint: "Max" },
];

const RESPONSE_MODES = [
  { label: "Modo Chat", value: "default", icon: MessageSquare },
  { label: "Modo Documento", value: "document", icon: FilePen },
  { label: "Deepsearch Medium", value: "deepsearch_medium", icon: FilePen },
  { label: "Deepsearch High", value: "deepsearch_high", icon: FilePen },
  { label: "Modo Quiz", value: "quiz", icon: HelpCircle },
] as const;

export function CommandPalette() {
  const router = useRouter();
  const { open, setOpen } = useCommandPaletteContext();
  const { parameters, updateParameters, chatModelCatalog } = useSettingsStore();
  const openContextPanel = useUIStore((state) => state.openContextPanel);
  const startNewConversation = useStartNewConversation();

  const chatModels = chatModelCatalog.rows.filter(row => row.visible).map(row => row.model);
  const currentModel = getChatModel(parameters.model, chatModelCatalog);
  const supportedReasoningEfforts = getSupportedReasoningEfforts(parameters.model, currentModel);
  const fixedReasoningEffort = currentModel?.fixedReasoningEffort;

  const run = useCallback(
    (fn: () => void) => {
      fn();
      setOpen(false);
    },
    [setOpen],
  );

  const handleNewConversation = useCallback(() => {
    run(() => {
      void startNewConversation();
    });
  }, [run, startNewConversation]);

  const handleSetMode = useCallback((mode: string) => {
    window.dispatchEvent(new CustomEvent("gaucho:set-response-mode", { detail: { mode } }));
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="gc-chat-ui gc-workspace-type overflow-hidden p-0 shadow-2xl [&>button]:hidden"
        style={{ zIndex: 300, maxWidth: "560px", width: "100%" }}
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Paleta de comandos</DialogTitle>
        <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-label [&_[cmdk-group-heading]]:text-muted-foreground">
          <div className="flex items-center border-b border-[color:var(--gc-border-soft)] px-3">
            <Command.Input
              aria-label="Buscar comandos"
              placeholder="Buscar comandos…"
              className="flex h-11 w-full bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto overflow-x-hidden p-1.5">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              Nenhum comando encontrado.
            </Command.Empty>

            {/* Conversa */}
            <Command.Group heading="Conversa">
              <Command.Item
                onSelect={handleNewConversation}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Plus className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Nova conversa</span>
                <kbd className="text-nano text-muted-foreground">⌘⇧N</kbd>
              </Command.Item>
              <Command.Item
                value="abrir soundcase áudio narração"
                onSelect={() => run(() => router.push("/soundcase"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <AudioLines className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Abrir SoundCase</span>
              </Command.Item>
              <Command.Item
                value="descobrir ia notícias feed"
                onSelect={() => run(() => openContextPanel("discover"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Newspaper className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Descobrir IA</span>
              </Command.Item>
              <Command.Item
                value="abrir studio código python"
                onSelect={() => run(() => router.push("/studio"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Code2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Abrir Studio</span>
              </Command.Item>
            </Command.Group>

            {/* Modelo */}
            <Command.Group heading="Modelo">
              {chatModels.map((model) => (
                <Command.Item
                  key={model.id}
                  value={`modelo ${model.name} ${model.id}`}
                  onSelect={() => run(() => updateParameters({ model: model.id }))}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
                >
                  <Bot className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 min-w-0 truncate">{model.name}</span>
                  {parameters.model === model.id && (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  )}
                </Command.Item>
              ))}
            </Command.Group>

            {/* Raciocínio */}
            <Command.Group heading="Raciocínio">
              {REASONING_LEVELS.filter(({ value }) =>
                supportedReasoningEfforts.includes(value)
              ).map(({ label, value, hint }) => (
                <Command.Item
                  key={value}
                  value={`raciocínio ${label} ${value}`}
                  onSelect={() => run(() => updateParameters({ reasoningEffort: value }))}
                  disabled={!!fixedReasoningEffort}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60"
                >
                  <Brain className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1">{label}</span>
                  {parameters.reasoningEffort === value ? (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  ) : (
                    <span className="text-nano text-muted-foreground">{hint}</span>
                  )}
                </Command.Item>
              ))}
            </Command.Group>

            {/* Modo de resposta */}
            <Command.Group heading="Modo">
              {RESPONSE_MODES.map(({ label, value, icon: Icon }) => (
                <Command.Item
                  key={value}
                  value={`modo ${label} ${value}`}
                  onSelect={() => run(() => handleSetMode(value))}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1">{label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            {/* Painel */}
            <Command.Group heading="Painel">
              <Command.Item
                value="painel pulse atividade geracoes ultimas"
                onSelect={() => run(() => openContextPanel("activity"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Activity className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Ver Pulse</span>
              </Command.Item>
              <Command.Item
                value="painel tempo previsão clima"
                onSelect={() => run(() => openContextPanel("weather"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <CloudSun className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Ver Tempo</span>
              </Command.Item>
              <Command.Item
                value="painel notas capturas locais workspace"
                onSelect={() => run(() => openContextPanel("notes"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <StickyNote className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Ver Notas</span>
              </Command.Item>
              <Command.Item
                value="painel pulse rotinas agendamentos recorrentes"
                onSelect={() => run(() => openContextPanel("pulse"))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Sparkles className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Ver Rotinas</span>
              </Command.Item>
            </Command.Group>

            {/* Geral */}
            <Command.Group heading="Geral">
              <Command.Item
                value="configurações settings preferences"
                onSelect={() =>
                  run(() =>
                    window.dispatchEvent(new CustomEvent("gaucho:open-settings"))
                  )
                }
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent"
              >
                <Settings className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1">Configurações</span>
                <kbd className="text-nano text-muted-foreground">⌘⇧,</kbd>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
