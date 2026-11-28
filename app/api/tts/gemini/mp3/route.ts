import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { NextRequest } from "next/server";
import { requireAppAuth } from "@/lib/server/routeAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = promisify(execFile);
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
/** Uma leitura de 20.000 caracteres dá cerca de 25 minutos, uns 72 MB de WAV a 24 kHz mono. */
const MAX_BYTES = 100 * 1024 * 1024;

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers });
}

/**
 * Converte o WAV completo da leitura Gemini em MP3 para salvar. O navegador já tem
 * o áudio gerado; a rota só troca o formato, sem chamar o Google de novo.
 */
export async function POST(request: NextRequest) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BYTES) return error("Áudio grande demais para converter.", 413);
  let wav: Buffer;
  try { wav = Buffer.from(await request.arrayBuffer()); } catch { return error("Envie o áudio WAV da leitura.", 400); }
  if (wav.length > MAX_BYTES) return error("Áudio grande demais para converter.", 413);
  if (wav.length <= 44 || wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") {
    return error("Envie o áudio WAV da leitura.", 400);
  }

  const directory = await fs.mkdtemp(path.join(tmpdir(), "gaucho-gemini-mp3-"));
  try {
    const inputPath = path.join(directory, "leitura.wav");
    const outputPath = path.join(directory, "leitura.mp3");
    await fs.writeFile(inputPath, wav);
    await run("/usr/bin/ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "wav", "-i", inputPath, "-map", "0:a:0", "-ac", "1",
      "-codec:a", "libmp3lame", "-q:a", "4", "-y", outputPath], { timeout: 120_000, maxBuffer: 1024 * 1024 });
    const mp3 = await fs.readFile(outputPath);
    if (!mp3.byteLength) throw new Error("empty_output");
    return new Response(new Uint8Array(mp3), { headers: { ...headers, "Content-Type": "audio/mpeg" } });
  } catch (cause) {
    console.error("Gemini TTS: a conversão para MP3 falhou", { name: cause instanceof Error ? cause.name : "unknown" });
    return error("Não foi possível converter o áudio para MP3.", 502);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}
