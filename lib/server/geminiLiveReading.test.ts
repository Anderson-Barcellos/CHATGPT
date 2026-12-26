import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GeminiLiveError,
  connectGeminiLive,
  discardGeminiLiveReading,
  geminiLiveByteAt,
  geminiLiveInstruction,
  geminiLiveReadingFile,
  geminiLiveReadingStatus,
  geminiLiveReadingStream,
  splitGeminiLiveText,
  spokenExtent,
  resetGeminiLiveReadings,
  startGeminiLiveReading,
  type LiveConnector,
  type LiveEvents,
} from "@/lib/server/geminiLiveReading";
import { geminiTtsStyle, normalizeGeminiTtsSettings } from "@/lib/tts/geminiTts";

const sdkConnect = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class { live = { connect: sdkConnect }; },
  Modality: { AUDIO: "AUDIO" },
}));

const settings = normalizeGeminiTtsSettings({});
const second = Buffer.alloc(48_000, 1);

function audioResponse(sample: number) {
  const wav = Buffer.from("524946462600000057415645666d74201000000001000100c05d000080bb00000200100064617461020000000000", "hex");
  wav.fill(sample, 44);
  return Response.json({ status: "completed", steps: [
    { type: "model_output", content: [{ type: "audio", data: wav.toString("base64") }] },
  ] });
}

type FakeConnection = { events: LiveEvents; sent: string[]; closed: boolean; instruction: string };

function fakeLive() {
  const connections: FakeConnection[] = [];
  const connect: LiveConnector = async ({ instruction, events }) => {
    const connection: FakeConnection = { events, sent: [], closed: false, instruction };
    connections.push(connection);
    return { send: (text) => connection.sent.push(text), close: () => { connection.closed = true; } };
  };
  return { connections, connect };
}

/** Codificador de mentira: devolve os mesmos bytes, para o teste contar o que passou. */
function fakeEncoder() {
  const state = { killed: false, ended: false };
  const encoder = (handlers: { onData(chunk: Buffer): void; onClose(ok: boolean): void }) => ({
    write: (pcm: Buffer) => handlers.onData(pcm),
    end: () => { state.ended = true; handlers.onClose(true); },
    kill: () => { state.killed = true; },
  });
  return { state, encoder };
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

async function readAll(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const chunks: Buffer[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    chunks.push(Buffer.from(value));
  }
}

beforeEach(() => resetGeminiLiveReadings());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetGeminiLiveReadings();
});

describe("leitura contínua com o Gemini Live", () => {
  it("lê um turno por vez na mesma sessão e fecha a leitura no fim", async () => {
    const live = fakeLive();
    const { encoder, state } = fakeEncoder();
    const first = `${"Primeira frase do texto. ".repeat(50).trim()}`;
    const second_ = `${"Segunda parte da leitura. ".repeat(50).trim()}`;
    const reading = startGeminiLiveReading(`${first}\n\n${second_}`, "chave", settings, { connect: live.connect, encoder });
    await flush();

    expect(reading.parts).toBe(2);
    expect(live.connections).toHaveLength(1);
    expect(live.connections[0].sent).toEqual([first]);
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "reading", seconds: 0, part: 1, parts: 2 });

    live.connections[0].events.onAudio(second);
    live.connections[0].events.onTranscript(first);
    live.connections[0].events.onTurnComplete();
    await flush();
    expect(live.connections[0].sent).toEqual([first, second_]);
    // Entre dois trechos entra um respiro de 0,28 s.
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "reading", seconds: 1.3, part: 2 });

    live.connections[0].events.onAudio(second);
    live.connections[0].events.onAudio(second);
    live.connections[0].events.onTranscript(second_);
    live.connections[0].events.onTurnComplete();
    await flush();

    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", seconds: 3.3, estimatedSeconds: 3.3, error: null, drift: false });
    expect(live.connections[0].closed).toBe(true);
    expect(state.ended).toBe(true);
    expect(geminiLiveReadingFile(reading.id)).toHaveLength(3 * 48_000 + 13_440);
  });

  it("manda o trecho seguinte assim que o áudio termina de chegar e ignora o fim de turno atrasado", async () => {
    const live = fakeLive();
    const text = ["Parte um. ".repeat(140).trim(), "Parte dois. ".repeat(110).trim()].join("\n\n");
    const reading = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    const { events, sent } = live.connections[0];

    events.onAudio(second);
    events.onGenerationComplete();
    await flush();
    expect(sent).toHaveLength(2);

    // O Google encerra o turno anterior depois; não é o fim do trecho que acabou de ser pedido.
    events.onTurnComplete();
    await flush();
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "reading", part: 2, error: null });

    events.onAudio(second);
    events.onGenerationComplete();
    await flush();
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", seconds: 2.3 });
  });

  it("entrega pelo fluxo o que já foi gerado e segue até a leitura terminar", async () => {
    const live = fakeLive();
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    live.connections[0].events.onAudio(Buffer.from("abc"));

    const pending = readAll(geminiLiveReadingStream(reading.id)!);
    await flush();
    live.connections[0].events.onAudio(Buffer.from("def"));
    live.connections[0].events.onTranscript("Um texto curto.");
    live.connections[0].events.onTurnComplete();

    expect((await pending).toString()).toBe("abcdef");
    // Depois de pronta, um novo pedido recebe a leitura inteira de uma vez.
    expect((await readAll(geminiLiveReadingStream(reading.id)!)).toString()).toBe("abcdef");
    expect(geminiLiveReadingFile("inexistente")).toBeNull();
    expect(geminiLiveReadingStream("inexistente")).toBeNull();
  });

  it("entrega o fluxo a partir de um byte, para o navegador avançar sem baixar o começo", async () => {
    const live = fakeLive();
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    live.connections[0].events.onAudio(Buffer.from("abc"));
    live.connections[0].events.onAudio(Buffer.from("def"));

    const pending = readAll(geminiLiveReadingStream(reading.id, 4)!);
    await flush();
    live.connections[0].events.onAudio(Buffer.from("ghi"));
    live.connections[0].events.onGenerationComplete();

    expect((await pending).toString()).toBe("efghi");
    expect((await readAll(geminiLiveReadingStream(reading.id, 9)!)).toString()).toBe("");
    // 128 kbps a 24 kHz: quadros de 384 bytes, 16.000 bytes por segundo.
    expect(geminiLiveByteAt(0)).toBe(0);
    expect(geminiLiveByteAt(-3)).toBe(0);
    expect(geminiLiveByteAt(1)).toBe(15_744);
    expect(geminiLiveByteAt(30)).toBe(480_000);
  });

  it("abre uma sessão nova quando a atual está perto do limite de tempo do Google", async () => {
    const live = fakeLive();
    let now = 1_000;
    const text = ["Parte um. ".repeat(140).trim(), "Parte dois. ".repeat(110).trim()].join("\n\n");
    const reading = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder, now: () => now });
    await flush();
    expect(reading.parts).toBe(2);

    now += 7 * 60_000;
    live.connections[0].events.onAudio(second);
    live.connections[0].events.onTurnComplete();
    await flush();

    expect(live.connections).toHaveLength(2);
    expect(live.connections[0].closed).toBe(true);
    expect(live.connections[1].sent).toHaveLength(1);
    expect(live.connections[1].instruction).toBe(live.connections[0].instruction);
  });

  it("encerra com erro quando a sessão cai no meio de um turno e guarda o que já saiu", async () => {
    const live = fakeLive();
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    live.connections[0].events.onAudio(second);
    const pending = readAll(geminiLiveReadingStream(reading.id)!);
    live.connections[0].events.onClose();
    await flush();

    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "error", error: "A sessão do Gemini Live caiu no meio da leitura.", seconds: 1 });
    expect(await pending).toHaveLength(48_000);
    expect(geminiLiveReadingFile(reading.id)).toBeNull();
  });

  it("encerra com erro quando a conexão com o Google falha", async () => {
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, {
      connect: async () => { throw new Error("recusado"); }, encoder: fakeEncoder().encoder,
    });
    await flush();
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "error", error: "Não consegui abrir a sessão do Gemini Live." });
  });

  it("desiste de um turno que fica mudo", async () => {
    vi.useFakeTimers();
    const live = fakeLive();
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await vi.advanceTimersByTimeAsync(1);
    live.connections[0].events.onAudio(second);
    // A espera é de 30 s mais o tempo da fala já recebida neste trecho (1 s).
    await vi.advanceTimersByTimeAsync(30_000);
    expect(geminiLiveReadingStatus(reading.id)?.state).toBe("reading");
    await vi.advanceTimersByTimeAsync(2_000);

    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "error", error: "O Gemini Live parou de responder." });
    expect(live.connections[0].closed).toBe(true);
  });

  it("avisa quando a fala transcrita não é o texto pedido", async () => {
    const live = fakeLive();
    const reading = startGeminiLiveReading("O desfecho primário ocorreu em 1,27% ao ano no grupo tratado.", "chave", settings, {
      connect: live.connect, encoder: fakeEncoder().encoder,
    });
    await flush();
    live.connections[0].events.onAudio(second);
    live.connections[0].events.onTranscript("Claro! Esse estudo parece muito interessante, quer que eu resuma os achados principais?");
    live.connections[0].events.onGenerationComplete();
    await flush();

    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", drift: true });
  });

  it("retoma de onde o Live parou quando ele encerra o turno antes do fim do trecho", async () => {
    const live = fakeLive();
    const sentences = [
      "Primeira frase do parágrafo sobre anticoagulação oral.",
      "Segunda frase sobre controle de ritmo precoce.",
      "Terceira frase sobre fatores de risco modificáveis.",
      "Quarta frase sobre ablação por cateter em pacientes selecionados.",
    ];
    const reading = startGeminiLiveReading(sentences.join(" "), "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    const { events, sent } = live.connections[0];

    events.onAudio(second);
    events.onTranscript(sentences[0]);
    events.onGenerationComplete();
    await flush();
    // O resto do trecho vai como um novo turno, sem repetir o que já foi falado.
    expect(sent).toEqual([sentences.join(" "), sentences.slice(1).join(" ")]);
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "reading", part: 1, parts: 1 });

    events.onAudio(second);
    events.onTranscript(` ${sentences.slice(1).join(" ")}`);
    events.onGenerationComplete();
    await flush();
    expect(sent).toHaveLength(2);
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", seconds: 2, drift: false });
  });

  it("desiste depois de três retomadas e avisa que a leitura pode estar incompleta", async () => {
    const live = fakeLive();
    const sentences = Array.from({ length: 8 }, (_, index) => `Frase número ${index + 1} sobre o assunto ${["alfa", "beta", "gama", "delta", "épsilon", "zeta", "eta", "teta"][index]} do capítulo.`);
    const reading = startGeminiLiveReading(sentences.join(" "), "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    const { events, sent } = live.connections[0];

    for (let turn = 0; turn < 4; turn += 1) {
      events.onAudio(second);
      events.onTranscript(` ${sentences[turn]}`);
      events.onGenerationComplete();
      await flush();
    }

    expect(sent).toHaveLength(4);
    expect(sent[3]).toBe(sentences.slice(3).join(" "));
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", drift: true });
  });

  it("não insiste quando a fala não tem nada do texto", async () => {
    const live = fakeLive();
    const text = "O desfecho primário ocorreu menos no grupo tratado do que no grupo controle ao longo do seguimento.";
    const reading = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    live.connections[0].events.onAudio(second);
    live.connections[0].events.onTranscript("Claro! Posso resumir esse estudo para você, é só pedir quando quiser.");
    live.connections[0].events.onGenerationComplete();
    await flush();

    expect(live.connections[0].sent).toHaveLength(1);
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", drift: true });
  });

  it("não acusa um trecho de duração normal quando a transcrição vem com lixo no lugar da fala", async () => {
    const live = fakeLive();
    const text = "Frase de um parágrafo comprido sobre anticoagulação. ".repeat(6).trim();
    const reading = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    for (let index = 0; index < 25; index += 1) live.connections[0].events.onAudio(second);
    live.connections[0].events.onTranscript("I will ensure the rhythm is natural and meets all specified constraints.");
    live.connections[0].events.onGenerationComplete();
    await flush();

    expect(live.connections[0].sent).toHaveLength(1);
    expect(geminiLiveReadingStatus(reading.id)).toMatchObject({ state: "done", seconds: 25, drift: false });
  });

  it("sem transcrição, acusa pela duração só o trecho curto demais", async () => {
    const live = fakeLive();
    const text = "Frase de um parágrafo comprido sobre anticoagulação. ".repeat(20).trim();
    const short = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    live.connections[0].events.onAudio(second);
    live.connections[0].events.onGenerationComplete();
    await flush();
    expect(geminiLiveReadingStatus(short.id)).toMatchObject({ state: "done", drift: true });

    const whole = startGeminiLiveReading(text, "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();
    for (let index = 0; index < 60; index += 1) live.connections[1].events.onAudio(second);
    live.connections[1].events.onGenerationComplete();
    await flush();
    expect(geminiLiveReadingStatus(whole.id)).toMatchObject({ state: "done", seconds: 60, drift: false });
  });

  it("recusa uma terceira leitura simultânea e descarta por completo", async () => {
    const live = fakeLive();
    const first = fakeEncoder();
    const one = startGeminiLiveReading("Texto um.", "chave", settings, { connect: live.connect, encoder: first.encoder });
    startGeminiLiveReading("Texto dois.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder });
    await flush();

    const refused = (() => {
      try { startGeminiLiveReading("Texto três.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder }); } catch (error) { return error; }
    })();
    expect(refused).toBeInstanceOf(GeminiLiveError);
    expect((refused as GeminiLiveError).status).toBe(429);

    expect(discardGeminiLiveReading(one.id)).toBe(true);
    expect(live.connections[0].closed).toBe(true);
    expect(first.state.killed).toBe(true);
    expect(geminiLiveReadingStatus(one.id)).toBeNull();
    expect(discardGeminiLiveReading(one.id)).toBe(false);
    expect(() => startGeminiLiveReading("Texto três.", "chave", settings, { connect: live.connect, encoder: fakeEncoder().encoder })).not.toThrow();
  });

  it("gera MP3 de verdade com o ffmpeg do servidor", async () => {
    const live = fakeLive();
    const reading = startGeminiLiveReading("Um texto curto.", "chave", settings, { connect: live.connect });
    await flush();
    const tone = Buffer.alloc(48_000 * 2);
    for (let offset = 0; offset < tone.length; offset += 2) tone.writeInt16LE(Math.round(Math.sin(offset / 20) * 4000), offset);
    live.connections[0].events.onAudio(tone);
    live.connections[0].events.onTranscript("Um texto curto.");
    live.connections[0].events.onTurnComplete();
    await vi.waitFor(() => expect(geminiLiveReadingStatus(reading.id)?.state).toBe("done"), { timeout: 10_000 });

    const mp3 = geminiLiveReadingFile(reading.id)!;
    // 128 kbps constantes: 2 s dão perto de 32 KB, começando por um quadro MPEG.
    expect(mp3.length).toBeGreaterThan(24_000);
    expect(mp3.length).toBeLessThan(40_000);
    expect(mp3[0]).toBe(0xff);
    expect(mp3[1] & 0xe0).toBe(0xe0);
  });
});

describe("direção e conferência da leitura ao vivo", () => {
  it.each([["fronteira", "causo"], ["fronteira", "tecnica"], ["charon", "tecnica"]])(
    "usa a voz real do TTS 3.8 e a direção do SoundCase no balão: %s %s", async (voice, persona) => {
      const profile = normalizeGeminiTtsSettings({ voice, persona, pace: "calmo", expressiveness: "alta" });
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(audioResponse(7));
      vi.stubGlobal("fetch", fetcher);
      const live = fakeLive();
      const { id } = startGeminiLiveReading("Texto literal.", "chave", profile, {
        fromChatMessage: true, connect: live.connect, encoder: fakeEncoder().encoder,
      });
      await flush();
      expect(live.connections).toHaveLength(0);
      expect(fetcher).toHaveBeenCalledOnce();
      expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({
        model: "gemini-3.8-flash-tts", store: false,
        generation_config: { speech_config: [{ voice: voice === "charon" ? "Charon" : "voice_a6u4o3bndd47" }] },
        input: [{ content: [{ text: "Texto literal.", annotations: [{ style: geminiTtsStyle(profile) }] }] }],
      });
      expect(geminiLiveReadingFile(id)).toEqual(Buffer.from([7, 7]));
    },
  );

  it("entrega a primeira parte antes da última e cancela a geração ao fechar", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(audioResponse(1)).mockImplementation(
      (_, init) => new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("abort")))),
    );
    vi.stubGlobal("fetch", fetcher);
    const { id } = startGeminiLiveReading("Mate quente. ".repeat(150), "chave", settings, {
      fromChatMessage: true, connect: fakeLive().connect, encoder: fakeEncoder().encoder,
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(geminiLiveReadingStatus(id)?.state).toBe("reading");
    const reader = geminiLiveReadingStream(id)!.getReader();
    expect((await reader.read()).value).toEqual(Uint8Array.of(1, 1));
    discardGeminiLiveReading(id);
    expect(fetcher.mock.calls.slice(1).every(([, init]) => init?.signal?.aborted)).toBe(true);
    expect((await reader.read()).done).toBe(true);
  });

  it("ordena as partes e não oferece download se o TTS falha no meio", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(audioResponse(1)).mockResolvedValueOnce(audioResponse(2))
      .mockResolvedValueOnce(Response.json({ status: "failed" }));
    vi.stubGlobal("fetch", fetcher);
    const { id } = startGeminiLiveReading("Mate quente. ".repeat(150), "chave", settings, {
      fromChatMessage: true, connect: fakeLive().connect, encoder: fakeEncoder().encoder,
    });
    await flush();
    expect(geminiLiveReadingStatus(id)?.state).toBe("error");
    expect(await readAll(geminiLiveReadingStream(id)!)).toEqual(Buffer.from([1, 1, 2, 2]));
    expect(geminiLiveReadingFile(id)).toBeNull();
  });

  it.each(["fronteira", "charon"] as const)("preserva a direção do Live fora dos balões: %s", async (voice) => {
    const live = fakeLive();
    startGeminiLiveReading("Texto literal.", "chave", { ...settings, voice }, {
      connect: live.connect, encoder: fakeEncoder().encoder,
    });
    await flush();
    expect(live.connections[0].instruction).toBe(geminiLiveInstruction(settings));
    expect(live.connections[0].instruction).toContain(geminiTtsStyle({ ...settings, voice: "charon" }));
  });

  it("mantém o Charon e o 3.8 Live fora dos balões", async () => {
    const sendClientContent = vi.fn();
    sdkConnect.mockReset().mockResolvedValue({ sendClientContent, close: vi.fn() });
    const instruction = geminiLiveInstruction(settings);
    const events = {
      onAudio: vi.fn(), onTranscript: vi.fn(), onGenerationComplete: vi.fn(), onTurnComplete: vi.fn(), onClose: vi.fn(),
    };
    const connection = await connectGeminiLive({ apiKey: "chave", instruction, events });
    expect(sdkConnect).toHaveBeenCalledWith(expect.objectContaining({
      model: "gemini-3.8-live",
      config: expect.objectContaining({
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Charon" } },
        },
        systemInstruction: instruction,
      }),
    }));
    connection.send("Texto literal.");
    expect(sendClientContent).toHaveBeenCalledWith({ turns: [{ role: "user", parts: [{ text: "Texto literal." }] }], turnComplete: true });
  });

  it("manda o Live ler ao pé da letra com a direção do jeito de ler escolhido", () => {
    const instruction = geminiLiveInstruction(normalizeGeminiTtsSettings({ persona: "causo", pace: "calmo" }));
    expect(instruction).toContain("leia em voz alta exatamente o texto recebido");
    expect(instruction).toContain("contador de histórias em roda de chimarrão");
    expect(instruction).toContain("Ritmo calmo e pausado");
    expect(geminiLiveInstruction(normalizeGeminiTtsSettings({ persona: "tecnica" }))).toContain("sotaque gaúcho da fronteira");
  });

  it("manda um parágrafo por trecho, junta linhas curtas seguidas e fatia parágrafo longo em frases", () => {
    const paragraph = "Frase de um parágrafo comum, com tamanho suficiente para ser um trecho. ".repeat(3).trim();
    const long = "Frase longa de um parágrafo enorme para leitura. ".repeat(40).trim();
    expect(splitGeminiLiveText(`Título\n\nSubtítulo curto\n\n${paragraph}\n\n${paragraph}\n\n- item um\n- item dois`)).toEqual([
      "Título\nSubtítulo curto", paragraph, paragraph, "- item um\n- item dois",
    ]);
    const pieces = splitGeminiLiveText(long);
    expect(pieces.length).toBe(2);
    expect(pieces.every((piece) => piece.length <= 1500 && piece.endsWith("."))).toBe(true);
    expect(pieces.join(" ")).toBe(long);
  });

  it("acha até onde a fala cobriu o trecho, mesmo com palavra repetida mais adiante", () => {
    const text = "A ferramenta de estratificação segue em uso. O risco de sangramento exige avaliação. A estratificação deve ser repetida a cada consulta.";
    expect(spokenExtent(text, "A ferramenta de estratificação segue em uso.")).toEqual({ coverage: 4 / 14, precision: 1, spokenChars: text.indexOf(". O risco") });
    expect(spokenExtent(text, text)).toEqual({ coverage: 1, precision: 1, spokenChars: text.indexOf(".", text.length - 2) });
    expect(spokenExtent(text, "")).toBeNull();
    expect(spokenExtent("1,27% e 2,0", "um vírgula vinte e sete por cento e dois vírgula zero")).toBeNull();
    expect(spokenExtent(text, "Posso resumir para você.")).toEqual({ coverage: 0, precision: 0, spokenChars: 0 });
  });

  it("aceita números por extenso e uma palavra trocada sem perder a confiança na transcrição", () => {
    const text = "No ensaio, 1.284 participantes receberam apixabana 5 mg ou varfarina, com razão de risco 0,79 (IC 95% 0,66 a 0,95). O desfecho ocorreu menos no grupo apixabana do que no grupo varfarina.";
    const spoken = "No ensaio, mil duzentos e oitenta e quatro participantes receberam apixabana cinco miligramas ou warfarina, com razão de risco zero vírgula setenta e nove (IC noventa e cinco por cento zero vírgula sessenta e seis a zero vírgula noventa e cinco). O desfecho ocorreu menos no grupo apixabana do que no grupo varfarina.";
    const extent = spokenExtent(text, spoken)!;
    expect(extent.coverage).toBeGreaterThan(0.9);
    expect(extent.precision).toBeGreaterThan(0.85);
  });
});
