import type { WeatherPoint } from "./weather";

type Locality = { label: string; city: string; uf?: string };
export class LocalityBusy extends Error {}
function createState() {
  return { cache: new Map<string, { value: Locality | null; expires: number }>(),
    pending: new Map<string, Promise<Locality | null>>(), nextRequestAt: 0 };
}
// Localidade e acervo têm bundles distintos no processo Next.
const runtime = globalThis as typeof globalThis & { weatherLocalities?: ReturnType<typeof createState> };
const state = process.env.NODE_ENV === "test" ? createState() : runtime.weatherLocalities ??= createState();

async function lookup(point: WeatherPoint): Promise<Locality | null> {
  const url = new URL(process.env.WEATHER_NOMINATIM_REVERSE_URL || "https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({ lat: point.latitude, lon: point.longitude, format: "jsonv2",
    zoom: "10", addressdetails: "1", "accept-language": "pt-BR,pt,en" }).toString();
  const result = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000),
    headers: { "User-Agent": "GauchoChat-Weather/1.0 (+https://sonaris.us/chat)" } });
  if (result.status === 404) return null;
  if (!result.ok) throw new Error("Geocodificador indisponível");
  const { address } = await result.json() as { address?: Record<string,string> };
  const city = address?.city || address?.town || address?.municipality || address?.village || address?.hamlet;
  if (!city) return null;
  const uf = /^BR-([A-Z]{2})$/.exec(address?.["ISO3166-2-lvl4"] ?? "")?.[1];
  const region = uf || address?.state;
  return { label: region && region !== city ? city + ", " + region : city, city, uf };
}

export async function resolveLocality(point: WeatherPoint) {
  const key = point.latitude + "," + point.longitude;
  const now = Date.now();
  const cached = state.cache.get(key);
  if (cached && cached.expires > now) return cached.value;
  const existing = state.pending.get(key);
  if (existing) return existing;
  if (now < state.nextRequestAt) throw new LocalityBusy();
  state.nextRequestAt = now + 1000;
  const request = lookup(point).then(value => {
    if (state.cache.size >= 512) state.cache.delete(state.cache.keys().next().value!);
    state.cache.set(key, { value, expires: Date.now() + 86_400_000 });
    return value;
  }).finally(() => state.pending.delete(key));
  state.pending.set(key, request);
  return request;
}
