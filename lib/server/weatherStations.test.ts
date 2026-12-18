import { describe, expect, it } from "vitest";
import { nearestObservation } from "./weatherStations";

const now = Date.parse("2026-12-10T12:00:00Z");
const point = { latitude: "-29.47", longitude: "-51.96" };
function station(lon: number, time = "2026-12-10T08:55:00.000", valid = true, maintenance = false) {
  return { name: { general: "Estação " + lon }, timestamp: time,
    position: { latitude: -29.47, longitude: lon },
    data: { temperatura: { atual: { value: 0 }, homologacao: { relacao: { valido: { value: valid } } } } },
    resource: { estacao: { estado: { manutencao: { value: maintenance } } } } };
}

describe("observação da Defesa Civil", () => {
  it("escolhe a estação válida mais próxima, preservando zero e o horário de Brasília", () => {
    const invalid = [station(-51.96, undefined, false), station(-51.96, undefined, true, true),
      station(-51.96, "2026-12-10T08:39:59"), station(-51.96, "2026-12-10T09:00:01"), station(-52.4)];
    expect(nearestObservation(invalid, point, now)).toBeNull();
    const nearest = nearestObservation([...invalid, station(-51.90), station(-51.95, "2026-12-10T08:40:00")], point, now);
    expect(nearest).toMatchObject({ station: "Estação -51.95", temperature: 0, time: now / 1000 - 1200 });
    expect(nearest!.distanceKm).toBeCloseTo(0.97, 1);
  });

  it("extrai sensores homologados completos, chuva acumulada e alerta de rio de estação complementar", () => {
    const meteo = {
      name: { general: "Lajeado Meteo" },
      timestamp: "2026-12-10T08:55:00.000",
      position: { latitude: -29.47, longitude: -51.96 },
      data: {
        temperatura: {
          atual: { value: 23.4 },
          tendencia: { value: "Subindo" },
          historico: { diaatual: { minima: { value: 18.1 }, maxima: { value: 25.0 } } },
          homologacao: { relacao: { valido: { value: true } } },
        },
        senstermica: { atual: { value: 25.2 }, homologacao: { relacao: { valido: { value: true } } } },
        umidade: { atual: { value: 78 }, tendencia: { value: "Estável" }, homologacao: { relacao: { valido: { value: true } } } },
        pressaoatmos: { atual: { value: 1011.5 }, tendencia: { value: "Caindo" }, homologacao: { relacao: { valido: { value: true } } } },
        vento: { velocidade_media: { value: 14 }, velocidade_maxima: { value: 32 }, direcao: { value: 135 }, homologacao: { relacao: { valido: { value: true } } } },
        chuva: {
          acumulado: { h001: { value: 4.2 }, h024: { value: 31.8 }, h048: { value: 45.0 }, h168: { value: 62.5 } },
          homologacao: { relacao: { valido: { value: true } } },
        },
      },
      resource: { estacao: { estado: { manutencao: { value: false } } } },
    };
    const fluvio = {
      name: { general: "Porto de Lajeado" },
      timestamp: "2026-12-10T08:55:00.000",
      position: { latitude: -29.46, longitude: -51.95 },
      data: {
        rio: {
          rio_nome: { value: "Taquari" },
          rio_nivel: { value: 19.45 },
          rio_nivel_tendencia: { value: "Subindo" },
          rio_alarmes: { inundacao: { ativo: { value: true }, status: { value: "Alerta" } } },
          homologacao: { relacao: { valido: { value: true } } },
        },
      },
      resource: { estacao: { estado: { manutencao: { value: false } } } },
    };

    const obs = nearestObservation([meteo, fluvio], point, now);
    expect(obs).toMatchObject({
      station: "Lajeado Meteo",
      temperature: 23.4,
      temperatureMin: 18.1,
      temperatureMax: 25.0,
      apparentTemperature: 25.2,
      humidity: 78,
      pressure: 1011.5,
      pressureTrend: "Caindo",
      windSpeed: 14,
      windGust: 32,
      windDirection: 135,
      rainAccumulated: { h1: 4.2, h24: 31.8, h48: 45.0, d7: 62.5 },
      river: {
        name: "Taquari",
        level: 19.45,
        trend: "Subindo",
        floodAlertActive: true,
        floodStatus: "Alerta",
        station: "Porto de Lajeado",
      },
    });
  });
});
