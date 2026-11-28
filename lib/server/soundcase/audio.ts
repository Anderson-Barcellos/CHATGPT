import { createHash, randomUUID } from "node:crypto";
import { execFile as nodeExecFile } from "node:child_process";
import { promises as fs } from "node:fs";
import type { TtsAudioFormat } from "@/types";
import type {
  SoundCaseChunk,
  SoundCaseDirection,
  SoundCaseEffectiveSettings,
  SoundCaseManifest,
  SoundCaseSegment,
  SoundCaseTtsProvider,
} from "@/lib/soundcase/types";
import { TTS_MODEL } from "@/lib/tts/speechText";
import { normalizeGeminiTtsSettings, type GeminiTtsSettings } from "@/lib/tts/geminiTts";
import { GeminiTtsError, synthesizeGeminiTts } from "@/lib/server/geminiTts";
import {
  assertRegularSoundCaseFile,
  promoteSoundCaseFile,
  removeSoundCaseMediaParts,
  resolveSoundCasePath,
  writeBufferDurable,
  writeTextDurable,
} from "@/lib/server/soundcase/files";

export type SoundCaseExecFile = (
  file: string,
  args: string[],
  options?: { cwd?: string; signal?: AbortSignal }
) => Promise<{ stdout: string; stderr: string }>;

export interface SoundCaseSpeechClient {
  audio: {
    speech: {
      create(input: {
        model: string;
        voice: string;
        input: string;
        speed: number;
        instructions: string;
        response_format: "flac";
      }, options?: { signal?: AbortSignal }): Promise<{ arrayBuffer(): Promise<ArrayBuffer> }>;
    };
  };
}

const FFMPEG_PATH = "/usr/bin/ffmpeg";
const FFPROBE_PATH = "/usr/bin/ffprobe";
const FORMAT_CONFIG: Record<
  TtsAudioFormat,
  { codec: string; muxer: string; contentType: string; encode: string[] }
> = {
  mp3: {
    codec: "mp3",
    muxer: "mp3",
    contentType: "audio/mpeg",
    encode: ["-c:a", "libmp3lame", "-b:a", "192k"],
  },
  flac: {
    codec: "flac",
    muxer: "flac",
    contentType: "audio/flac",
    encode: ["-c:a", "flac"],
  },
  wav: {
    codec: "pcm_s16le",
    muxer: "wav",
    contentType: "audio/wav",
    encode: ["-c:a", "pcm_s16le"],
  },
};

function defaultExecFile(
  file: string,
  args: string[],
  options: { cwd?: string; signal?: AbortSignal } = {}
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    nodeExecFile(file, args, { ...options, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(error);
      else resolve({ stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

async function synthesizeGrokFlac(input: {
  projectId: string;
  versionId: string;
  segment: SoundCaseSegment;
  effectiveSettings: SoundCaseEffectiveSettings;
  grokVoice?: string;
  execFile?: SoundCaseExecFile;
  signal?: AbortSignal;
}): Promise<Buffer> {
  const key = process.env.XAI_API_KEY?.trim() || process.env.GROK_API_KEY?.trim();
  if (!key) throw new Error("soundcase_grok_tts_unavailable");
  const response = await fetch("https://api.x.ai/v1/tts", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: input.segment.text,
      voice_id: input.grokVoice ?? "orion",
      language: "pt-BR",
      speed: Math.min(1.5, Math.max(0.7, input.effectiveSettings.speed.value)),
      output_format: { codec: "wav", sample_rate: 24_000 },
    }),
    cache: "no-store",
    signal: input.signal ? AbortSignal.any([input.signal, AbortSignal.timeout(90_000)]) : AbortSignal.timeout(90_000),
  });
  if (!response.ok) {
    const error = new Error("soundcase_grok_tts_provider") as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  const wav = Buffer.from(await response.arrayBuffer());
  if (wav.length < 44 || wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("soundcase_grok_tts_wav_invalid");
  }
  return convertWavToFlac(input, wav, "soundcase_grok_tts_conversion");
}

/** O pipeline retoma por trechos FLAC; provedores que devolvem WAV passam por aqui. */
async function convertWavToFlac(input: {
  projectId: string;
  versionId: string;
  execFile?: SoundCaseExecFile;
  signal?: AbortSignal;
}, wav: Buffer, conversionError: string): Promise<Buffer> {
  const base = resolveSoundCasePath("projects", input.projectId, "versions", input.versionId, "chunks", randomUUID());
  const wavPath = `${base}.wav.part`;
  const flacPath = `${base}.flac.part`;
  try {
    await writeBufferDurable(wavPath, wav);
    try {
      await (input.execFile ?? defaultExecFile)(FFMPEG_PATH, [
        "-hide_banner", "-loglevel", "error", "-nostats", "-n", "-i", wavPath,
        "-c:a", "flac", "-f", "flac", flacPath,
      ], { signal: input.signal });
      return await fs.readFile(flacPath);
    } catch (cause) {
      throw new Error(conversionError, { cause });
    }
  } finally {
    await Promise.all([fs.rm(wavPath, { force: true }), fs.rm(flacPath, { force: true })]);
  }
}

/**
 * Charon com o perfil Fronteira Técnica. A direção da Luna e as instruções
 * personalizadas foram escritas para as vozes da OpenAI e não entram no estilo.
 */
async function synthesizeGeminiFlac(input: {
  projectId: string;
  versionId: string;
  segment: SoundCaseSegment;
  /** Normalizado antes do uso; o que faltar cai no padrão da leitura. */
  geminiSettings?: Partial<GeminiTtsSettings>;
  execFile?: SoundCaseExecFile;
  signal?: AbortSignal;
}): Promise<Buffer> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("soundcase_gemini_tts_unavailable");
  const timeout = AbortSignal.timeout(270_000);
  let wav: Buffer;
  try {
    wav = Buffer.from(await synthesizeGeminiTts(
      input.segment.text, key, normalizeGeminiTtsSettings(input.geminiSettings),
      input.signal ? AbortSignal.any([input.signal, timeout]) : timeout,
    ));
  } catch (cause) {
    if (!(cause instanceof GeminiTtsError)) throw cause;
    // 429 e 502 voltam para a fila de tentativas do worker.
    const error = new Error("soundcase_gemini_tts_provider", { cause }) as Error & { status?: number };
    error.status = cause.status;
    throw error;
  }
  return convertWavToFlac(input, wav, "soundcase_gemini_tts_conversion");
}

export async function probeSoundCaseAudio(
  filePath: string,
  expectedFormat: TtsAudioFormat,
  execFile: SoundCaseExecFile = defaultExecFile
): Promise<number> {
  const { stdout } = await execFile(FFPROBE_PATH, [
    "-v", "error", "-select_streams", "a:0",
    "-show_entries", "stream=codec_name,duration:format=duration",
    "-of", "json", filePath,
  ]);
  let parsed: {
    streams?: Array<{ codec_name?: unknown; duration?: unknown }>;
    format?: { duration?: unknown };
  };
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error("soundcase_audio_probe_invalid");
  }
  const stream = parsed.streams?.[0];
  if (stream?.codec_name !== FORMAT_CONFIG[expectedFormat].codec) {
    throw new Error("soundcase_audio_probe_mismatch");
  }
  let duration = Number(stream?.duration ?? parsed.format?.duration);
  if (!Number.isFinite(duration) || duration <= 0) {
    // O FLAC do gpt-4o-mini-tts vem sem total_samples no STREAMINFO, então
    // stream/format devolvem "N/A". A duração real sai do último packet.
    duration = await probePacketDuration(filePath, execFile);
  }
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("soundcase_audio_probe_mismatch");
  }
  return duration;
}

async function probePacketDuration(
  filePath: string,
  execFile: SoundCaseExecFile
): Promise<number> {
  const { stdout } = await execFile(FFPROBE_PATH, [
    "-v", "error", "-select_streams", "a:0",
    "-show_entries", "packet=pts_time,duration_time",
    "-of", "csv=p=0", filePath,
  ]);
  let end = 0;
  for (const line of stdout.split("\n")) {
    const [pts, packetDuration] = line.trim().split(",").map(Number);
    if (!Number.isFinite(pts)) continue;
    const packetEnd = pts + (Number.isFinite(packetDuration) ? packetDuration : 0);
    if (packetEnd > end) end = packetEnd;
  }
  return end;
}

export async function synthesizeSoundCaseChunk(input: {
  ttsProvider?: SoundCaseTtsProvider;
  grokVoice?: string;
  /** Normalizado antes do uso; o que faltar cai no padrão da leitura. */
  geminiSettings?: Partial<GeminiTtsSettings>;
  projectId: string;
  versionId: string;
  chunk: SoundCaseChunk;
  segment: SoundCaseSegment;
  direction: SoundCaseDirection;
  effectiveSettings: SoundCaseEffectiveSettings;
  client: SoundCaseSpeechClient;
  execFile?: SoundCaseExecFile;
  beforeProvider?: () => Promise<void>;
  afterProvider?: () => Promise<void>;
  signal?: AbortSignal;
}): Promise<{
  fileName: string;
  durationSeconds: number;
  byteLength: number;
  contentHash: string;
}> {
  await input.beforeProvider?.();
  const segmentDirection = input.direction.segmentDirections.find(
    (item) => item.segmentId === input.segment.id
  )?.instructions;
  let bytes: Buffer;
  try {
    if (input.ttsProvider === "grok") {
      bytes = await synthesizeGrokFlac(input);
    } else if (input.ttsProvider === "gemini") {
      bytes = await synthesizeGeminiFlac(input);
    } else {
      const response = await input.client.audio.speech.create({
        model: TTS_MODEL,
        voice: input.effectiveSettings.voice.value,
        input: input.segment.text,
        speed: input.effectiveSettings.speed.value,
        instructions: [
          input.effectiveSettings.instructions.value,
          segmentDirection,
        ].filter(Boolean).join("\n\n"),
        response_format: "flac",
      }, { signal: input.signal });
      bytes = Buffer.from(await response.arrayBuffer());
    }
  } catch (error) {
    await input.afterProvider?.();
    throw error;
  }
  await input.afterProvider?.();
  if (bytes.length < 4 || bytes.subarray(0, 4).toString("ascii") !== "fLaC") {
    throw new Error("soundcase_chunk_flac_invalid");
  }

  const chunkName = `${String(input.chunk.index).padStart(4, "0")}.flac`;
  const finalPath = resolveSoundCasePath(
    "projects", input.projectId, "versions", input.versionId, "chunks", chunkName
  );
  await removeSoundCaseMediaParts(
    input.projectId,
    input.versionId,
    chunkName,
    { chunks: true }
  );
  const partPath = `${finalPath}.${randomUUID()}.part`;
  await writeBufferDurable(partPath, bytes);
  try {
    const durationSeconds = await probeSoundCaseAudio(
      partPath,
      "flac",
      input.execFile ?? defaultExecFile
    );
    await promoteSoundCaseFile(partPath, finalPath);
    return {
      fileName: `chunks/${chunkName}`,
      durationSeconds,
      byteLength: bytes.length,
      contentHash: createHash("sha256").update(bytes).digest("hex"),
    };
  } catch (error) {
    await fs.rm(partPath, { force: true });
    throw error;
  }
}

function safeMetadata(value: string): string {
  return value.replace(/[\0\r\n]/gu, " ").trim().slice(0, 160);
}

export async function assembleSoundCaseAudio(input: {
  projectId: string;
  versionId: string;
  manifest: SoundCaseManifest;
  format: TtsAudioFormat;
  title: string;
  execFile?: SoundCaseExecFile;
  beforeWork?: () => Promise<void>;
  afterWork?: () => Promise<void>;
  signal?: AbortSignal;
}): Promise<{
  format: TtsAudioFormat;
  durationSeconds: number;
  contentType: string;
  fileName: string;
}> {
  const execFile = input.execFile ?? defaultExecFile;
  const chunks = [...input.manifest.chunks].sort((a, b) => a.index - b.index);
  if (
    chunks.length !== input.manifest.totalChunks ||
    chunks.some((chunk, index) => chunk.index !== index || chunk.status !== "completed")
  ) {
    throw new Error("soundcase_manifest_incomplete");
  }
  const chunksDirectory = resolveSoundCasePath(
    "projects", input.projectId, "versions", input.versionId, "chunks"
  );
  for (const chunk of chunks) {
    await assertRegularSoundCaseFile(resolveSoundCasePath(
      "projects", input.projectId, "versions", input.versionId, "chunks",
      `${String(chunk.index).padStart(4, "0")}.flac`
    ));
  }
  const concatPath = resolveSoundCasePath(
    "projects", input.projectId, "versions", input.versionId, "chunks", "concat.txt"
  );
  const concat = chunks
    .map((chunk) => `file '${String(chunk.index).padStart(4, "0")}.flac'`)
    .join("\n") + "\n";
  await writeTextDurable(concatPath, concat);
  const fileName = `final.${input.format}`;
  const finalPath = resolveSoundCasePath(
    "projects", input.projectId, "versions", input.versionId, fileName
  );
  await removeSoundCaseMediaParts(input.projectId, input.versionId, fileName);
  const partPath = `${finalPath}.${randomUUID()}.part`;
  const config = FORMAT_CONFIG[input.format];
  await input.beforeWork?.();
  let durationSeconds = 0;
  let workError: unknown;
  try {
    await execFile(FFMPEG_PATH, [
      "-n", "-nostdin", "-hide_banner", "-loglevel", "error", "-nostats",
      "-f", "concat", "-safe", "1", "-i", "concat.txt",
      "-map", "0:a:0", "-vn", ...config.encode,
      "-metadata", `title=${safeMetadata(input.title)}`,
      "-f", config.muxer, partPath,
    ], { cwd: chunksDirectory, signal: input.signal });
    durationSeconds = await probeSoundCaseAudio(partPath, input.format, execFile);
  } catch (error) {
    workError = error;
  }
  try {
    await input.afterWork?.();
  } catch (error) {
    await fs.rm(partPath, { force: true });
    throw error;
  }
  if (workError) {
    await fs.rm(partPath, { force: true });
    throw workError;
  }
  try {
    await promoteSoundCaseFile(partPath, finalPath);
    return { format: input.format, durationSeconds, contentType: config.contentType, fileName };
  } finally {
    await fs.rm(partPath, { force: true });
  }
}
