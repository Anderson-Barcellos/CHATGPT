import { useCallback, useState, type SetStateAction } from "react";
import { create } from "zustand";
import type { FileAttachment, ResponseMode } from "@/types";
import { useChatStore } from "./chatStore";

interface Draft {
  text: string;
  mode: ResponseMode;
  attachments: FileAttachment[];
}

// Só na memória da aba. Nenhum texto ou arquivo vai para o localStorage.
const empty: Draft = { text: "", mode: "default", attachments: [] };
const useDrafts = create(() => new Map<string, Draft>());

export function forgetDraft(id: string) {
  useDrafts.setState(current => {
    if (!current.has(id)) return current;
    const next = new Map(current);
    next.delete(id);
    return next;
  }, true);
}

export function useDraftField<K extends keyof Draft>(field: K) {
  const id = useChatStore(state => state.activeConversationId);
  const [local, setLocal] = useState<Draft[K]>(empty[field]);
  const value = useDrafts(state => id ? (state.get(id) ?? empty)[field] : local);
  const update = useCallback((action: SetStateAction<Draft[K]>) => {
    if (!id) return setLocal(action);
    useDrafts.setState(current => {
      const previous = current.get(id) ?? empty;
      const fieldValue = typeof action === "function" ? action(previous[field]) : action;
      if (previous[field] === fieldValue) return current;
      const draft = { ...previous, [field]: fieldValue };
      const next = new Map(current);
      if (!draft.text && !draft.attachments.length && draft.mode === "default") next.delete(id);
      else next.set(id, draft);
      return next;
    }, true);
  }, [field, id]);
  return [value, update] as const;
}
