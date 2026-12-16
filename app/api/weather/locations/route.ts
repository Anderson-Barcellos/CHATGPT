import { findWeatherPlaces } from "@/lib/server/weather";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim();
  if (!q || q.length < 2 || q.length > 100) return Response.json({ error: "Informe o nome da cidade." }, { status: 400 });
  try {
    return Response.json({ places: await findWeatherPlaces(q, request.signal) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Busca de cidades indisponível. Tente novamente." }, { status: 502 });
  }
}
