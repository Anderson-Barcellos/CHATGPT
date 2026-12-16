"use client";

import dynamic from "next/dynamic";
import { memo } from "react";
import { PanelRightClose } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PulseActivityPanelV2,
  PulsePanelV2,
} from "@/components/workspace-v2/PulsePanelV2";
import { WorkspaceCapturesPanelV2 } from "@/components/workspace-v2/WorkspaceCapturesPanelV2";
import { useChatStore } from "@/stores/chatStore";
import { useUIStore } from "@/stores/uiStore";
import type { ActivePanelTab } from "@/types";

const DiscoverFeed = dynamic(() => import("@/components/discover/DiscoverPage").then((module) => module.DiscoverFeed), {
  loading: () => <p role="status" className="p-4">Carregando notícias…</p>,
});

const WeatherPanel = dynamic(() => import("@/components/weather/WeatherPanel"), {
  loading: () => <p role="status" className="p-4">Carregando o tempo…</p>,
});

export const ContextPanelV2 = memo(function ContextPanelV2() {
  const activePanelTab = useUIStore((state) => state.activePanelTab);
  const setActivePanelTab = useUIStore((state) => state.setActivePanelTab);
  const closeContextPanel = useUIStore((state) => state.closeContextPanel);
  const activeConversationId = useChatStore(state => state.activeConversationId);

  return (
    <div className="gc-panel-container flex h-full flex-col">
      <div className="gc-panel-mobile-title gc-clinical-section-header flex items-center justify-between px-[var(--gc-mobile-context-header-x)] pt-1 md:hidden">
        <h2 className="truncate text-[length:var(--gc-mobile-panel-title-font-size)] font-semibold">Painel operacional</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fechar painel contextual"
          className="size-[var(--gc-mobile-icon-button-size)] md:size-8"
          onClick={closeContextPanel}
        >
          <PanelRightClose className="size-4" />
        </Button>
      </div>

      <Tabs
        value={activePanelTab}
        onValueChange={(v) => setActivePanelTab(v as ActivePanelTab)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="gc-panel-tabs gc-clinical-section-header border-b border-[color:var(--gc-border-soft)] px-[var(--gc-mobile-context-header-x)] pb-2 pt-1 md:py-2">
          <TabsList aria-label="Painel operacional" className="w-full rounded-xl border border-[color:var(--gc-border-soft)] bg-background/72 p-1">
            <TabsTrigger value="activity" className="h-[var(--gc-mobile-control-height)] rounded-lg text-[length:var(--gc-mobile-tab-font-size)] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-8 md:text-xs">
              Pulse
            </TabsTrigger>
            <TabsTrigger value="discover" aria-label="Descobrir IA" className="min-w-0 h-[var(--gc-mobile-control-height)] rounded-lg px-2 text-[length:var(--gc-mobile-tab-font-size)] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-8 md:text-xs">
              Descobrir
            </TabsTrigger>
            <TabsTrigger value="weather" className="h-[var(--gc-mobile-control-height)] rounded-lg px-2 text-[length:var(--gc-mobile-tab-font-size)] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-8 md:text-xs">
              Tempo
            </TabsTrigger>
            <TabsTrigger value="notes" className="h-[var(--gc-mobile-control-height)] rounded-lg text-[length:var(--gc-mobile-tab-font-size)] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-8 md:text-xs">
              Notas
            </TabsTrigger>
            <TabsTrigger value="pulse" className="h-[var(--gc-mobile-control-height)] rounded-lg text-[length:var(--gc-mobile-tab-font-size)] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground md:h-8 md:text-xs">
              Rotinas
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="activity" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-[var(--gc-mobile-panel-content-gap)] p-[var(--gc-mobile-panel-content-pad)]">
              <PulseActivityPanelV2 />
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="discover" className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=active]:flex data-[state=active]:flex-col">
          <DiscoverFeed embedded />
        </TabsContent>

        <TabsContent value="weather" className="mt-0 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <WeatherPanel />
        </TabsContent>

        <TabsContent value="notes" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-[var(--gc-mobile-panel-content-pad)]">
              <WorkspaceCapturesPanelV2
                context="notes"
                conversationId={activeConversationId}
              />
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="pulse" className="mt-0 min-h-0 flex-1 overflow-hidden">
          <PulsePanelV2 />
        </TabsContent>
      </Tabs>
    </div>
  );
});
