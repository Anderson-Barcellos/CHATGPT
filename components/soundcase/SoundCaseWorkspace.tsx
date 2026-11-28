"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { DirectionSidebar } from "@/components/soundcase/DirectionSidebar";
import { SoundCaseEditor } from "@/components/soundcase/SoundCaseEditor";
import { SoundCaseLibrary } from "@/components/soundcase/SoundCaseLibrary";
import { SoundCasePlayer } from "@/components/soundcase/SoundCasePlayer";
import { SoundCaseGrokRealtimeSettings } from "@/components/soundcase/SoundCaseGrokRealtimeSettings";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useSoundCaseRealtimeSession } from "@/components/soundcase/SoundCaseRealtimeProvider";
import { useSoundCase } from "@/hooks/useSoundCase";
import { useSoundCaseLibrary } from "@/hooks/useSoundCaseLibrary";
import { useSoundCaseSettings } from "@/hooks/useSoundCaseSettings";
import { useSoundCaseGrokSettings } from "@/hooks/useSoundCaseGrokSettings";
import { readGeminiTtsSettings } from "@/hooks/useGeminiTtsSettings";
import { soundCaseApi } from "@/lib/soundcase/api";
import styles from "./SoundCase.module.css";

export type SoundCaseWorkspaceVariant = "page" | "panel";

export function prepareSoundCaseRealtimeGeneration(stop: () => void, prime: () => void) {
  stop();
  prime();
}

export function SoundCaseWorkspace({ variant = "page" }: { variant?: SoundCaseWorkspaceVariant }) {
  const soundcase = useSoundCase();
  const { settings, setSettings } = useSoundCaseSettings();
  const { settings: grokSettings, setSettings: setGrokSettings } = useSoundCaseGrokSettings();
  const [generating, setGenerating] = useState(false);
  const [directionOpen, setDirectionOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [expandedVersionId, setExpandedVersionId] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);
  const navigationRef = useRef(false);
  const library = useSoundCaseLibrary(soundcase.projects, soundcase.project, soundcase.selectedVersion);
  const [pendingRealtimeVersionId, setPendingRealtimeVersionId] = useState<string | null>(null);
  // Guarda a versão cujo arquivo está tocando: trocar de versão invalida sozinho, sem effect.
  const [playingFinalVersionId, setPlayingFinalVersionId] = useState<string | null>(null);
  const startedRealtimeVersionRef = useRef<string | null>(null);
  const realtime = useSoundCaseRealtimeSession();
  // Os testes legados mockam somente a sessão OpenAI; em produto o provider sempre entrega Grok.
  const grokRealtime = realtime.grok ?? null;
  const geminiRealtime = realtime.gemini ?? null;
  const isPanel = variant === "panel";

  const stopRealtimeContext = () => {
    realtime.stop();
    grokRealtime?.stop();
    geminiRealtime?.stop();
    setPendingRealtimeVersionId(null);
    startedRealtimeVersionRef.current = null;
  };
  const updateGrokSettings = (next: typeof grokSettings) => {
    // Trocar de engine é uma troca de fonte de áudio: encerra a anterior antes de persistir a preferência.
    if (next.engine !== grokSettings.engine) stopRealtimeContext();
    setGrokSettings(next);
  };
  const words = useMemo(() => {
    const text = soundcase.draftText.trim();
    return text ? text.split(/\s+/u).length : 0;
  }, [soundcase.draftText]);
  const estimate = Math.ceil((words / 150 / (settings.speedOverride ?? 1)) * 60);
  const overLimit = estimate > 90 * 60 || new TextEncoder().encode(soundcase.draftText).byteLength > 1024 * 1024;
  const actionsDisabled = !words || overLimit || Boolean(soundcase.conflict);
  const selectedVersionId = soundcase.selectedVersion?.id ?? null;
  const activeRealtime = grokSettings.engine === "grok" ? grokRealtime ?? realtime
    : grokSettings.engine === "gemini-tts" ? geminiRealtime ?? realtime : realtime;
  const startRealtime = (version: { projectId: string; id: string }) => {
    if (grokSettings.engine === "grok") {
      return grokRealtime?.start({ projectId: version.projectId, versionId: version.id, voice: grokSettings.voice, speed: grokSettings.speed });
    }
    if (grokSettings.engine === "gemini-tts") return geminiRealtime?.start({ projectId: version.projectId, versionId: version.id });
    return realtime.start({ projectId: version.projectId, versionId: version.id });
  };
  const prepareReading = () => {
    if (grokSettings.engine === "openai") prepareSoundCaseRealtimeGeneration(stopRealtimeContext, realtime.prime);
    else {
      stopRealtimeContext();
      if (grokSettings.engine === "grok") grokRealtime?.prime();
    }
  };
  // Realtime tem precedência: o player interrompe o arquivo antes de iniciar a leitura ao vivo.
  const playingRealtime = realtime.isActive ? realtime : grokRealtime?.isActive ? grokRealtime : geminiRealtime;
  const playback = playingRealtime?.isActive && playingRealtime.versionId
    ? { versionId: playingRealtime.versionId, source: "realtime" as const }
    : playingFinalVersionId && playingFinalVersionId === selectedVersionId
      ? { versionId: selectedVersionId, source: "file" as const }
      : null;
  const selectedVoice = soundcase.selectedVersion?.requestedSettings.ttsProvider === "grok"
    ? soundcase.selectedVersion.requestedSettings.grokVoice ?? "orion"
    : soundcase.selectedVersion?.requestedSettings.ttsProvider === "gemini" ? "Charon"
    : soundcase.selectedVersion?.effectiveSettings?.voice.value ?? soundcase.selectedVersion?.direction?.voice ?? null;

  useEffect(() => {
    const version = soundcase.selectedVersion;
    if (!version || version.id !== pendingRealtimeVersionId || !version.direction || !version.effectiveSettings || startedRealtimeVersionRef.current === version.id) return;
    startedRealtimeVersionRef.current = version.id;
    setPendingRealtimeVersionId(null);
    void startRealtime(version);
  // A versão pendente é consumida uma vez; mudanças nas preferências não relêem um snapshot.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingRealtimeVersionId, soundcase.selectedVersion]);

  const generate = async (playbackMode: "realtime" | "silent") => {
    if (playbackMode === "realtime") {
      prepareReading();
      startedRealtimeVersionRef.current = null;
    } else {
      stopRealtimeContext();
    }
    setGenerating(true);
    try {
      // Voz, jeito de ler, cadência e expressividade do Gemini ficam na preferência única de voz e viajam com o pedido.
      const gemini = settings.ttsProvider === "gemini" ? readGeminiTtsSettings() : null;
      const version = await soundcase.generate({
        ...settings, playbackMode,
        ...(gemini ? { geminiVoice: gemini.voice, geminiPersona: gemini.persona, geminiPace: gemini.pace, geminiExpressiveness: gemini.expressiveness } : {}),
      });
      setPendingRealtimeVersionId(playbackMode === "realtime" ? version.id : null);
      setExpandedVersionId(version.id);
      setEditorOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível iniciar a geração.");
    } finally { setGenerating(false); }
  };

  const editor = (
    <SoundCaseEditor
      title={soundcase.project?.title ?? ""}
      text={soundcase.draftText}
      wordCount={words}
      estimatedDurationSeconds={estimate}
      disabled={soundcase.loading || generating || navigating}
      onChange={soundcase.setDraftText}
      onImport={(file) => soundcase.importText(file).then(() => undefined)}
      onCreate={!soundcase.project ? () => {
        stopRealtimeContext();
        return soundcase.createProject({ title: "Novo SoundCase" }).then(() => undefined);
      } : undefined}
    />
  );

  const navigate = async (action: () => Promise<unknown>) => {
    if (navigationRef.current || generating) return;
    navigationRef.current = true;
    setNavigating(true);
    try { await action(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível abrir a narração."); }
    finally { navigationRef.current = false; setNavigating(false); }
  };

  const result = soundcase.selectedVersion ? (
    <SoundCasePlayer
      key={soundcase.selectedVersion.id}
      version={soundcase.selectedVersion}
      audioUrl={soundCaseApi.audioUrl(soundcase.selectedVersion.projectId, soundcase.selectedVersion.id)}
      realtime={{ ...activeRealtime, isActive: activeRealtime.isActive && activeRealtime.versionId === selectedVersionId,
        error: activeRealtime.errorVersionId === selectedVersionId ? activeRealtime.error : null,
        label: grokSettings.engine === "gemini-tts" ? "Gemini TTS · Charon" : undefined,
        generatedAudioReady: grokSettings.engine === "gemini-tts" && Boolean(geminiRealtime?.canResume && geminiRealtime.versionId === selectedVersionId),
        stop: stopRealtimeContext }}
      onStartRealtime={() => {
        if (grokSettings.engine === "gemini-tts" && geminiRealtime?.canResume && geminiRealtime.versionId === selectedVersionId) {
          geminiRealtime.toggle();
          return;
        }
        prepareReading();
        void startRealtime(soundcase.selectedVersion!);
      }}
      onPlaybackChange={(playing) => setPlayingFinalVersionId(playing ? selectedVersionId : null)}
    />
  ) : null;

  return (
    <div className={isPanel ? styles.panelBody : styles.acervoBody} data-variant={variant}>
      <div className={styles.acervoScroll}>
        {soundcase.error ? <p className={styles.acervoError} role="alert">{soundcase.error}</p> : null}
        {soundcase.loading ? <p className={styles.libraryEmpty} role="status">Carregando suas narrações…</p> : null}
        <Collapsible className={styles.settingsSection} open={directionOpen} onOpenChange={setDirectionOpen}>
          <CollapsibleTrigger className={styles.settingsTrigger} aria-label="Configurações do Soundcase" disabled={generating}>
            <SlidersHorizontal />
            <span><strong>Configurações do Soundcase</strong><small>{settings.automatic ? "Direção automática · Luna" : "Direção manual"} · {settings.ttsProvider === "grok" ? "Grok TTS" : settings.ttsProvider === "gemini" ? "Gemini TTS · Charon" : "OpenAI TTS"} · {settings.format.toUpperCase()}</small></span>
            <ChevronDown />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <p className={styles.settingsHint}>Preferências para as próximas gerações, salvas neste navegador. As narrações do acervo mantêm seus ajustes originais.</p>
            <DirectionSidebar settings={settings} onChange={setSettings} onGenerate={(mode) => void generate(mode)}
              busy={generating} disabled={actionsDisabled} showActions={false} />
            <SoundCaseGrokRealtimeSettings settings={grokSettings} onChange={updateGrokSettings} />
          </CollapsibleContent>
        </Collapsible>
        <section hidden={!editorOpen} className={styles.creation} aria-label="Criar narração">
          <div className={styles.creationHeading}>
            <button type="button" disabled={generating || navigating} onClick={() => setEditorOpen(false)}><ArrowLeft /> Voltar ao acervo</button>
            <span>{soundcase.saving ? "Salvando…" : soundcase.isDirty ? "Salvamento pendente" : "Texto salvo"}</span>
          </div>
          {editorOpen ? editor : null}
          <div className={styles.creationActions}>
            <button className={styles.primaryAction} type="button" disabled={actionsDisabled || generating || navigating} onClick={() => void generate("realtime")}>
              {generating ? "Preparando…" : "Gerar e ouvir agora"}
            </button>
            <button className={styles.secondaryAction} type="button" disabled={actionsDisabled || generating || navigating} onClick={() => void generate("silent")}>Gerar somente arquivo</button>
          </div>
        </section>
        <div hidden={editorOpen}>
          {library.error ? <p className={styles.acervoError} role="alert">{library.error} <button onClick={library.retry}>Tentar novamente</button></p> : null}
          {library.loading ? <p className={styles.libraryEmpty} role="status">Atualizando o acervo…</p> : null}
          <SoundCaseLibrary
            projects={soundcase.projects} project={soundcase.project} versions={library.versions}
            selectedVersionId={selectedVersionId} expandedVersionId={expandedVersionId} player={result}
            playback={playback} selectedVoice={selectedVoice} busy={navigating || generating || soundcase.loading}
            onCreate={() => void navigate(async () => {
              stopRealtimeContext();
              await soundcase.createProject({ title: "Nova narração" });
              setEditorOpen(true);
            })}
            onSelectProject={(id) => void navigate(async () => {
              if (id !== soundcase.project?.id) {
                stopRealtimeContext();
                await soundcase.setActiveProjectId(id);
              }
              setEditorOpen(true);
            })}
            onSelectVersion={(id, projectId) => {
              if (id === selectedVersionId) {
                setExpandedVersionId((current) => current === id ? null : id);
                return;
              }
              void navigate(async () => {
                stopRealtimeContext();
                await soundcase.selectVersion(id, projectId);
                setPlayingFinalVersionId(null);
                setExpandedVersionId(id);
              });
            }}
            onResumeVersion={(id, projectId) => void navigate(async () => {
              stopRealtimeContext();
              await soundcase.resumeVersion(id, projectId);
              setExpandedVersionId(id);
            })}
            onDeleteVersion={(id, projectId) => void navigate(async () => {
              stopRealtimeContext();
              await soundcase.deleteVersion(id, projectId);
              await soundcase.refreshProjects();
            })}
            onDeleteProject={(id) => void navigate(async () => {
              stopRealtimeContext();
              await soundcase.deleteProject(id);
            })}
          />
        </div>
      </div>
      {soundcase.conflict ? (
        <div className={styles.conflictBar} role="alert">
          <span>Este texto mudou em outra aba. Seu conteúdo local foi preservado.</span>
          <button onClick={() => void soundcase.resolveConflict("local")}>Manter o meu</button>
          <button onClick={() => void soundcase.resolveConflict("server")}>Usar o salvo</button>
        </div>
      ) : null}
    </div>
  );
}
