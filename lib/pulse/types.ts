import type { UrlCitation } from "@/types";

export const PULSE_TIME_ZONE = "America/Sao_Paulo";

export type PulseRecurrenceType = "daily" | "weekly" | "monthly";
export type PulseTaskStatus = "active" | "paused";
export type PulseRunStatus = "queued" | "running" | "completed" | "failed";
export const PULSE_MODELS = [
  "gpt-6-astra",
  "gpt-6.1-sol",
  "gpt-6-luna",
  "gpt-5.6-sol",
  "gemini-4-neon",
] as const;
/** Identificador legado aceito ao ler rotinas já persistidas; nunca é oferecido. */
export type PulseModel =
  | (typeof PULSE_MODELS)[number]
  | "grok-4.7" | "gpt-5.4-mini" | "gpt-6-sol" | "gpt-5.6-terra" | "gpt-5.6-luna";
export const DEFAULT_PULSE_MODEL: PulseModel = "gpt-6.1-sol";

const LEGACY_PULSE_MODELS: Record<string, (typeof PULSE_MODELS)[number]> = {
  "grok-4.7": "gpt-6-luna",
  "gpt-5.4-mini": "gpt-6-luna",
  "gpt-6-sol": "gpt-6.1-sol",
  "gpt-5.6-terra": "gpt-6.1-sol",
  "gpt-5.6-luna": "gpt-6-luna",
};

/**
 * Compatibilidade de dados já persistidos: a leitura executa o ID antigo no
 * modelo atual sem migrar nem regravar os JSONs privados do Anders.
 */
export function resolveLegacyPulseModel(value: string): string {
  return LEGACY_PULSE_MODELS[value] ?? value;
}
export type PulseExecutionReasoningEffort = "low" | "medium" | "high";

export interface PulseSchedule {
  type: PulseRecurrenceType;
  time: string;
  weekday?: number;
  dayOfMonth?: number;
  timeZone: string;
}

export interface PulseTask {
  id: string;
  title: string;
  emoji: string;
  prompt: string;
  executionPrompt: string;
  model: PulseModel;
  schedule: PulseSchedule;
  status: PulseTaskStatus;
  nextRunAt: string;
  lastRunAt?: string;
  lastRunId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PulseRun {
  id: string;
  taskId: string;
  status: PulseRunStatus;
  title: string;
  taskTitle?: string;
  modelUsed?: string;
  fallbackFrom?: "gemini-4-neon";
  reasoningEffort?: PulseExecutionReasoningEffort;
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
  citations: UrlCitation[];
  error?: string;
  responseId?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PulseTaskProposal {
  canCreate: boolean;
  missingFields: string[];
  confidence: "low" | "medium" | "high";
  title: string;
  emoji: string;
  prompt: string;
  executionPrompt: string;
  recurrenceType: PulseRecurrenceType;
  time: string;
  weekday?: number;
  dayOfMonth?: number;
}

export interface PulseTaskCreateInput {
  title?: unknown;
  emoji?: unknown;
  prompt?: unknown;
  executionPrompt?: unknown;
  model?: unknown;
  recurrenceType?: unknown;
  time?: unknown;
  weekday?: unknown;
  dayOfMonth?: unknown;
}
