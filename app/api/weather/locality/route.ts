import { coordinates } from "@/lib/server/weather";
import { LocalityBusy, resolveLocality } from "@/lib/server/weatherLocality";

export async function GET(request: Request) {
  const point = coordinates(new URL(request.url).searchParams);
  if (!point) return Response.json({ error: "Localização inválida." }, { status: 400 });
  try {
    const place = await resolveLocality(point);
    return Response.json({ label: place?.label ?? null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof LocalityBusy)
      return Response.json({ error: "Aguarde um instante." }, { status: 429, headers: { "Retry-After": "1" } });
    return Response.json({ error: "Nome do local indisponível." }, { status: 502 });
  }
}
