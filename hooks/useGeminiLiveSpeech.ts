"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readGeminiTtsSettings } from "@/hooks/useGeminiTtsSettings";
import { describeAudioPlayError, primeBrowserAudio } from "@/lib/tts/browserAudio";
import { GEMINI_TTS_TEXT_LIMIT, type GeminiTtsSettings } from "@/lib/tts/geminiTts";
import { sanitizeSpeechText } from "@/lib/tts/speechText";
import { apiUrl } from "@/lib/utils";

type SpeechStatus = "idle" | "connecting" | "ready" | "speaking" | "paused" | "completed" | "error";
type SpeechState = {
  status: SpeechStatus;
  readingSettings: GeminiTtsSettings | null;
  firstAudioMs: number | null;
  error: string | null;
  /** Endereço do MP3 completo; só existe depois que a geração terminou. */
  audioUrl: string | null;
  /** A fala ainda está sendo gerada no servidor, mesmo com a escuta parada. */
  generating: boolean;
  /** Falha de geração que a escuta ainda não alcançou. */
  generationError: string | null;
  /** A transcrição da fala trouxe palavras que não são do texto pedido. */
  drift: boolean;
  currentTime: number;
  duration: number;
  /** A duração é uma previsão enquanto a geração não termina. */
  durationEstimated: boolean;
  /** Segundos já gerados; é até onde dá para avançar. */
  bufferedTime: number;
};
const idle: SpeechState = {
  readingSettings: null,
  status: "idle", firstAudioMs: null, error: null, audioUrl: null, generating: false, generationError: null, drift: false,
  currentTime: 0, duration: 0, durationEstimated: false, bufferedTime: 0,
};
const POLL_MS = 1_500;
/** Folga para o avanço não cair exatamente no fim do que já foi gerado. */
const SEEK_END_MARGIN = 0.25;
/** O MP3 do servidor tem quadros de 24 ms; a entrega "a partir de" começa sempre num deles. */
const FRAME_MS = 24;

type ReadingStatus = {
  state: "reading" | "done" | "error";
  error: string | null;
  seconds: number;
  estimatedSeconds: number;
  drift: boolean;
};

/**
 * Uma leitura contínua. O servidor segura a sessão do Gemini Live e devolve um MP3
 * em fluxo; o navegador toca pelo elemento de áudio nativo, que segue com a tela
 * bloqueada. A fala é gerada bem mais rápido do que dura, então a geração corre
 * adiantada à escuta e continua mesmo com ela pausada ou parada.
 */
type Session = {
  request: AbortController;
  startedAt: number;
  /** Endereço da leitura no servidor; nulo até o servidor aceitar o pedido. */
  url: string | null;
  poll: ReturnType<typeof setTimeout> | null;
  /** Já há áudio carregado no elemento. */
  live: boolean;
  /** Segundo da leitura em que começa o áudio carregado agora (ver `seekBy`). */
  offset: number;
  started: boolean;
  completed: boolean;
  done: boolean;
  seconds: number;
  failure: string | null;
};

function mediaSession(): MediaSession | null {
  return typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : null;
}

export function useGeminiLiveSpeech(fromChatMessage = false) {
  const [state, setState] = useState<SpeechState>(idle);
  const sessionRef = useRef<Session | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const watchRef = useRef<(session: Session) => void>(() => {});

  const release = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) return;
    if (session.poll) clearTimeout(session.poll);
    session.request.abort();
    const audio = audioRef.current;
    if (audio && session.live) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      const media = mediaSession();
      if (media) {
        media.metadata = null;
        media.playbackState = "none";
        media.setActionHandler("play", null);
        media.setActionHandler("pause", null);
      }
    }
    // Fecha a sessão no Google e solta o áudio guardado no servidor.
    if (session.url) void fetch(session.url, { method: "DELETE", keepalive: true }).catch(() => undefined);
  }, []);

  const stop = useCallback(() => {
    release();
    setState(idle);
  }, [release]);

  const fail = useCallback((session: Session, message: string) => {
    if (sessionRef.current !== session) return;
    release();
    setState({ ...idle, status: "error", error: message });
  }, [release]);

  const play = useCallback(async (session: Session, audio: HTMLAudioElement) => {
    try {
      await audio.play();
    } catch (error) {
      if (sessionRef.current !== session) return;
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError") setState((current) => ({ ...current, status: "ready", error: null }));
      // AbortError vem de uma pausa ou da troca de fonte: nada a fazer.
      else if (name !== "AbortError") fail(session, describeAudioPlayError(error, "Não consegui tocar o áudio do Gemini Live."));
    }
  }, [fail]);

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = "auto";
    const live = () => {
      const session = sessionRef.current;
      return session?.live ? session : null;
    };
    audio.onplaying = () => {
      const session = live();
      if (!session) return;
      session.started = true;
      session.completed = false;
      const media = mediaSession();
      if (media) {
        if (!media.metadata && typeof MediaMetadata !== "undefined") {
          media.metadata = new MediaMetadata({ title: "Leitura em voz alta", artist: "Gemini Live · Charon" });
        }
        media.playbackState = "playing";
        media.setActionHandler("play", () => { void audio.play().catch(() => undefined); });
        media.setActionHandler("pause", () => audio.pause());
      }
      setState((current) => ({
        ...current, status: "speaking", error: null,
        firstAudioMs: current.firstAudioMs ?? Math.round(performance.now() - session.startedAt),
      }));
    };
    audio.onpause = () => {
      const session = live();
      if (!session || audio.ended || session.completed) return;
      const media = mediaSession();
      if (media) media.playbackState = "paused";
      setState((current) => (current.status === "speaking" ? { ...current, status: "paused" } : current));
    };
    audio.ontimeupdate = () => {
      const session = live();
      if (!session) return;
      const currentTime = session.offset + audio.currentTime;
      setState((current) => (current.currentTime === currentTime ? current : { ...current, currentTime }));
    };
    audio.onended = () => {
      const session = live();
      if (!session) return;
      // O fluxo acaba cedo quando a geração quebra: a falha vale mais que o fim.
      if (session.failure) {
        fail(session, session.failure);
        return;
      }
      session.completed = true;
      setState((current) => ({ ...current, status: "completed", currentTime: session.done ? session.seconds : current.currentTime }));
    };
    audio.onerror = () => {
      const session = live();
      if (session) fail(session, session.failure ?? "O navegador não conseguiu abrir o áudio do Gemini Live.");
    };
    audioRef.current = audio;
    return audio;
  }, [fail]);

  /** Consulta o andamento da geração até ela terminar; a escuta não depende disso. */
  const watch = useCallback(async (session: Session) => {
    if (sessionRef.current !== session || !session.url) return;
    session.poll = null;
    let status: ReadingStatus | null = null;
    try {
      const response = await fetch(`${session.url}/status`, { cache: "no-store", signal: session.request.signal });
      if (response.ok) status = await response.json() as ReadingStatus;
      else if (response.status === 404) {
        fail(session, "A leitura ao vivo não está mais disponível.");
        return;
      }
    } catch {
      // Falha de rede passageira: tenta de novo no próximo ciclo.
    }
    if (sessionRef.current !== session) return;
    if (status) {
      session.seconds = status.seconds;
      if (status.state === "error") {
        const message = status.error ?? "Não consegui concluir a leitura com o Gemini Live.";
        session.failure = message;
        // Sem nenhum som tocado, ou com a escuta já no fim do que saiu, não há o que esperar.
        if (!session.started || session.completed) fail(session, message);
        else setState((current) => ({ ...current, generating: false, generationError: message, bufferedTime: status.seconds, duration: status.seconds, durationEstimated: false }));
        return;
      }
      session.done = status.state === "done";
      setState((current) => ({
        ...current, generating: !session.done, drift: status.drift, bufferedTime: status.seconds,
        duration: status.estimatedSeconds, durationEstimated: !session.done, audioUrl: session.done ? session.url : null,
      }));
      if (session.done) return;
    }
    session.poll = setTimeout(() => watchRef.current(session), POLL_MS);
  }, [fail]);

  useEffect(() => {
    watchRef.current = (session) => { void watch(session); };
  }, [watch]);

  const start = useCallback(async (input: { text: string }) => {
    release();
    const audio = ensureAudio();
    primeBrowserAudio(audio, unlockedRef);
    const session: Session = {
      request: new AbortController(), startedAt: performance.now(), url: null, poll: null,
      live: false, offset: 0, started: false, completed: false, done: false, seconds: 0, failure: null,
    };
    sessionRef.current = session;
    const { signal } = session.request;
    const settings = readGeminiTtsSettings();
    setState({ ...idle, status: "connecting", generating: true, readingSettings: settings });

    try {
      const text = sanitizeSpeechText(input.text, { preserveParagraphs: true });
      if (!text) throw new Error("Este conteúdo não tem texto para ler.");
      if (text.length > GEMINI_TTS_TEXT_LIMIT) throw new Error("O Gemini Live aceita até 20.000 caracteres por leitura.");
      const response = await fetch(apiUrl("/api/tts/gemini/live"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, ...settings, ...(fromChatMessage && { surface: "chat-message" }) }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
      });
      const result = await response.json().catch(() => null) as { id?: string; estimatedSeconds?: number; error?: string } | null;
      if (!response.ok || !result?.id) throw new Error(result?.error ?? "Não consegui abrir a leitura com o Gemini Live.");
      if (signal.aborted || sessionRef.current !== session) {
        void fetch(apiUrl(`/api/tts/gemini/live/${result.id}`), { method: "DELETE", keepalive: true }).catch(() => undefined);
        return;
      }
      session.url = apiUrl(`/api/tts/gemini/live/${result.id}`);
      session.live = true;
      setState((current) => ({ ...current, duration: result.estimatedSeconds ?? 0, durationEstimated: true }));
      audio.src = session.url;
      void play(session, audio);
      void watch(session);
    } catch (error) {
      if (sessionRef.current !== session) return;
      fail(session, error instanceof DOMException && error.name === "TimeoutError" ? "O Gemini Live demorou demais para responder."
        : error instanceof Error ? error.message : "Não consegui abrir a leitura com o Gemini Live.");
    }
  }, [ensureAudio, fail, fromChatMessage, play, release, watch]);

  const toggle = useCallback(() => {
    const session = sessionRef.current;
    const audio = audioRef.current;
    if (!session?.live || !audio || !session.url) return;
    if (session.completed) {
      // Depois do fim, recomeça do início.
      session.completed = false;
      session.offset = 0;
      audio.src = session.url;
      setState((current) => ({ ...current, currentTime: 0 }));
      void play(session, audio);
    } else if (audio.paused) void play(session, audio);
    else audio.pause();
  }, [play]);

  /**
   * Para a escuta e volta ao início sem descartar nada: a geração segue no servidor
   * e o arquivo completo fica disponível para salvar. `stop` é quem descarta.
   */
  const stopPlayback = useCallback(() => {
    const session = sessionRef.current;
    const audio = audioRef.current;
    if (!session?.live || !audio || !session.url) return;
    session.completed = false;
    session.offset = 0;
    audio.pause();
    audio.src = session.url;
    setState((current) => ({ ...current, status: "paused", currentTime: 0 }));
  }, []);

  /**
   * Avança ou volta dentro do que o servidor já gerou. O navegador baixa o fluxo só
   * um pouco à frente da escuta (no celular, uns 3 s): fora desse trecho, o player
   * pede ao servidor o áudio a partir do ponto desejado e soma esse começo ao relógio.
   */
  const seekBy = useCallback((seconds: number) => {
    const session = sessionRef.current;
    const audio = audioRef.current;
    if (!session?.live || !audio || !session.url) return;
    const wanted = Math.min(Math.max(session.offset + audio.currentTime + seconds, 0), Math.max(session.seconds - SEEK_END_MARGIN, 0));
    const local = wanted - session.offset;
    const ranges = audio.buffered;
    let downloaded = false;
    for (let index = 0; index < (ranges?.length ?? 0); index += 1) {
      if (local >= ranges.start(index) && local <= ranges.end(index) - SEEK_END_MARGIN) downloaded = true;
    }
    const resume = !audio.paused && !session.completed;
    session.completed = false;
    let target = wanted;
    if (downloaded) audio.currentTime = local;
    else {
      target = (Math.floor((wanted * 1000) / FRAME_MS) * FRAME_MS) / 1000;
      session.offset = target;
      audio.src = target ? `${session.url}?from=${target.toFixed(3)}` : session.url;
      if (resume) void play(session, audio);
    }
    setState((current) => ({ ...current, currentTime: target, status: current.status === "completed" ? "paused" : current.status }));
  }, [play]);

  /** Salva o MP3 que o servidor já tem pronto; não há conversão a esperar. */
  const downloadAudio = useCallback(async () => {
    const session = sessionRef.current;
    if (!session?.done || !session.url) return;
    const anchor = document.createElement("a");
    anchor.href = `${session.url}?download=1`;
    anchor.download = "leitura-gemini-live.mp3";
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }, []);

  useEffect(() => release, [release]);

  return {
    ...state,
    isActive: state.status === "connecting" || state.status === "speaking",
    canResume: state.status === "ready" || state.status === "paused" || state.status === "completed",
    canDownload: state.audioUrl !== null,
    isSaving: false,
    toggle,
    start,
    stop,
    stopPlayback,
    seekBy,
    downloadAudio,
  };
}
