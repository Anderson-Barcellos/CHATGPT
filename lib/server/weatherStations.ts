import type { WeatherObservation } from "@/lib/weather";
import type { WeatherPoint } from "./weather";
import { stationQuery } from "./weatherStationQuery";

type Flag = { value?: boolean | null };
type Station = {
  timestamp?: string;
  name?: { general?: string };
  position?: { latitude?: number | null; longitude?: number | null };
  data?: { temperatura?: { atual?: { value?: number | null }; homologacao?: { relacao?: { valido?: Flag } } } };
  resource?: { estacao?: { estado?: { manutencao?: Flag } } };
};

function distanceKm(lat: number, lon: number, otherLat: number, otherLon: number) {
  const rad = Math.PI / 180;
  const a = Math.sin((otherLat - lat) * rad / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(otherLat * rad) * Math.sin((otherLon - lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function nearestObservation(stations: Station[], point: WeatherPoint, now: number) {
  let nearest: WeatherObservation | null = null;
  for (const station of stations) {
    const sensor = station.data?.temperatura;
    const temperature = sensor?.atual?.value;
    const name = station.name?.general?.trim();
    if (!name || typeof temperature !== "number" || !Number.isFinite(temperature) ||
        sensor?.homologacao?.relacao?.valido?.value !== true ||
        station.resource?.estacao?.estado?.manutencao?.value !== false) continue;
    const { latitude, longitude } = station.position ?? {};
    if (typeof latitude !== "number" || typeof longitude !== "number" ||
        !Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    // A API publica o início do bloco em horário de Brasília, sem offset.
    const time = Date.parse(station.timestamp + "-03:00");
    if (!Number.isFinite(time) || time > now || now - time > 20 * 60_000) continue;
    const distance = distanceKm(Number(point.latitude), Number(point.longitude), latitude, longitude);
    if (distance <= 20 && (!nearest || distance < nearest.distanceKm))
      nearest = { station: name, time: time / 1000, distanceKm: distance, temperature };
  }
  return nearest;
}

let cached: { stations: Station[]; expires: number } | undefined;
let pending: Promise<Station[]> | undefined;

async function fetchNetwork() {
  const response = await fetch("https://redehidrometeorologica.defesacivil.rs.gov.br/graphql", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(6000),
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: stationQuery }),
  });
  if (!response.ok) throw new Error("Rede de estações indisponível.");
  const body = await response.json();
  const stations = body.data?.tags_data?.qualle_meteorologia;
  if (body.errors || !Array.isArray(stations)) throw new Error("Rede de estações sem dados.");
  cached = { stations, expires: Date.now() + 5 * 60_000 };
  return stations as Station[];
}

export async function loadObservation(point: WeatherPoint) {
  const lat = Number(point.latitude), lon = Number(point.longitude);
  if (lat < -34 || lat > -26.8 || lon < -58 || lon > -49.4) return null;
  const stations = cached && cached.expires > Date.now() ? cached.stations :
    await (pending ??= fetchNetwork().finally(() => { pending = undefined; }));
  return nearestObservation(stations, point, Date.now());
}
