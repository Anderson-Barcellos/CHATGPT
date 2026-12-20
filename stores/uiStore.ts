import { create } from "zustand";
import { DEFAULT_CHAT_IMAGE_SIZE } from "@/lib/chat/imageSettings";
import type { ActivePanelTab, ActiveSelection, AppMode, MessageArtifact } from "@/types";

interface ArtifactState {
  artifactOpen: boolean;
  activeArtifact: MessageArtifact | null;
  artifactMessageId: string | null;
}

interface UIState extends ArtifactState {
  activeMode: AppMode;
  imageSize: string;
  imageQuality: string;
  activePanelTab: ActivePanelTab;
  contextPanelOpen: boolean;
  soundCasePanelOpen: boolean;
  activeSelection: ActiveSelection | null;
  setActiveMode: (mode: AppMode) => void;
  setImageSize: (size: string) => void;
  setImageQuality: (quality: string) => void;
  setActivePanelTab: (tab: ActivePanelTab) => void;
  setContextPanelOpen: (open: boolean) => void;
  openContextPanel: (tab?: ActivePanelTab) => void;
  closeContextPanel: () => void;
  openSoundCasePanel: () => void;
  closeSoundCasePanel: () => void;
  setSoundCasePanelOpen: (open: boolean) => void;
  setActiveSelection: (selection: ActiveSelection | null) => void;
  openArtifact: (artifact: MessageArtifact, messageId?: string) => void;
  closeArtifact: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeMode: "chat",
  imageSize: DEFAULT_CHAT_IMAGE_SIZE,
  imageQuality: "high",
  artifactOpen: false,
  activeArtifact: null,
  artifactMessageId: null,
  activePanelTab: "activity",
  contextPanelOpen: false,
  soundCasePanelOpen: false,
  activeSelection: null,
  setActiveMode: (mode) => set({ activeMode: mode }),
  setImageSize: (size) => set({ imageSize: size }),
  setImageQuality: (quality) => set({ imageQuality: quality }),
  setActivePanelTab: (tab) => set({ activePanelTab: tab }),
  setContextPanelOpen: (open) => set({ contextPanelOpen: open }),
  openContextPanel: (tab) =>
    set((state) => ({
      contextPanelOpen: true,
      activePanelTab: tab ?? state.activePanelTab,
    })),
  closeContextPanel: () => set({ contextPanelOpen: false }),
  openSoundCasePanel: () => set({ soundCasePanelOpen: true }),
  closeSoundCasePanel: () => set({ soundCasePanelOpen: false }),
  setSoundCasePanelOpen: (open) => set({ soundCasePanelOpen: open }),
  setActiveSelection: (selection) => set({ activeSelection: selection }),
  openArtifact: (artifact, messageId) =>
    set({
      artifactOpen: true,
      activeArtifact: artifact,
      artifactMessageId: messageId || null,
    }),
  closeArtifact: () =>
    set({ artifactOpen: false, activeArtifact: null, artifactMessageId: null }),
}));
