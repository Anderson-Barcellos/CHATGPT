import { expect, it } from "vitest";
import { combineForecast, coordinates } from "./weather";
import { resolveRegionalScene, weatherTime, windDirectionLabel } from "@/lib/weather";

const start = Date.parse("2026-12-08T02:00:00Z") / 1000; // 23h do dia 7 em São Paulo
const time = Array.from({ length: 30 }, (_, i) => start + i * 3600);
const base = {
  timezone: "America/Sao_Paulo",
  current: { time: start + 900, temperature_2m: 27, weather_code: 0, is_day: 0, wind_speed_10m: 0 },
  hourly: { time, temperature_2m: time.map(() => 28), precipitation_probability: time.map(() => 0) },
  daily: { time: Array.from({ length: 7 }, (_, i) => start - 23 * 3600 + 86400 * i) },
};
const modelTimes = [start - 3600, ...time];
const model = { time: modelTimes, temperature_2m: modelTimes.map((_, i) => i),
  temperature_2m_p10: modelTimes.map((_, i) => i - 2), temperature_2m_p90: modelTimes.map((_, i) => i + 3) };

it("alinha a faixa do ensemble pelo instante, com a virada de dia no fuso local", () => {
  const f = combineForecast(base, model);
  expect(f.temperatureSource).toBe("WeatherNext 3");
  expect(f.hours).toHaveLength(24);
  expect(f.hours[0]).toMatchObject({ temperature: 1, low: -1, high: 4, rain: 0, code: null });
  expect(f.current).toMatchObject({ temperature: 27, isDay: false, wind: 0 });
  expect(f.days).toHaveLength(7);
  expect(weatherTime(f.hours[0].time, f.timezone, { day: "2-digit" })).toBe("07");
  expect(weatherTime(f.hours[1].time, f.timezone, { day: "2-digit" })).toBe("08");
});

it("mantém volume fracionário, zero e ausência separados da probabilidade", () => {
  const forecast = combineForecast({ ...base,
    hourly: { ...base.hourly, precipitation: [0.3, 0, null] },
    daily: { ...base.daily, precipitation_sum: [6.2, 0, null] },
  });
  expect(forecast.hours.slice(0, 3).map(h => h.precipitationMm)).toEqual([0.3, 0, null]);
  expect(forecast.days.slice(0, 3).map(d => d.precipitationMm)).toEqual([6.2, 0, null]);
});

it("usa a previsão alternativa sem faixa quando falta uma hora neural", () => {
  const f = combineForecast(base, { ...model, time: modelTimes.slice(3) });
  expect(f.temperatureSource).toBe("Open-Meteo");
  expect(f.hours.every(h => h.temperature === 28 && h.low === null && h.high === null)).toBe(true);
  expect(f.id).not.toBe(combineForecast(base, model).id);
});

it("recusa quadro parcial e coordenadas ausentes e preserva o zero válido", () => {
  expect(() => combineForecast({ ...base, hourly: { time: time.slice(0, 23) } })).toThrow();
  for (const s of ["", "lat=&lon=0", "lat=91&lon=0", "lat=0&lon=Infinity"])
    expect(coordinates(new URLSearchParams(s))).toBeNull();
  expect(coordinates(new URLSearchParams("lat=0&lon=0"))).toEqual({ latitude: "0.00", longitude: "0.00" });
});

it("aplica fallback intra-região preservando a paisagem regional antes do pampa genérico", () => {
  const images = { "cloudy-day": "430041-cloudy-day.webp", "clear-day": "430041-clear-day.webp" };
  expect(resolveRegionalScene(images, { code: 3, isDay: true })).toEqual({
    key: "430041-cloudy-day.webp", exact: true, matchedPeriod: true,
  });
  expect(resolveRegionalScene(images, { code: 61, isDay: true })).toEqual({
    key: "430041-cloudy-day.webp", exact: false, matchedPeriod: true,
  });
  expect(resolveRegionalScene(images, { code: 61, isDay: false })).toEqual({
    key: "430041-cloudy-day.webp", exact: false, matchedPeriod: false,
  });
  expect(windDirectionLabel(135)).toBe("SE");
  expect(windDirectionLabel(360)).toBe("N");
});
