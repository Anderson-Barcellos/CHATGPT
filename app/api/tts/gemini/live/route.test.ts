import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), start: vi.fn(), status: vi.fn(), stream: vi.fn(), file: vi.fn(), discard: vi.fn(),
}));
vi.mock("@/lib/server/routeAuth", () => ({ requireAppAuth: mocks.auth }));
vi.mock("@/lib/server/geminiLiveReading", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/geminiLiveReading")>(),
  startGeminiLiveReading: mocks.start,
  geminiLiveReadingStatus: mocks.status,
  geminiLiveReadingStream: mocks.stream,
  geminiLiveReadingFile: mocks.file,
  discardGeminiLiveReading: mocks.discard,
}));

import { GeminiLiveError } from "@/lib/server/geminiLiveReading";
import { POST } from "./route";
import { DELETE, GET } from "./[id]/route";
import { GET as STATUS } from "./[id]/status/route";

const id = "0b0e6d1c-6f0a-4f0e-9d51-3c2f4a6b7c8d";
const context = (value = id) => ({ params: Promise.resolve({ id: value }) });
const get = (headers: Record<string, string> = {}, query = "") =>
  new NextRequest(`http://local/api/tts/gemini/live/${id}${query}`, { headers });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GEMINI_API_KEY", "sintetica");
  mocks.auth.mockResolvedValue(null);
});

afterEach(() => vi.unstubAllEnvs());

describe("rotas da leitura contínua Gemini Live", () => {
  it("exige autenticação em todas as rotas", async () => {
    mocks.auth.mockResolvedValue(new Response(null, { status: 401 }));
    const post = new NextRequest("http://local/api/tts/gemini/live", { method: "POST", body: JSON.stringify({ text: "Texto." }) });
    expect((await POST(post)).status).toBe(401);
    expect((await GET(get(), context())).status).toBe(401);
    expect((await STATUS(get(), context())).status).toBe(401);
    expect((await DELETE(get(), context())).status).toBe(401);
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.discard).not.toHaveBeenCalled();
  });

  it("abre a leitura com o texto saneado e as preferências", async () => {
    mocks.start.mockReturnValue({ id, parts: 2, estimatedSeconds: 40 });
    const response = await POST(new NextRequest("http://local/api/tts/gemini/live", {
      method: "POST", body: JSON.stringify({ text: "# Título\n\nSegundo parágrafo.", persona: "causo", pace: "calmo" }),
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ id, parts: 2, estimatedSeconds: 40 });
    expect(mocks.start).toHaveBeenCalledWith("Título\n\nSegundo parágrafo.", "sintetica",
      { voice: "fronteira", persona: "causo", pace: "calmo", expressiveness: "equilibrada" }, { fromChatMessage: false });
  });

  it.each([["chat-message", true], ["outra-origem", false]] as const)(
    "seleciona a variante de leitura esperada para a origem %s", async (surface, fromChatMessage) => {
      mocks.start.mockReturnValue({ id, parts: 1, estimatedSeconds: 10 });
      const response = await POST(new NextRequest("http://local/api/tts/gemini/live", {
        method: "POST", body: JSON.stringify({ text: "Texto literal.", surface }),
      }));
      expect(response.status).toBe(200);
      expect(mocks.start).toHaveBeenCalledWith("Texto literal.", "sintetica", expect.any(Object), { fromChatMessage });
    }
  );

  it("recusa texto vazio, acima do limite, ambiente sem chave e leituras demais", async () => {
    const post = (text: string) => POST(new NextRequest("http://local/api/tts/gemini/live", { method: "POST", body: JSON.stringify({ text }) }));
    expect((await post(" ")).status).toBe(400);
    expect((await post("a".repeat(20_001))).status).toBe(400);
    mocks.start.mockImplementation(() => { throw new GeminiLiveError("Já há duas leituras ao vivo em andamento.", 429); });
    const busy = await post("Texto.");
    expect(busy.status).toBe(429);
    expect((await busy.json()).error).toBe("Já há duas leituras ao vivo em andamento.");
    vi.stubEnv("GEMINI_API_KEY", undefined);
    expect((await post("Texto.")).status).toBe(503);
  });

  it("transmite o MP3 em fluxo enquanto a leitura está em andamento", async () => {
    mocks.file.mockReturnValue(null);
    mocks.stream.mockReturnValue(new Response("mp3-em-fluxo").body);
    const response = await GET(get({ Range: "bytes=0-" }), context());

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Content-Length")).toBeNull();
    expect(response.headers.get("Accept-Ranges")).toBe("none");
    expect(await response.text()).toBe("mp3-em-fluxo");
    expect(mocks.stream).toHaveBeenCalledWith(id, 0);
  });

  it("começa a entrega no instante pedido, em fluxo ou com o arquivo pronto", async () => {
    mocks.file.mockReturnValue(null);
    mocks.stream.mockReturnValue(new Response("resto").body);
    expect(await (await GET(get({}, "?from=30"), context())).text()).toBe("resto");
    // 30 s a 128 kbps: byte 480.000, sempre no começo de um quadro.
    expect(mocks.stream).toHaveBeenCalledWith(id, 480_000);

    mocks.file.mockReturnValue(Buffer.concat([Buffer.alloc(15_744, 1), Buffer.from("fim")]));
    const sliced = await GET(get({}, "?from=1"), context());
    expect(sliced.headers.get("Content-Length")).toBe("3");
    expect(await sliced.text()).toBe("fim");
    // Salvar sempre leva o arquivo inteiro.
    expect((await GET(get({}, "?download=1&from=1"), context())).headers.get("Content-Length")).toBe("15747");
  });

  it("serve o arquivo pronto com tamanho, intervalo de bytes e nome para salvar", async () => {
    mocks.file.mockReturnValue(Buffer.from("0123456789"));
    const whole = await GET(get(), context());
    expect(whole.status).toBe(200);
    expect(whole.headers.get("Content-Length")).toBe("10");
    expect(whole.headers.get("Accept-Ranges")).toBe("bytes");
    expect(whole.headers.get("Content-Disposition")).toBeNull();
    expect(await whole.text()).toBe("0123456789");

    const slice = await GET(get({ Range: "bytes=2-5" }), context());
    expect(slice.status).toBe(206);
    expect(slice.headers.get("Content-Range")).toBe("bytes 2-5/10");
    expect(await slice.text()).toBe("2345");
    const tail = await GET(get({ Range: "bytes=7-" }), context());
    expect(tail.headers.get("Content-Range")).toBe("bytes 7-9/10");
    expect(await tail.text()).toBe("789");
    expect((await GET(get({ Range: "bytes=20-" }), context())).status).toBe(416);

    const download = await GET(get({}, "?download=1"), context());
    expect(download.headers.get("Content-Disposition")).toBe('attachment; filename="leitura-gemini-live.mp3"');
    expect(mocks.stream).not.toHaveBeenCalled();
  });

  it("responde 404 para leitura desconhecida e 409 ao salvar antes do fim", async () => {
    mocks.file.mockReturnValue(null);
    mocks.stream.mockReturnValue(null);
    mocks.status.mockReturnValue(null);
    mocks.discard.mockReturnValue(false);
    expect((await GET(get(), context())).status).toBe(404);
    expect((await STATUS(get(), context())).status).toBe(404);
    expect((await GET(get(), context("../etc"))).status).toBe(404);

    mocks.stream.mockReturnValue(new Response("x").body);
    expect((await GET(get({}, "?download=1"), context())).status).toBe(409);
  });

  it("informa o andamento e descarta a leitura", async () => {
    const status = { state: "reading", error: null, seconds: 12.5, estimatedSeconds: 90, part: 1, parts: 3, drift: false };
    mocks.status.mockReturnValue(status);
    const response = await STATUS(get(), context());
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual(status);

    mocks.discard.mockReturnValue(true);
    expect((await DELETE(get(), context())).status).toBe(204);
    expect(mocks.discard).toHaveBeenCalledWith(id);
  });
});
