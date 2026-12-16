import type { NextRequest } from "next/server";
import { requireAppAuth } from "@/lib/server/routeAuth";
import { readScene } from "@/lib/server/weatherScenes";

export async function GET(request: NextRequest, context: { params: Promise<{ key: string }> }) {
  const unauthorized = await requireAppAuth(request);
  if (unauthorized) return unauthorized;
  const bytes = await readScene((await context.params).key);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff",
  } });
}
