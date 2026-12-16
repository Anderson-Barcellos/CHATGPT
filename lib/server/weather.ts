import { createHash } from "node:crypto";
import type { ForecastDay, ForecastHour, SkyReading, WeatherForecast, WeatherPlace } from "@/lib/weather";

type Columns = { time: number[] } & Record<string, (number | null)[]>;
type ModelData = {
  timezone: string;
  current: Record<string, number | null>;
  hourly: Columns;
  daily: Columns;
};
const forecastURL = "https://api.open-meteo.com/v1/forecast";
const ensembleURL = "https://ensemble-api.open-meteo.com/v1/ensemble";

export function coordinates(params: URLSearchParams) {
  const raw = [params.get("lat"), params.get("lon")];
  if (raw.some(v => !v?.trim())) return null;
  const [lat, lon] = raw.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { latitude: lat.toFixed(2), longitude: lon.toFixed(2) };
}

async function fetchData<T>(base: string, params: Record<string, string>, signal: AbortSignal) {
  const url = new URL(base);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Provedor meteorológico indisponível");
  return await response.json() as T;
}

export async function findWeatherPlaces(q: string, signal: AbortSignal): Promise<WeatherPlace[]> {
  type Place = { name: string; admin1?: string; country_code?: string; latitude: number; longitude: number };
  const result = await fetchData<{ results?: Place[] }>("https://geocoding-api.open-meteo.com/v1/search",
    { name: q, count: "7", language: "pt", format: "json" }, signal);
  return (result.results ?? []).map(p => ({
    label: [p.name, p.admin1, p.country_code].filter(Boolean).join(", "), lat: p.latitude, lon: p.longitude,
  }));
}

function numberOrNull(n: number | null | undefined) {
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function reading(time: number, value: (key: string) => number | null | undefined): SkyReading {
  const daylight = value("is_day");
  return { time, temperature: numberOrNull(value("temperature_2m")), wind: numberOrNull(value("wind_speed_10m")),
    code: numberOrNull(value("weather_code")), isDay: daylight === 1 ? true : daylight === 0 ? false : null };
}

export function combineForecast(base: ModelData, ensemble?: Columns): WeatherForecast {
  const now = numberOrNull(base.current.time);
  if (now === null) throw new Error("Hora atual indisponível");
  new Intl.DateTimeFormat("pt-BR", { timeZone: base.timezone }).format(now * 1000);
  const start = base.hourly.time.findIndex(t => t <= now && now < t + 3600);
  if (start < 0 || base.hourly.time.length < start + 24 || base.daily.time.length < 7)
    throw new Error("Previsão incompleta");
  const times = base.hourly.time.slice(start, start + 24);
  const positions = new Map(ensemble?.time.map((t, i) => [t, i]));
  const neuralAt = times.map(t => positions.get(t) ?? -1);
  const useNeural = !!ensemble && neuralAt.every(i => i >= 0 && numberOrNull(ensemble.temperature_2m?.[i]) !== null);
  const hours: ForecastHour[] = times.map((time, offset) => {
    const at = start + offset;
    const value = (key: string) => base.hourly[key]?.[at];
    const hour = reading(time, value);
    const i = neuralAt[offset];
    if (useNeural) hour.temperature = ensemble.temperature_2m[i];
    return { ...hour, precipitationMm: numberOrNull(value("precipitation")), rain: numberOrNull(value("precipitation_probability")),
      low: useNeural ? numberOrNull(ensemble.temperature_2m_p10?.[i]) : null,
      high: useNeural ? numberOrNull(ensemble.temperature_2m_p90?.[i]) : null };
  });
  const days: ForecastDay[] = base.daily.time.slice(0, 7).map((time, i) => ({
    time, min: numberOrNull(base.daily.temperature_2m_min?.[i]), max: numberOrNull(base.daily.temperature_2m_max?.[i]),
    precipitationMm: numberOrNull(base.daily.precipitation_sum?.[i]), rain: numberOrNull(base.daily.precipitation_probability_max?.[i]), code: numberOrNull(base.daily.weather_code?.[i]),
  }));
  const data = { timezone: base.timezone, current: reading(now, k => base.current[k]), hours, days,
    temperatureSource: useNeural ? "WeatherNext 3" as const : "Open-Meteo" as const };
  return { ...data, id: createHash("sha256").update(JSON.stringify(data)).digest("hex") };
}

// Next compila cada rota em um bundle próprio. As duas usam o mesmo processo do serviço.
export type WeatherPoint = NonNullable<ReturnType<typeof coordinates>>;
type ForecastSnapshots = Map<string, { forecast: WeatherForecast; point: WeatherPoint; expires: number }>;
const runtime = globalThis as typeof globalThis & { weatherSnapshots?: ForecastSnapshots };
const snapshots: ForecastSnapshots = runtime.weatherSnapshots ??= new Map();
export function getWeatherSnapshot(id: string, point?: WeatherPoint) {
  const entry = snapshots.get(id);
  if (entry && entry.expires > Date.now()) {
    if (point && (entry.point.latitude !== point.latitude || entry.point.longitude !== point.longitude)) return null;
    return entry.forecast;
  }
  snapshots.delete(id);
  return null;
}

export async function loadForecast(point: NonNullable<ReturnType<typeof coordinates>>, signal: AbortSignal) {
  // O ensemble cobre amanhã mesmo ao consultar no fim do dia local.
  const common = { ...point, timezone: "auto", timeformat: "unixtime" };
  const [base, model] = await Promise.all([
    fetchData<ModelData>(forecastURL, { ...common, forecast_days: "7",
      current: "temperature_2m,weather_code,is_day,wind_speed_10m",
      hourly: "temperature_2m,weather_code,is_day,wind_speed_10m,precipitation_probability,precipitation",
      daily: "temperature_2m_min,temperature_2m_max,weather_code,precipitation_probability_max,precipitation_sum" }, signal),
    fetchData<{ hourly: Columns }>(ensembleURL, { ...common, forecast_days: "3", models: "google_weathernext3_ensemble_mean",
      hourly: "temperature_2m,temperature_2m_p10,temperature_2m_p90" }, signal).catch(() => null),
  ]);
  const forecast = combineForecast(base, model?.hourly);
  forecast.id = createHash("sha256").update(forecast.id + ":" + point.latitude + ":" + point.longitude).digest("hex");
  for (const [id, entry] of snapshots) if (entry.expires <= Date.now()) snapshots.delete(id);
  if (snapshots.size >= 256) snapshots.delete(snapshots.keys().next().value!);
  snapshots.set(forecast.id, { forecast, point, expires: Date.now() + 60 * 60_000 });
  return forecast;
}

