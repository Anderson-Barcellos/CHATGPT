import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { GoogleGenAI, Modality } from "@google/genai";
import { GEMINI_TTS_PART_CONCURRENCY, geminiTtsStyle, splitGeminiSpeechText, type GeminiTtsSettings } from "../tts/geminiTts";
import { GeminiTtsError, synthesizeGeminiTts } from "./geminiTts";

/**
 * Leitura contínua com o Gemini Live. O Live é um modelo de conversa: fala em tempo
 * real por uma sessão aberta, sem devolver arquivo. Aqui o servidor segura a sessão,
 * manda o texto um trecho por vez, converte o PCM que chega em MP3 e guarda os bytes
 * em memória, para o navegador tocar enquanto a fala sai e salvar o arquivo no fim.
 *
 * Medido em 28/11/2026 com `gemini-3.8-live`: primeiro som em cerca de 0,75 s, áudio
 * gerado umas cinco vezes mais rápido do que dura (20 s de fala em 4 s) e texto
 * científico lido ao pé da letra. O Google avisa `generationComplete` quando o áudio
 * do turno terminou de chegar e só manda `turnComplete` depois do tempo que a fala
 * levaria tocando; mandar o trecho seguinte no primeiro aviso não perde áudio (o turno
 * anterior é dado como interrompido, já inteiro). O Live usa o Charon pronto,
 * porque a voz remixada do TTS ("Charon da fronteira") é do tipo `prompted`,
 * não aceito no Live. Nos balões usamos o Gemini 3.8 Flash TTS por partes
 * com a voz de fato escolhida e o mesmo fluxo MP3 para o navegador.
 */
export const GEMINI_LIVE_MODEL = "gemini-3.8-live";
export const GEMINI_LIVE_VOICE = "Charon";
/**
 * Cada parágrafo vira um turno da mesma sessão, que guarda o tom do que já foi lido.
 * Com vários parágrafos num turno só, o Live às vezes lê o primeiro e encerra o turno
 * (1 em 6 leituras, medido em 28/11/2026): é um modelo de conversa, não um leitor.
 */
const PART_LIMIT = 1500;
/** Títulos e itens curtos seguidos andam juntos, para não virar um turno por linha. */
const SHORT_PARAGRAPH = 160;
/** Abaixo disto, a transcrição mostra que o Live parou antes do fim do trecho. */
const COMPLETE_ABOVE = 0.85;
/** A transcrição só vale como prova quando quase tudo nela é o próprio texto. */
const TRUSTED_ABOVE = 0.8;
const MAX_RESUMES = 3;
/**
 * Sem transcrição confiável, a duração decide: o Charon gasta de 0,07 a 0,10 s por
 * caractere, e o turno encurtado que foi medido ficou em 0,017.
 */
const FULL_SECONDS_PER_CHAR = 0.05;
/** Respiro entre dois trechos, o mesmo do Pampa: o áudio de um turno acaba rente à última palavra. */
const PART_GAP = Buffer.alloc(Math.round(0.28 * 48_000 / 2) * 2);
/** A conexão do Live dura cerca de 10 minutos; um trecho de 1.500 caracteres é gerado em uns 30 s. */
const ROTATE_AFTER_MS = 6 * 60_000;
const CONNECT_TIMEOUT_MS = 15_000;
const SILENCE_TIMEOUT_MS = 30_000;
const MAX_ACTIVE = 2;
/** Leitura em andamento que ninguém toca nem consulta é abandono (aba fechada). */
const ABANDONED_AFTER_MS = 3 * 60_000;
const KEEP_FINISHED_MS = 30 * 60_000;
const PCM_BYTES_PER_SECOND = 48_000;
/**
 * O MP3 sai a 128 kbps constantes, 24 kHz: cada quadro tem 384 bytes e 24 ms, sem
 * cabeçalho no arquivo. Por isso um instante da leitura vira um byte exato, e o
 * navegador pode pedir o áudio "a partir de tal segundo" sem ter baixado o que vem antes.
 */
const MP3_FRAME_BYTES = 384;
const MP3_BYTES_PER_SECOND = 16_000;

/** Byte do quadro em que começa o instante pedido. */
export function geminiLiveByteAt(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.floor((seconds * MP3_BYTES_PER_SECOND) / MP3_FRAME_BYTES) * MP3_FRAME_BYTES;
}
/** Ritmo medido do Charon no Live, usado até o primeiro trecho terminar. */
const DEFAULT_SECONDS_PER_CHAR = 0.093;

export class GeminiLiveError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
  }
}

export type LiveEvents = {
  onAudio(pcm: Buffer): void;
  onTranscript(text: string): void;
  /** O áudio do turno terminou de chegar. */
  onGenerationComplete(): void;
  /** Fim do turno no relógio do Google: chega depois do tempo que a fala levaria tocando. */
  onTurnComplete(): void;
  onClose(): void;
};
export type LiveConnection = { send(text: string): void; close(): void };
export type LiveConnector = (options: {
  apiKey: string;
  instruction: string;
  events: LiveEvents;
}) => Promise<LiveConnection>;
export type Mp3Encoder = { write(pcm: Buffer): void; end(): void; kill(): void };
export type EncoderFactory = (handlers: { onData(chunk: Buffer): void; onClose(ok: boolean): void }) => Mp3Encoder;

export type GeminiLiveReadingStatus = {
  state: "reading" | "done" | "error";
  error: string | null;
  /** Segundos de fala já recebidos e a duração prevista da leitura inteira. */
  seconds: number;
  estimatedSeconds: number;
  part: number;
  parts: number;
  /** Algum trecho pode não ter sido lido até o fim, mesmo depois das retomadas. */
  drift: boolean;
};

type Reading = {
  id: string;
  ttsRequest: AbortController | null;
  parts: string[];
  totalChars: number;
  part: number;
  state: "reading" | "done" | "error";
  error: string | null;
  chunks: Buffer[];
  pcmBytes: number;
  turnBytes: number;
  doneChars: number;
  doneSeconds: number;
  /** Algum trecho não foi lido até o fim, mesmo depois das retomadas. */
  incomplete: boolean;
  transcript: string;
  /** O codificador terminou: não chega mais nenhum byte de MP3. */
  sealed: boolean;
  waiters: Set<() => void>;
  connection: LiveConnection | null;
  /** Identifica a conexão vigente; eventos de uma conexão já trocada são ignorados. */
  token: object | null;
  encoder: Mp3Encoder;
  turnDone: ((outcome: "complete" | "closed") => void) | null;
  silence: ReturnType<typeof setTimeout> | null;
  touchedAt: number;
};

type Store = { readings: Map<string, Reading>; sweeper: ReturnType<typeof setInterval> | null };
// As rotas do Next podem carregar cópias separadas deste módulo; o estado mora no processo.
const holder = globalThis as typeof globalThis & { __gauchoGeminiLiveReadings?: Store };
const store: Store = (holder.__gauchoGeminiLiveReadings ??= { readings: new Map(), sweeper: null });

export function geminiLiveInstruction(settings: GeminiTtsSettings): string {
  return [
    "Você é um leitor de textos. A cada mensagem, leia em voz alta exatamente o texto recebido, palavra por palavra, do início ao fim.",
    "Não comente, não resuma, não responda ao conteúdo, não cumprimente e não acrescente nada antes ou depois.",
    geminiTtsStyle({ ...settings, voice: "charon" }),
  ].join(" ");
}

/** Números por extenso: o Live fala assim o que o texto traz em algarismos. */
const NUMBER_WORDS = new Set(("zero uma dois duas três quatro cinco seis sete oito nove dez onze doze treze quatorze catorze quinze dezesseis "
  + "dezessete dezoito dezenove vinte trinta quarenta cinquenta sessenta setenta oitenta noventa cem cento duzentos duzentas trezentos "
  + "quatrocentos quinhentos seiscentos setecentos oitocentos novecentos mil milhão milhões vírgula ponto por meio").split(" "));

/** Palavras que contam na conferência, com a posição em que cada uma termina no texto. */
function tokens(value: string): { word: string; end: number }[] {
  const found: { word: string; end: number }[] = [];
  for (const match of value.normalize("NFC").matchAll(/[\p{L}\p{N}]+/gu)) {
    const word = match[0].toLowerCase();
    if (word.length > 2 && !/\p{N}/u.test(word) && !NUMBER_WORDS.has(word)) found.push({ word, end: match.index + match[0].length });
  }
  return found;
}

function words(value: string): string[] {
  return tokens(value).map((token) => token.word);
}

/** Última linha da tabela de maior sequência em comum, depois de cada palavra de `wanted`. */
function commonAfterEach(wanted: string[], spoken: string[]): number[] {
  const totals: number[] = [];
  let row = new Uint16Array(spoken.length + 1);
  for (const word of wanted) {
    const next = new Uint16Array(spoken.length + 1);
    for (let index = 1; index <= spoken.length; index += 1) {
      next[index] = word === spoken[index - 1] ? row[index - 1] + 1 : Math.max(row[index], next[index - 1]);
    }
    row = next;
    totals.push(row[spoken.length]);
  }
  return totals;
}

/**
 * Até onde a fala transcrita cobriu o trecho pedido. `coverage` é a parte das palavras
 * do trecho que apareceu em ordem; `precision`, a parte das palavras transcritas que é
 * do trecho; `spokenChars`, a posição no texto logo depois da última palavra falada.
 * `null` quando não há transcrição. Números, algarismos e palavras de até duas letras
 * ficam fora da conta, porque o Live fala números e unidades por extenso.
 *
 * A transcrição do Google costuma acompanhar a fala: quando o Live encerra o turno
 * cedo, ela termina no mesmo ponto, e é dali que a leitura é retomada. Mas nem sempre
 * presta: numa das medições veio o raciocínio do modelo em inglês no lugar da fala,
 * com o áudio inteiro. Por isso só vale como prova com `precision` alta.
 */
export function spokenExtent(text: string, heard: string): { coverage: number; precision: number; spokenChars: number } | null {
  const wanted = tokens(text);
  const spoken = words(heard);
  if (!spoken.length) return null;
  if (!wanted.length) return { coverage: 1, precision: 0, spokenChars: text.length };
  const totals = commonAfterEach(wanted.map((token) => token.word), spoken);
  const total = totals[totals.length - 1];
  return { coverage: total / wanted.length, precision: total / spoken.length, spokenChars: total ? wanted[totals.indexOf(total)].end : 0 };
}

/** Um parágrafo por trecho; parágrafo longo é fatiado em frases e linhas curtas seguidas andam juntas. */
export function splitGeminiLiveText(text: string): string[] {
  const parts: string[] = [];
  let short = "";
  for (const paragraph of text.split(/\n+/).map((line) => line.trim()).filter(Boolean)) {
    if (paragraph.length < SHORT_PARAGRAPH && short.length + paragraph.length < SHORT_PARAGRAPH) {
      short = short ? `${short}\n${paragraph}` : paragraph;
      continue;
    }
    if (short) parts.push(short);
    short = "";
    if (paragraph.length < SHORT_PARAGRAPH) short = paragraph;
    else parts.push(...splitGeminiSpeechText(paragraph, [PART_LIMIT]));
  }
  if (short) parts.push(short);
  return parts;
}

export const connectGeminiLive: LiveConnector = async ({ apiKey, instruction, events }) => {
  const session = await new GoogleGenAI({ apiKey }).live.connect({
    model: GEMINI_LIVE_MODEL,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_LIVE_VOICE } },
      },
      outputAudioTranscription: {},
      systemInstruction: instruction,
    },
    callbacks: {
      onmessage: (message) => {
        const content = message.serverContent;
        if (!content) return;
        if (content.outputTranscription?.text) events.onTranscript(content.outputTranscription.text);
        for (const part of content.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) events.onAudio(Buffer.from(part.inlineData.data, "base64"));
        }
        if (content.generationComplete) events.onGenerationComplete();
        if (content.turnComplete) events.onTurnComplete();
      },
      onerror: () => events.onClose(),
      onclose: () => events.onClose(),
    },
  });
  return {
    send: (text) => session.sendClientContent({ turns: [{ role: "user", parts: [{ text }] }], turnComplete: true }),
    close: () => session.close(),
  };
};

/**
 * MP3 a 128 kbps constantes. O Chrome só começa a tocar um MP3 em fluxo depois de
 * receber perto de 27 KB: a 128 kbps isso dá 1,7 s, a 64 kbps dava 4,3 s (medido).
 */
const ffmpegEncoder: EncoderFactory = ({ onData, onClose }) => {
  const child = spawn("/usr/bin/ffmpeg", ["-hide_banner", "-loglevel", "error", "-probesize", "32", "-analyzeduration", "0", "-fflags", "nobuffer", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "pipe:0",
    "-codec:a", "libmp3lame", "-b:a", "128k", "-write_xing", "0", "-id3v2_version", "0", "-flush_packets", "1", "-f", "mp3", "pipe:1"],
  { stdio: ["pipe", "pipe", "ignore"] });
  let closed = false;
  const close = (ok: boolean) => {
    if (closed) return;
    closed = true;
    onClose(ok);
  };
  child.stdout.on("data", onData);
  child.on("close", (code) => close(code === 0));
  child.on("error", () => close(false));
  child.stdin.on("error", () => undefined);
  return {
    write: (pcm) => { child.stdin.write(pcm); },
    end: () => child.stdin.end(),
    kill: () => { child.kill("SIGKILL"); },
  };
};

function notify(reading: Reading) {
  for (const waiter of [...reading.waiters]) waiter();
}

function closeConnection(reading: Reading) {
  const connection = reading.connection;
  reading.token = null;
  reading.connection = null;
  if (reading.silence) clearTimeout(reading.silence);
  reading.silence = null;
  try { connection?.close(); } catch { /* a sessão já estava fechada */ }
}

/** Encerra a geração; o codificador ainda entrega os últimos quadros antes de selar. */
function finish(reading: Reading, error: string | null) {
  if (reading.state !== "reading") return;
  closeConnection(reading);
  reading.turnDone?.("closed");
  reading.turnDone = null;
  if (error) {
    reading.state = "error";
    reading.error = error;
  }
  reading.encoder.end();
  setTimeout(() => {
    if (reading.sealed) return;
    reading.encoder.kill();
    seal(reading, false);
  }, 5_000).unref();
  notify(reading);
}

function seal(reading: Reading, ok: boolean) {
  if (reading.sealed) return;
  reading.sealed = true;
  reading.ttsRequest?.abort();
  if (reading.state === "reading") {
    reading.state = ok ? "done" : "error";
    if (!ok) reading.error = "Não consegui converter o áudio da leitura.";
  }
  reading.touchedAt = Date.now();
  notify(reading);
}

/** Sem `generationComplete`, o fim do turno só chega depois do tempo da fala: a espera cresce com ela. */
function armSilence(reading: Reading) {
  if (reading.silence) clearTimeout(reading.silence);
  const spoken = (reading.turnBytes / PCM_BYTES_PER_SECOND) * 1000;
  reading.silence = setTimeout(() => finish(reading, "O Gemini Live parou de responder."), SILENCE_TIMEOUT_MS + spoken);
  reading.silence.unref();
}

type TurnOutcome = "complete" | "closed" | "failed";

/** Manda um texto como turno, na conexão vigente ou numa nova, e espera o áudio terminar de chegar. */
async function speak(
  reading: Reading, text: string, apiKey: string, instruction: string, connect: LiveConnector, now: () => number, clock: { connectedAt: number },
): Promise<TurnOutcome> {
  if (!reading.connection || now() - clock.connectedAt > ROTATE_AFTER_MS) {
    closeConnection(reading);
    const token = {};
    const current = () => reading.token === token && reading.state === "reading";
    const events: LiveEvents = {
      onAudio: (pcm) => {
        if (!current() || !pcm.length) return;
        reading.pcmBytes += pcm.length;
        reading.turnBytes += pcm.length;
        armSilence(reading);
        reading.encoder.write(pcm);
      },
      onTranscript: (piece) => {
        if (current()) reading.transcript += piece;
      },
      onGenerationComplete: () => {
        if (current()) reading.turnDone?.("complete");
      },
      onTurnComplete: () => {
        // O fim do turno anterior chega atrasado, logo depois do envio do trecho seguinte.
        if (current() && reading.turnBytes) reading.turnDone?.("complete");
      },
      onClose: () => {
        if (current()) reading.turnDone?.("closed");
      },
    };
    let connection: LiveConnection;
    try {
      connection = await Promise.race([
        connect({ apiKey, instruction, events }),
        new Promise<never>((_, reject) => { setTimeout(() => reject(new Error("timeout")), CONNECT_TIMEOUT_MS).unref(); }),
      ]);
    } catch {
      finish(reading, "Não consegui abrir a sessão do Gemini Live.");
      return "failed";
    }
    if (reading.state !== "reading") {
      try { connection.close(); } catch { /* descartada durante a conexão */ }
      return "failed";
    }
    reading.connection = connection;
    reading.token = token;
    clock.connectedAt = now();
  }

  reading.turnBytes = 0;
  const turn = new Promise<"complete" | "closed">((resolve) => { reading.turnDone = resolve; });
  armSilence(reading);
  try {
    reading.connection!.send(text);
  } catch {
    finish(reading, "A sessão do Gemini Live caiu no meio da leitura.");
    return "failed";
  }
  const outcome = await turn;
  reading.turnDone = null;
  if (reading.state !== "reading") return "failed";
  if (outcome === "closed") {
    finish(reading, "A sessão do Gemini Live caiu no meio da leitura.");
    return "failed";
  }
  if (!reading.turnBytes) {
    finish(reading, "O Gemini Live não devolveu áudio para um trecho.");
    return "failed";
  }
  return "complete";
}

async function run(reading: Reading, apiKey: string, instruction: string, connect: LiveConnector, now: () => number) {
  const clock = { connectedAt: 0 };
  for (let index = 0; index < reading.parts.length; index += 1) {
    if (reading.state !== "reading") return;
    reading.part = index;
    let text = reading.parts[index];
    for (let resumes = 0; ; resumes += 1) {
      const heardBefore = reading.transcript.length;
      if (await speak(reading, text, apiKey, instruction, connect, now, clock) !== "complete") return;
      const extent = spokenExtent(text, reading.transcript.slice(heardBefore));
      const trusted = extent !== null && extent.precision >= TRUSTED_ABOVE;
      // Transcrição confiável prova se o trecho saiu inteiro; sem ela, vale a duração do áudio.
      if (trusted ? extent.coverage >= COMPLETE_ABOVE : reading.turnBytes / PCM_BYTES_PER_SECOND >= text.length * FULL_SECONDS_PER_CHAR) break;
      // O Live encerrou o turno antes do fim: pede o resto, a partir de onde a fala parou.
      const rest = trusted ? text.slice(extent.spokenChars).replace(/^[\s.,;:!?…)\]"'”’»]+/u, "") : text;
      if (!rest) break;
      if (!trusted || resumes >= MAX_RESUMES) {
        reading.incomplete = true;
        console.warn(`Gemini Live: trecho ${index + 1}/${reading.parts.length} pode ter ficado sem ${rest.length} de ${reading.parts[index].length} caracteres.`);
        break;
      }
      text = rest;
    }
    if (index + 1 < reading.parts.length) {
      reading.pcmBytes += PART_GAP.length;
      reading.encoder.write(PART_GAP);
    }
    reading.doneChars += reading.parts[index].length;
    reading.doneSeconds = reading.pcmBytes / PCM_BYTES_PER_SECOND;
  }
  finish(reading, null);
}

/** Mantém só a próxima parte adiantada. A ordem de conclusão do Google não muda a do MP3. */
async function runChatTts(reading: Reading, apiKey: string, settings: GeminiTtsSettings, request: AbortController) {
  const { signal } = request;
  const synthesize = async (text: string) => {
    try {
      const wav = await synthesizeGeminiTts(text, apiKey, settings, signal);
      // synthesizeGeminiTts normaliza a saída para WAV PCM mono de 24 kHz, cabeçalho de 44 bytes.
      return { pcm: Buffer.from(wav.subarray(44)) };
    } catch (cause) {
      // Uma parte adiantada pode falhar antes de ser aguardada.
      return { error: cause instanceof GeminiTtsError ? cause.message : "Não consegui gerar a leitura com o Gemini TTS." };
    }
  };
  const pending = reading.parts.slice(0, GEMINI_TTS_PART_CONCURRENCY).map(synthesize);
  for (const [index, text] of reading.parts.entries()) {
    reading.part = index;
    const result = await pending.shift()!;
    if (signal.aborted) return;
    if (!result.pcm) {
      request.abort();
      finish(reading, result.error);
      return;
    }
    reading.encoder.write(result.pcm);
    reading.pcmBytes += result.pcm.length;
    reading.doneChars += text.length;
    reading.doneSeconds = reading.pcmBytes / PCM_BYTES_PER_SECOND;
    const next = reading.parts[index + GEMINI_TTS_PART_CONCURRENCY];
    if (next) pending.push(synthesize(next));
  }
  finish(reading, null);
}

function discard(reading: Reading) {
  store.readings.delete(reading.id);
  reading.ttsRequest?.abort();
  closeConnection(reading);
  reading.turnDone?.("closed");
  reading.turnDone = null;
  if (reading.state === "reading") {
    reading.state = "error";
    reading.error = "Leitura descartada.";
  }
  if (!reading.sealed) reading.encoder.kill();
  reading.sealed = true;
  reading.chunks = [];
  notify(reading);
}

function sweep() {
  const now = Date.now();
  for (const reading of [...store.readings.values()]) {
    const limit = reading.state === "reading" ? ABANDONED_AFTER_MS : KEEP_FINISHED_MS;
    if (now - reading.touchedAt > limit) discard(reading);
  }
  if (!store.readings.size && store.sweeper) {
    clearInterval(store.sweeper);
    store.sweeper = null;
  }
}

function touch(id: string): Reading | null {
  const reading = store.readings.get(id) ?? null;
  if (reading) reading.touchedAt = Date.now();
  return reading;
}

export function startGeminiLiveReading(
  text: string,
  apiKey: string,
  settings: GeminiTtsSettings,
  options: { fromChatMessage?: boolean; connect?: LiveConnector; encoder?: EncoderFactory; now?: () => number } = {},
): { id: string; parts: number; estimatedSeconds: number } {
  sweep();
  const active = [...store.readings.values()].filter((reading) => reading.state === "reading").length;
  if (active >= MAX_ACTIVE) throw new GeminiLiveError("Já há duas leituras ao vivo em andamento. Pare uma delas e tente de novo.", 429);

  const parts = options.fromChatMessage ? splitGeminiSpeechText(text) : splitGeminiLiveText(text);
  if (!parts.length) throw new GeminiLiveError("Informe um texto para a leitura ao vivo.", 400);
  const reading: Reading = {
    id: randomUUID(), ttsRequest: options.fromChatMessage ? new AbortController() : null,
    parts, totalChars: parts.reduce((total, part) => total + part.length, 0), part: 0,
    state: "reading", error: null, chunks: [], pcmBytes: 0, turnBytes: 0, doneChars: 0, doneSeconds: 0, incomplete: false,
    transcript: "", sealed: false, waiters: new Set(), connection: null, token: null,
    encoder: undefined as unknown as Mp3Encoder, turnDone: null, silence: null, touchedAt: Date.now(),
  };
  reading.encoder = (options.encoder ?? ffmpegEncoder)({
    onData: (chunk) => {
      if (reading.sealed) return;
      reading.chunks.push(chunk);
      notify(reading);
    },
    onClose: (ok) => seal(reading, ok),
  });
  store.readings.set(reading.id, reading);
  store.sweeper ??= setInterval(sweep, 30_000);
  store.sweeper.unref();
  if (reading.ttsRequest) {
    void runChatTts(reading, apiKey, settings, reading.ttsRequest);
  } else {
    void run(reading, apiKey, geminiLiveInstruction(settings), options.connect ?? connectGeminiLive, options.now ?? Date.now);
  }
  return { id: reading.id, parts: parts.length, estimatedSeconds: Math.round(reading.totalChars * DEFAULT_SECONDS_PER_CHAR) };
}

export function geminiLiveReadingStatus(id: string): GeminiLiveReadingStatus | null {
  const reading = touch(id);
  if (!reading) return null;
  const seconds = reading.pcmBytes / PCM_BYTES_PER_SECOND;
  const rate = reading.doneChars ? reading.doneSeconds / reading.doneChars : DEFAULT_SECONDS_PER_CHAR;
  const estimated = reading.state === "reading"
    ? Math.max(seconds, reading.doneSeconds + (reading.totalChars - reading.doneChars) * rate) : seconds;
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    state: reading.state === "reading" || reading.sealed ? reading.state : "reading",
    error: reading.error, seconds: round(seconds), estimatedSeconds: round(estimated),
    part: reading.part + 1, parts: reading.parts.length, drift: reading.incomplete,
  };
}

/** O MP3 a partir de um byte: entrega o que já existe e segue enquanto a leitura durar. */
export function geminiLiveReadingStream(id: string, fromByte = 0): ReadableStream<Uint8Array> | null {
  const reading = touch(id);
  if (!reading) return null;
  let index = 0;
  let skip = fromByte;
  let wake: (() => void) | null = null;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      for (;;) {
        if (index < reading.chunks.length) {
          reading.touchedAt = Date.now();
          const chunk = reading.chunks[index];
          index += 1;
          if (skip >= chunk.length) {
            skip -= chunk.length;
            continue;
          }
          controller.enqueue(new Uint8Array(skip ? chunk.subarray(skip) : chunk));
          skip = 0;
          return;
        }
        if (reading.sealed) {
          controller.close();
          return;
        }
        await new Promise<void>((resolve) => {
          wake = resolve;
          reading.waiters.add(resolve);
        });
        if (wake) reading.waiters.delete(wake);
        wake = null;
      }
    },
    cancel() {
      if (wake) {
        reading.waiters.delete(wake);
        wake();
      }
    },
  });
}

/** A leitura completa; só existe depois que a geração terminou sem erro. */
export function geminiLiveReadingFile(id: string): Buffer | null {
  const reading = touch(id);
  if (!reading || reading.state !== "done" || !reading.sealed) return null;
  return Buffer.concat(reading.chunks);
}

export function discardGeminiLiveReading(id: string): boolean {
  const reading = store.readings.get(id);
  if (!reading) return false;
  discard(reading);
  return true;
}

/** Só para testes: descarta tudo e para a faxina periódica. */
export function resetGeminiLiveReadings() {
  for (const reading of [...store.readings.values()]) discard(reading);
  if (store.sweeper) clearInterval(store.sweeper);
  store.sweeper = null;
}
