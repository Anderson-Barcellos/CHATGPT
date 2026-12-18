"use client";

import { AnimatePresence } from "framer-motion";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { ArtifactPreviewSheet } from "@/components/workspace-v2/canvas/ArtifactPreviewSheet";
import { useUIStore } from "@/stores/uiStore";
import type { Conversation, Message } from "@/types";

interface ChatCanvasV2Props {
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

export function ChatCanvasV2({
  messages,
  isLoading,
  regeneratingMessageId = null,
  editAndResend,
  deleteMessage,
  recentConversations,
  activeConversationId,
  onSelectConversation,
  onOpenConversations,
}: ChatCanvasV2Props) {
  const artifactOpen = useUIStore((state) => state.artifactOpen);
  const activeArtifact = useUIStore((state) => state.activeArtifact);
  const closeArtifact = useUIStore((state) => state.closeArtifact);

  return (
    <div className="gc-clinical-canvas relative flex h-full min-h-0 flex-col">
      <ChatContainer
        messages={messages}
        isLoading={isLoading}
        regeneratingMessageId={regeneratingMessageId}
        editAndResend={editAndResend}
        deleteMessage={deleteMessage}
        recentConversations={recentConversations}
        activeConversationId={activeConversationId}
        onSelectConversation={onSelectConversation}
        onOpenConversations={onOpenConversations}
      />

      <AnimatePresence>
        {artifactOpen && activeArtifact && (
          <ArtifactPreviewSheet
            artifact={activeArtifact}
            onClose={closeArtifact}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
