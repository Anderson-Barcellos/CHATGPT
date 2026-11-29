import type { NextRequest } from "next/server";
import { discardGeminiLiveReading, geminiLiveByteAt, geminiLiveReadingFile, geminiLiveReadingStream } from "@/lib/server/geminiLiveReading";
import { requireAppAuth } from "@/lib/server/routeAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
type Context = { params: Promise<{ id: string }> };

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers });
}

/**
 * O MP3 da leitura. Em andamento, sai em fluxo, à medida que a fala é gerada.
 * Pronta, é um arquivo comum, com tamanho e intervalo de bytes. `?from=<segundos>`
 * começa a entrega naquele instante: é como o player avança dentro do que já foi
 * gerado sem depender do quanto o navegador baixou (no celular, poucos segundos).
 * `?download=1` devolve o arquivo inteiro com nome para salvar.
 */
export async function GET(request: NextRequest, context: Context) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  if (!ID.test(id)) return error("Leitura não encontrada.", 404);
  const download = request.nextUrl.searchParams.get("download") === "1";
  const audio = { ...headers, "Content-Type": "audio/mpeg" };

  const fromByte = download ? 0 : geminiLiveByteAt(Number(request.nextUrl.searchParams.get("from") ?? 0));
  const whole = geminiLiveReadingFile(id);
  const file = whole && fromByte ? whole.subarray(Math.min(fromByte, whole.length)) : whole;
  if (!file) {
    const stream = geminiLiveReadingStream(id, fromByte);
    if (!stream) return error("Leitura não encontrada.", 404);
    if (download) {
      await stream.cancel();
      return error("A leitura ainda está sendo gerada.", 409);
    }
    return new Response(stream, { headers: { ...audio, "Accept-Ranges": "none" } });
  }

  const named = download ? { "Content-Disposition": 'attachment; filename="leitura-gemini-live.mp3"' } : undefined;
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) {
    return new Response(new Uint8Array(file), { headers: { ...audio, ...named, "Accept-Ranges": "bytes", "Content-Length": String(file.length) } });
  }
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : file.length - 1, file.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${file.length}` } });
  return new Response(new Uint8Array(file.subarray(start, end + 1)), {
    status: 206,
    headers: { ...audio, ...named, "Accept-Ranges": "bytes", "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${file.length}` },
  });
}

/** Descarta a leitura: fecha a sessão no Google e solta o áudio guardado. */
export async function DELETE(request: NextRequest, context: Context) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  if (ID.test(id)) discardGeminiLiveReading(id);
  return new Response(null, { status: 204, headers });
}
