import { coordinates, loadForecast } from "@/lib/server/weather";

export async function GET(request: Request) {
  const point = coordinates(new URL(request.url).searchParams);
  if (!point) return Response.json({ error: "Localização inválida." }, { status: 400 });
  try {
    return Response.json(await loadForecast(point, request.signal), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Previsão indisponível. Tente novamente." }, { status: 502 });
  }
}
