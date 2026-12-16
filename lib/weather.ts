export type WeatherPlace = { label: string; lat: number; lon: number };

export type SkyReading = {
  time: number; // Unix seconds
  temperature: number | null;
  code: number | null;
  isDay: boolean | null;
  wind: number | null;
};
export type WeatherObservation = { station: string; time: number; distanceKm: number; temperature: number };
export type SceneRegion = { id: string; name: string };
export type SceneCollection = { region: SceneRegion | null; images: Record<string, string> };

export function sceneVariant(sky: Pick<SkyReading, "code" | "isDay">) {
  const names: Record<string, string> = {
    "Céu limpo": "clear", "Poucas nuvens": "clear", "Parcialmente nublado": "partly-cloudy",
    "Nublado": "cloudy", "Nevoeiro": "fog", "Garoa": "drizzle", "Chuva": "rain",
    "Pancadas de chuva": "showers", "Trovoadas": "storm", "Neve": "snow",
  };
  const name = names[weatherCondition(sky.code)];
  return name && sky.isDay !== null ? name + (sky.isDay ? "-day" : "-night") : null;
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
};
export type WeatherForecast = {
  id: string;
  timezone: string;
  current: SkyReading;
  hours: ForecastHour[];
  days: ForecastDay[];
  temperatureSource: "WeatherNext 3" | "Open-Meteo";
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

export function weatherTime(time: number, timezone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: timezone }).format(time * 1000);
}

