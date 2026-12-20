import OpenAI from "openai";
import { NEON, SOL_RESERVE, requestNeon } from "@/lib/server/neonResearch";
import type { PulseRun, PulseTask } from "@/lib/pulse/types";
import {
  resolvePulseExecutionProfile,
  type PulseExecutionProfile,
} from "@/lib/pulse/config";
import { buildPulseSystemPrompt } from "@/lib/pulse/context";
import { COVER_PHOTOGRAPHY_DIRECTION } from "@/lib/coverPhotography";
import { createOpenAIClient } from "@/lib/server/chatRequest";
import {
  extractResponseOutput,
  responseToMessagePatch,
} from "@/lib/chat/responseToMessagePatch";
import {
  advancePulseTask,
  createPulseRun,
  finishPulseRun,
  getDuePulseTasks,
  recoverOrphanedPulseRuns,
} from "@/lib/pulse/store";
import { derivePulseRunTitle } from "@/lib/pulse/runTitle";

const DEFAULT_IMAGE_MODEL = "gpt-image-2.6-flare";
const DEFAULT_IMAGE_REQUEST_MODEL = "gpt-6-luna";
const DEFAULT_PULSE_MAX_OUTPUT_TOKENS = 25_000;
const MIN_PULSE_MAX_OUTPUT_TOKENS = 8_000;
const MAX_PULSE_MAX_OUTPUT_TOKENS = 32_000;
const MAX_DUE_TASKS_PER_TICK = 2;
const PULSE_ALREADY_RUNNING_MESSAGE = "Essa rotina Pulse ja esta em execucao.";

// Execuções vivas neste processo. Depois de um restart o conjunto nasce vazio,
// então toda execução `running` no arquivo é órfã e pode ser recuperada (B4).
const activeRunIds = new Set<string>();

export class PulseRunAlreadyRunningError extends Error {
  constructor() {
    super(PULSE_ALREADY_RUNNING_MESSAGE);
    this.name = "PulseRunAlreadyRunningError";
  }
}

async function claimTask(task: PulseTask) {
  const profile = resolvePulseExecutionProfile(task);
  const run = await createPulseRun(task, profile);
  if (!run) throw new PulseRunAlreadyRunningError();
  activeRunIds.add(run.id);
  return { run, profile };
}
function getPulseMaxOutputTokens(): number {
  const configured = Number.parseInt(process.env.PULSE_MAX_OUTPUT_TOKENS ?? "", 10);
  if (!Number.isFinite(configured)) return DEFAULT_PULSE_MAX_OUTPUT_TOKENS;
  return Math.min(
    MAX_PULSE_MAX_OUTPUT_TOKENS,
    Math.max(MIN_PULSE_MAX_OUTPUT_TOKENS, configured)
  );
}

function getIncompleteReason(response: OpenAI.Responses.Response): string | null {
  const details = response.incomplete_details as { reason?: unknown } | null;
  return typeof details?.reason === "string" ? details.reason : null;
}

function pulseFailureMessage(response: OpenAI.Responses.Response, fallback: string): string {
  const reason = getIncompleteReason(response);
  if (response.status === "incomplete" && reason === "max_output_tokens") {
    return "A execução Pulse esgotou PULSE_MAX_OUTPUT_TOKENS antes de produzir a resposta final.";
  }
  if (response.status === "incomplete") {
    return `A execução Pulse terminou incompleta${reason ? ` (${reason})` : ""}.`;
  }
  return response.error?.message || fallback;
}

async function generatePulseOpeningImage(params: {
  openai: OpenAI;
  task: PulseTask;
  content: string;
}): Promise<{ imageBase64?: string; imageMimeType?: string }> {
  const prompt = [
    `Rotina Pulse: "${params.task.title}".`,
    "Use como base estes temas do resultado:",
    params.content.slice(0, 1600),
  ].join("\n\n");

  const response = await params.openai.responses.create({
    model: DEFAULT_IMAGE_REQUEST_MODEL,
    instructions: `Gere somente a capa do cartão Pulse, sem explicação textual. ${COVER_PHOTOGRAPHY_DIRECTION}`,
    input: [
      {
        role: "user",
        content: [{ type: "input_text", text: prompt }],
      },
    ],
    max_output_tokens: 1200,
    reasoning: { effort: "low" },
    tool_choice: { type: "image_generation" },
    tools: [
      {
        type: "image_generation",
        model: DEFAULT_IMAGE_MODEL,
        quality: "high",
        size: "auto",
        background: "auto",
        output_format: "png",
      },
    ],
  });

  const output = extractResponseOutput(response);
  if (response.status !== "completed" || !output.imageBase64) {
    throw new Error("A geração da capa não retornou uma imagem completa.");
  }
  return {
    ...(output.imageBase64 ? { imageBase64: output.imageBase64 } : {}),
    ...(output.imageMimeType ? { imageMimeType: output.imageMimeType } : {}),
  };
}

function buildPulseInput(task: PulseTask): OpenAI.Responses.ResponseInput {
  return [
    {
      role: "user",
      content: [
        {
          type: "input_text",
          text: task.executionPrompt,
        },
      ],
    },
  ];
}

const OPENAI_KEY_MISSING = "OPENAI_API_KEY nao configurada no servidor.";

async function executeTask(task: PulseTask): Promise<PulseRun> {
  const { run, profile } = await claimTask(task);
  try {
    const client = createOpenAIClient();
    if (!client && profile.model !== NEON) {
      const failed = await finishPulseRun(run.id, {
        status: "failed",
        title: task.title,
        taskTitle: task.title,
        content: "",
        error: OPENAI_KEY_MISSING,
        completedAt: new Date().toISOString(),
      });
      await advancePulseTask(task, run.id);
      return failed ?? run;
    }
    return await completeClaimedRun(task, run, profile, client);
  } finally {
    activeRunIds.delete(run.id);
  }
}

type PulseOutput = Pick<PulseRun, "content" | "citations" | "imageBase64" | "imageMimeType" | "error" | "responseId">;

async function runOpenAI(
  openai: OpenAI, task: PulseTask, profile: PulseExecutionProfile, instructions: string, reserve = false
): Promise<PulseOutput> {
  const response = await openai.responses.create({
    model: profile.model,
    instructions: `${instructions}\n\nDireção visual só para a capa: ${COVER_PHOTOGRAPHY_DIRECTION}`,
    input: buildPulseInput(task),
    max_output_tokens: getPulseMaxOutputTokens(),
    reasoning: { effort: profile.reasoningEffort },
    text: { verbosity: profile.model === "gpt-6-astra" ? "medium" : "high" },
    tools: [
      {
        type: "web_search_preview",
        search_context_size: "medium",
        user_location: { type: "approximate", country: "BR" },
      },
      {
        type: "image_generation",
        model: DEFAULT_IMAGE_MODEL,
        quality: "high",
        size: "auto",
        background: "auto",
        output_format: "png",
      },
    ],
  }, ...reserve ? [{ maxRetries: 0 }] as const : []);

  const patch = responseToMessagePatch(response);
  const output = extractResponseOutput(response);
  return {
    content: output.content || (patch.streamStatus === "completed" ? patch.content || "" : ""),
    citations: patch.citations ?? output.citations ?? [],
    imageBase64: patch.imageBase64 ?? output.imageBase64,
    imageMimeType: patch.imageMimeType ?? output.imageMimeType,
    responseId: response.id,
    ...(patch.streamStatus !== "completed" && {
      error: pulseFailureMessage(response, patch.content || "A execução Pulse não retornou resposta final."),
    }),
  };
}

async function completeClaimedRun(
  task: PulseTask,
  run: PulseRun,
  profile: PulseExecutionProfile,
  openai: OpenAI | null
): Promise<PulseRun> {
  let modelUsed = profile.model;
  let output: PulseOutput;
  try {
    const instructions = await buildPulseSystemPrompt(task);
    if (modelUsed === NEON) {
      try {
        const neon = await requestNeon({
          instructions: instructions + "\nA capa será criada separadamente. Escreva só o texto. Use Google Search para pesquisas e cite as fontes.",
          input: task.executionPrompt, effort: profile.reasoningEffort, maxTokens: getPulseMaxOutputTokens(),
        });
        if (neon.searched && !neon.citations.length) throw new Error("Pesquisa sem citações.");
        output = { content: neon.text, citations: neon.citations };
      } catch {
        modelUsed = SOL_RESERVE;
        if (!openai) throw new Error(OPENAI_KEY_MISSING);
        output = await runOpenAI(openai, task, { ...profile, model: modelUsed }, instructions, true);
      }
    } else {
      if (!openai) throw new Error(OPENAI_KEY_MISSING);
      output = await runOpenAI(openai, task, profile, instructions);
    }
  } catch (error) {
    output = {
      content: "", citations: [],
      error: modelUsed !== profile.model
        ? "Não foi possível executar com Gemini 4 Neon nem com GPT-6.1 Sol."
        : error instanceof Error ? error.message : "Falha ao executar rotina Pulse.",
    };
  }

  // Uma falha na fotografia nunca reexecuta o texto nem troca o autor.
  if (!output.error && !output.imageBase64 && openai && output.content.trim()) {
    try {
      Object.assign(output, await generatePulseOpeningImage({ openai, task, content: output.content }));
    } catch {
      console.warn("[pulse] Capa indisponível.");
    }
  }
  const completed = await finishPulseRun(run.id, {
    ...output, modelUsed,
    ...(profile.model === NEON && modelUsed === SOL_RESERVE && { fallbackFrom: NEON }),
    status: output.error ? "failed" : "completed",
    title: derivePulseRunTitle(output.content, task.title),
    taskTitle: task.title,
    completedAt: new Date().toISOString(),
    ...(!output.error && !output.imageBase64 && {
      error: "O texto foi concluído, mas não foi possível gerar a imagem de cabeçalho.",
    }),
  });
  await advancePulseTask(task, run.id);
  return completed ?? run;
}

export async function runDuePulseTasks(now = new Date()) {
  await recoverOrphanedPulseRuns(activeRunIds);
  const dueTasks = (await getDuePulseTasks(now)).slice(0, MAX_DUE_TASKS_PER_TICK);
  const runs: PulseRun[] = [];
  const skipped: string[] = [];

  for (const task of dueTasks) {
    try {
      runs.push(await executeTask(task));
    } catch (error) {
      if (error instanceof PulseRunAlreadyRunningError) {
        skipped.push(task.id);
        continue;
      }
      throw error;
    }
  }

  return {
    checkedAt: now.toISOString(),
    dueCount: dueTasks.length,
    startedCount: runs.length,
    skipped,
    runs,
  };
}

/**
 * Disparo manual: reivindica a execução e devolve o run `running` na hora; o
 * trabalho segue em background no servidor. Antes a rota esperava o run inteiro
 * e o `ProxyTimeout 300` do Apache devolvia 502 falso acima de 5 min (B4).
 */
export async function startPulseTaskNow(task: PulseTask): Promise<PulseRun> {
  await recoverOrphanedPulseRuns(activeRunIds);
  const { run, profile } = await claimTask(task);
  const client = createOpenAIClient();
  if (!client && profile.model !== NEON) {
    activeRunIds.delete(run.id);
    await finishPulseRun(run.id, {
      status: "failed",
      error: OPENAI_KEY_MISSING,
      completedAt: new Date().toISOString(),
    });
    throw new Error(OPENAI_KEY_MISSING);
  }
  void completeClaimedRun(task, run, profile, client)
    .catch((error) => {
      console.error("[pulse] manual run failed", { runId: run.id, taskId: task.id }, error);
    })
    .finally(() => {
      activeRunIds.delete(run.id);
    });
  return run;
}
