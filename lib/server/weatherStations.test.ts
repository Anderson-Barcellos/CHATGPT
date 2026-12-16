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
});
