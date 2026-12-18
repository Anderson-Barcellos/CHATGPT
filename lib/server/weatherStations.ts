import type { RainAccumulated, RiverObservation, WeatherObservation } from "@/lib/weather";
import type { WeatherPoint } from "./weather";
import { stationQuery } from "./weatherStationQuery";

type Flag = { value?: boolean | null };
type NumVal = { value?: number | null };
type StrVal = { value?: string | null };
type Homolog = { homologacao?: { relacao?: { valido?: Flag } } };

type Station = {
  timestamp?: string;
  name?: { general?: string };
  position?: { latitude?: number | null; longitude?: number | null };
  data?: {
    temperatura?: Homolog & {
      atual?: NumVal;
      tendencia?: StrVal;
      historico?: { diaatual?: { minima?: NumVal; maxima?: NumVal } };
    };
    senstermica?: Homolog & { atual?: NumVal };
    umidade?: Homolog & { atual?: NumVal; tendencia?: StrVal };
    pressaoatmos?: Homolog & { atual?: NumVal; tendencia?: StrVal };
    vento?: Homolog & {
      velocidade_media?: NumVal;
      velocidade_maxima?: NumVal;
      direcao?: NumVal;
    };
    radiacaosolar?: Homolog & { atual?: NumVal };
    chuva?: Homolog & {
      acumulado?: {
        min005?: NumVal;
        h001?: NumVal;
        h003?: NumVal;
        h006?: NumVal;
        h012?: NumVal;
        h024?: NumVal;
        h048?: NumVal;
        h168?: NumVal;
      };
    };
    rio?: Homolog & {
      rio_nome?: StrVal;
      rio_nivel?: NumVal;
      rio_nivel_tendencia?: StrVal;
      rio_alarmes?: {
        inundacao?: {
          ativo?: Flag;
          status?: StrVal;
        };
      };
    };
  };
  resource?: { estacao?: { estado?: { manutencao?: Flag } } };
};

function distanceKm(lat: number, lon: number, otherLat: number, otherLon: number) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((otherLat - lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(otherLat * rad) *
      Math.sin(((otherLon - lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function finiteOrNull(val: number | null | undefined): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function cleanStr(val: string | null | undefined): string | null {
  const s = typeof val === "string" ? val.trim() : "";
  return s.length > 0 ? s : null;
}

function isHomologated(sensor: Homolog | undefined): boolean {
  return sensor?.homologacao?.relacao?.valido?.value === true;
}

function extractRainAccumulated(
  rain: NonNullable<Station["data"]>["chuva"]
): RainAccumulated | null {
  if (!rain || !isHomologated(rain) || !rain.acumulado) return null;
  const acc = rain.acumulado;
  const result: RainAccumulated = {
    m5: finiteOrNull(acc.min005?.value),
    h1: finiteOrNull(acc.h001?.value),
    h3: finiteOrNull(acc.h003?.value),
    h6: finiteOrNull(acc.h006?.value),
    h12: finiteOrNull(acc.h012?.value),
    h24: finiteOrNull(acc.h024?.value),
    h48: finiteOrNull(acc.h048?.value),
    d7: finiteOrNull(acc.h168?.value),
  };
  const hasAny = Object.values(result).some((v) => v !== null);
  return hasAny ? result : null;
}

function extractRiver(
  station: Station,
  stationName: string,
  distance: number
): RiverObservation | null {
  const rio = station.data?.rio;
  if (!rio || !isHomologated(rio)) return null;
  const level = finiteOrNull(rio.rio_nivel?.value);
  const floodAlertActive = rio.rio_alarmes?.inundacao?.ativo?.value === true;
  const floodStatus = cleanStr(rio.rio_alarmes?.inundacao?.status?.value);
  const name = cleanStr(rio.rio_nome?.value);
  if (level === null && !floodAlertActive && !name) return null;
  return {
    name: name ?? stationName,
    level,
    trend: cleanStr(rio.rio_nivel_tendencia?.value),
    floodAlertActive,
    floodStatus,
    station: stationName,
    distanceKm: distance,
  };
}

export function nearestObservation(
  stations: Station[],
  point: WeatherPoint,
  now: number
): WeatherObservation | null {
  let nearest: WeatherObservation | null = null;
  let nearestRiver: RiverObservation | null = null;

  for (const station of stations) {
    const name = station.name?.general?.trim();
    if (!name || station.resource?.estacao?.estado?.manutencao?.value !== false) {
      continue;
    }
    const { latitude, longitude } = station.position ?? {};
    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      continue;
    }
    // A API publica o início do bloco em horário de Brasília, sem offset.
    const time = Date.parse(station.timestamp + "-03:00");
    if (!Number.isFinite(time) || time > now || now - time > 20 * 60_000) continue;

    const distance = distanceKm(
      Number(point.latitude),
      Number(point.longitude),
      latitude,
      longitude
    );

    if (distance <= 25) {
      const river = extractRiver(station, name, distance);
      if (river) {
        // Prioriza alerta de inundação ativo; caso contrário, estação fluviométrica mais próxima.
        const shouldReplace =
          !nearestRiver ||
          (river.floodAlertActive && !nearestRiver.floodAlertActive) ||
          (river.floodAlertActive === nearestRiver.floodAlertActive &&
            distance < nearestRiver.distanceKm);
        if (shouldReplace) nearestRiver = river;
      }
    }

    const sensor = station.data?.temperatura;
    const temperature = sensor?.atual?.value;
    if (
      typeof temperature !== "number" ||
      !Number.isFinite(temperature) ||
      !isHomologated(sensor)
    ) {
      continue;
    }

    if (distance <= 20 && (!nearest || distance < nearest.distanceKm)) {
      const sens = station.data?.senstermica;
      const hum = station.data?.umidade;
      const press = station.data?.pressaoatmos;
      const wind = station.data?.vento;
      const rad = station.data?.radiacaosolar;

      nearest = {
        station: name,
        time: time / 1000,
        distanceKm: distance,
        temperature,
        temperatureMin: finiteOrNull(sensor?.historico?.diaatual?.minima?.value),
        temperatureMax: finiteOrNull(sensor?.historico?.diaatual?.maxima?.value),
        temperatureTrend: cleanStr(sensor?.tendencia?.value),
        apparentTemperature: isHomologated(sens)
          ? finiteOrNull(sens?.atual?.value)
          : null,
        humidity: isHomologated(hum) ? finiteOrNull(hum?.atual?.value) : null,
        humidityTrend: isHomologated(hum) ? cleanStr(hum?.tendencia?.value) : null,
        pressure: isHomologated(press) ? finiteOrNull(press?.atual?.value) : null,
        pressureTrend: isHomologated(press)
          ? cleanStr(press?.tendencia?.value)
          : null,
        windSpeed: isHomologated(wind)
          ? finiteOrNull(wind?.velocidade_media?.value)
          : null,
        windGust: isHomologated(wind)
          ? finiteOrNull(wind?.velocidade_maxima?.value)
          : null,
        windDirection: isHomologated(wind)
          ? finiteOrNull(wind?.direcao?.value)
          : null,
        solarRadiation: isHomologated(rad) ? finiteOrNull(rad?.atual?.value) : null,
        rainAccumulated: extractRainAccumulated(station.data?.chuva),
        river: extractRiver(station, name, distance),
      };
    }
  }

  if (nearest && !nearest.river && nearestRiver) {
    nearest.river = nearestRiver;
  } else if (
    nearest &&
    nearestRiver &&
    nearestRiver.floodAlertActive &&
    !nearest.river?.floodAlertActive
  ) {
    nearest.river = nearestRiver;
  }

  return nearest;
}

let cached: { stations: Station[]; expires: number } | undefined;
let pending: Promise<Station[]> | undefined;

async function fetchNetwork() {
  const response = await fetch(
    "https://redehidrometeorologica.defesacivil.rs.gov.br/graphql",
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: stationQuery }),
    }
  );
  if (!response.ok) throw new Error("Rede de estações indisponível.");
  const body = await response.json();
  const stations = body.data?.tags_data?.qualle_meteorologia;
  if (body.errors || !Array.isArray(stations))
    throw new Error("Rede de estações sem dados.");
  cached = { stations, expires: Date.now() + 5 * 60_000 };
  return stations as Station[];
}

export async function loadObservation(point: WeatherPoint) {
  const lat = Number(point.latitude),
    lon = Number(point.longitude);
  if (lat < -34 || lat > -26.8 || lon < -58 || lon > -49.4) return null;
  const stations =
    cached && cached.expires > Date.now()
      ? cached.stations
      : await (pending ??= fetchNetwork().finally(() => {
          pending = undefined;
        }));
  return nearestObservation(stations, point, Date.now());
}

/**
 * Consulta somente o cache em memória da Defesa Civil RS (sem abrir requisição
 * externa), ideal para enriquecer a Leitura do Sol sem adicionar latência.
 */
export function getCachedObservation(point: WeatherPoint): WeatherObservation | null {
  if (!cached || cached.expires <= Date.now()) return null;
  const lat = Number(point.latitude),
    lon = Number(point.longitude);
  if (lat < -34 || lat > -26.8 || lon < -58 || lon > -49.4) return null;
  return nearestObservation(cached.stations, point, Date.now());
}
