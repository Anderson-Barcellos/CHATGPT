import { coordinates, getWeatherSnapshot } from "@/lib/server/weather";
import { LocalityBusy } from "@/lib/server/weatherLocality";
import { resolveRegion } from "@/lib/server/weatherRegions";
import { ensureScene, listScenes } from "@/lib/server/weatherScenes";

const headers = { "Cache-Control": "private, no-store" };
function unavailable(error: unknown) {
  if (error instanceof LocalityBusy)
    return Response.json(
      { error: "Aguarde um instante." },
      { status: 429, headers: { ...headers, "Retry-After": "1" } }
    );
  return Response.json(
    { error: "Paisagem regional indisponível." },
    { status: 502, headers }
  );
}

export async function GET(request: Request) {
  const point = coordinates(new URL(request.url).searchParams);
  if (!point)
    return Response.json({ error: "Localização inválida." }, { status: 400 });
  try {
    const region = await resolveRegion(point);
    const listed = region
      ? await listScenes(region)
      : { images: {}, versions: {} };
    return Response.json(
      { region, images: listed.images, versions: listed.versions },
      { headers }
    );
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    typeof body?.lat !== "number" ||
    typeof body?.lon !== "number" ||
    typeof body?.id !== "string" ||
    !/^[a-f0-9]{64}$/.test(body.id)
  )
    return Response.json(
      { error: "Referência de previsão inválida." },
      { status: 400 }
    );
  const point = coordinates(
    new URLSearchParams({ lat: String(body.lat), lon: String(body.lon) })
  );
  if (!point)
    return Response.json({ error: "Localização inválida." }, { status: 400 });
  const forecast = getWeatherSnapshot(body.id, point);
  if (!forecast)
    return Response.json(
      { error: "Atualize a previsão para obter a paisagem." },
      { status: 409 }
    );
  const force = body?.force === true;
  try {
    const region = await resolveRegion(point);
    const created = region
      ? await ensureScene(region, forecast.current, { force })
      : null;
    return Response.json(
      { key: created?.key ?? null, version: created?.version ?? null },
      { headers }
    );
  } catch (error) {
    return unavailable(error);
  }
}
