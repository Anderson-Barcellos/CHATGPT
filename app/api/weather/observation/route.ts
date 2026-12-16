import { coordinates } from "@/lib/server/weather";
import { loadObservation } from "@/lib/server/weatherStations";

export async function GET(request: Request) {
  const point = coordinates(new URL(request.url).searchParams);
  if (!point) return Response.json({ error: "Localização inválida." }, { status: 400 });
  try {
    return Response.json({ observation: await loadObservation(point) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Não foi possível atualizar a estação." }, { status: 502 });
  }
}
