export type WeatherPlace = { label: string; lat: number; lon: number };

export type SkyReading = {
  time: number; // Unix seconds
  temperature: number | null;
  code: number | null;
  isDay: boolean | null;
  wind: number | null;
  apparentTemperature?: number | null;
  humidity?: number | null;
  dewPoint?: number | null;
  pressureMsl?: number | null;
  windDirection?: number | null;
  windGusts?: number | null;
  cloudCover?: number | null;
  visibility?: number | null; // metros
  uvIndex?: number | null;
};

export type RainAccumulated = {
  m5: number | null;
  h1: number | null;
  h3: number | null;
  h6: number | null;
  h12: number | null;
  h24: number | null;
  h48: number | null;
  d7: number | null;
};

export type RiverObservation = {
  name: string;
  level: number | null;
  trend: string | null;
  floodAlertActive: boolean;
  floodStatus: string | null;
  station: string;
  distanceKm: number;
};

export type WeatherObservation = {
  station: string;
  time: number;
  distanceKm: number;
  temperature: number;
  temperatureMin?: number | null;
  temperatureMax?: number | null;
  temperatureTrend?: string | null;
  apparentTemperature?: number | null;
  humidity?: number | null;
  humidityTrend?: string | null;
  pressure?: number | null;
  pressureTrend?: string | null;
  windSpeed?: number | null;
  windGust?: number | null;
  windDirection?: number | null;
  solarRadiation?: number | null;
  rainAccumulated?: RainAccumulated | null;
  river?: RiverObservation | null;
};

export type AirQualityReading = {
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
};

export type SceneRegion = { id: string; name: string };
export type SceneCollection = {
  region: SceneRegion | null;
  images: Record<string, string>;
  versions?: Record<string, number>;
};

export function sceneVariant(sky: Pick<SkyReading, "code" | "isDay">) {
  const names: Record<string, string> = {
    "Céu limpo": "clear",
    "Poucas nuvens": "clear",
    "Parcialmente nublado": "partly-cloudy",
    "Nublado": "cloudy",
    "Nevoeiro": "fog",
    "Garoa": "drizzle",
    "Chuva": "rain",
    "Pancadas de chuva": "showers",
    "Trovoadas": "storm",
    "Neve": "snow",
  };
  const name = names[weatherCondition(sky.code)];
  return name && sky.isDay !== null ? name + (sky.isDay ? "-day" : "-night") : null;
}

/**
 * Fallback intra-região: quando a variante exata da hora selecionada no
 * gráfico 24h ainda não existe em disco, reaproveita outra imagem já gerada da
 * MESMA região (preferindo o mesmo período dia/noite) em vez de cair para o
 * Pampa genérico.
 */
export function resolveRegionalScene(
  images: Record<string, string>,
  sky: Pick<SkyReading, "code" | "isDay">
): { key: string | null; exact: boolean; matchedPeriod: boolean } {
  const exactVariant = sceneVariant(sky);
  if (exactVariant && images[exactVariant]) {
    return { key: images[exactVariant], exact: true, matchedPeriod: true };
  }
  const entries = Object.entries(images);
  if (entries.length === 0) {
    return { key: null, exact: false, matchedPeriod: false };
  }
  const periodSuffix = sky.isDay === false ? "-night" : "-day";
  const samePeriod = entries.find(([variant]) => variant.endsWith(periodSuffix));
  if (samePeriod) {
    return { key: samePeriod[1], exact: false, matchedPeriod: true };
  }
  // Prefere uma cena diurna para escurecer com filtro noturno CSS (fica mais natural do que clarear noite)
  const dayScene = entries.find(([variant]) => variant.endsWith("-day"));
  return {
    key: (dayScene ?? entries[0])[1],
    exact: false,
    matchedPeriod: false,
  };
}

export type ForecastHour = SkyReading & {
  precipitationMm: number | null;
  rain: number | null;
  low: number | null;
  high: number | null;
};

export type ForecastDay = {
  precipitationMm: number | null;
  time: number;
  min: number | null;
  max: number | null;
  code: number | null;
  rain: number | null;
  sunrise?: number | null;
  sunset?: number | null;
  uvIndexMax?: number | null;
  windGustsMax?: number | null;
  windDirectionDominant?: number | null;
  precipitationHours?: number | null;
  apparentMin?: number | null;
  apparentMax?: number | null;
};

export type WeatherForecast = {
  id: string;
  timezone: string;
  current: SkyReading;
  hours: ForecastHour[];
  days: ForecastDay[];
  temperatureSource: "WeatherNext 3" | "Open-Meteo";
  airQuality?: AirQualityReading | null;
};

export function weatherCondition(code: number | null) {
  if (code === 0) return "Céu limpo";
  if (code === 1) return "Poucas nuvens";
  if (code === 2) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if (code === 45 || code === 48) return "Nevoeiro";
  if (code !== null && [51, 53, 55, 56, 57].includes(code)) return "Garoa";
  if (code !== null && [61, 63, 65, 66, 67].includes(code)) return "Chuva";
  if (code !== null && [80, 81, 82].includes(code)) return "Pancadas de chuva";
  if (code !== null && [71, 73, 75, 77, 85, 86].includes(code)) return "Neve";
  if (code !== null && [95, 96, 99].includes(code)) return "Trovoadas";
  return "Condição indisponível";
}

export function weatherTime(
  time: number,
  timezone: string,
  options: Intl.DateTimeFormatOptions
) {
  return new Intl.DateTimeFormat("pt-BR", {
    ...options,
    timeZone: timezone,
  }).format(time * 1000);
}

const COMPASS_POINTS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"] as const;

export function windDirectionLabel(degrees: number | null | undefined): string {
  if (typeof degrees !== "number" || !Number.isFinite(degrees)) return "—";
  const normalized = ((degrees % 360) + 360) % 360;
  return COMPASS_POINTS[Math.round(normalized / 45) % 8];
}

export function uvRiskInfo(uv: number | null | undefined): {
  label: string;
  level: "low" | "moderate" | "high" | "very-high" | "extreme" | "unknown";
} {
  if (typeof uv !== "number" || !Number.isFinite(uv)) {
    return { label: "Indisponível", level: "unknown" };
  }
  if (uv < 3) return { label: "Baixo", level: "low" };
  if (uv < 6) return { label: "Moderado", level: "moderate" };
  if (uv < 8) return { label: "Alto", level: "high" };
  if (uv < 11) return { label: "Muito alto", level: "very-high" };
  return { label: "Extremo", level: "extreme" };
}

export function aqiRiskInfo(aqi: number | null | undefined): {
  label: string;
  level: "good" | "moderate" | "sensitive" | "unhealthy" | "unknown";
} {
  if (typeof aqi !== "number" || !Number.isFinite(aqi)) {
    return { label: "Indisponível", level: "unknown" };
  }
  if (aqi <= 50) return { label: "Boa", level: "good" };
  if (aqi <= 100) return { label: "Moderada", level: "moderate" };
  if (aqi <= 150) return { label: "Atenção", level: "sensitive" };
  return { label: "Ruim", level: "unhealthy" };
}

export function isTwilightWindow(
  time: number,
  sunrise: number | null | undefined,
  sunset: number | null | undefined
): boolean {
  const windowSec = 45 * 60;
  if (typeof sunrise === "number" && Math.abs(time - sunrise) <= windowSec) {
    return true;
  }
  if (typeof sunset === "number" && Math.abs(time - sunset) <= windowSec) {
    return true;
  }
  return false;
}
