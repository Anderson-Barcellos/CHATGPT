import type { NextRequest } from "next/server";
import { GeminiLiveError, startGeminiLiveReading } from "@/lib/server/geminiLiveReading";
import { readJsonWithLimit } from "@/lib/server/readJsonWithLimit";
import { requireAppAuth } from "@/lib/server/routeAuth";
import { GEMINI_TTS_TEXT_LIMIT, normalizeGeminiTtsSettings } from "@/lib/tts/geminiTts";
import { sanitizeSpeechText } from "@/lib/tts/speechText";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers });
}

/**
 * Abre uma leitura contínua com TTS nos balões ou Live nas demais superfícies. A resposta traz só o identificador:
 * o áudio sai por `GET /api/tts/gemini/live/[id]` enquanto a fala é gerada.
 */
export async function POST(request: NextRequest) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;
  const body = await readJsonWithLimit<{ text?: unknown; surface?: unknown }>(request, { limitBytes: 128 * 1024 });
  if (!body.ok) return error("Texto inválido para leitura.", body.status);
  const text = typeof body.value?.text === "string" ? sanitizeSpeechText(body.value.text, { preserveParagraphs: true }) : "";
  if (!text) return error("Informe um texto para gerar o áudio.", 400);
  if (text.length > GEMINI_TTS_TEXT_LIMIT) return error("O Gemini aceita até 20.000 caracteres por leitura.", 400);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return error("Leitura Gemini indisponível.", 503);

  try {
    const reading = startGeminiLiveReading(text, apiKey, normalizeGeminiTtsSettings(body.value), {
      fromChatMessage: body.value.surface === "chat-message",
    });
    return Response.json(reading, { headers });
  } catch (cause) {
    if (cause instanceof GeminiLiveError) return error(cause.message, cause.status);
    return error("Falha ao abrir a leitura com o Gemini.", 502);
  }
}
