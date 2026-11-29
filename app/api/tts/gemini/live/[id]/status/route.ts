import type { NextRequest } from "next/server";
import { geminiLiveReadingStatus } from "@/lib/server/geminiLiveReading";
import { requireAppAuth } from "@/lib/server/routeAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

/** Andamento da leitura contínua: quanto já foi falado, a previsão do total e falhas. */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const status = /^[0-9a-f-]{36}$/.test(id) ? geminiLiveReadingStatus(id) : null;
  if (!status) return Response.json({ error: "Leitura não encontrada." }, { status: 404, headers });
  return Response.json(status, { headers });
}
