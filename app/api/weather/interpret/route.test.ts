import { expect, it, vi } from "vitest";

const { getSnapshot, getPoint, create } = vi.hoisted(() => ({
  getSnapshot: vi.fn(),
  getPoint: vi.fn(() => null),
  create: vi.fn(),
}));
vi.mock("@/lib/server/chatRequest", () => ({ createOpenAIClient: () => ({ responses: { create } }) }));
vi.mock("@/lib/server/weather", () => ({
  getWeatherSnapshot: getSnapshot,
  getWeatherSnapshotPoint: getPoint,
}));
import { POST } from "./route";

it("entrega ao Sol o intervalo local, milímetros e probabilidade independentes", async () => {
  const time = Date.parse("2026-12-10T18:00:00Z") / 1000;
  getSnapshot.mockReturnValue({ timezone: "America/Sao_Paulo", current: { code: 61 },
    hours: [{ time, rain: 80, precipitationMm: 0.3 }, { time: time + 3600, rain: 60, precipitationMm: null }],
    days: [{ time, rain: 90, precipitationMm: 7.8 }] });
  create.mockResolvedValue({ status: "completed", output_text: "Chuva prevista." });
  const response = await POST(new Request("https://example.test/api/weather/interpret", { method: "POST",
    body: JSON.stringify({ id: "1".repeat(64) }) }));
  expect(response.status).toBe(200);
  const input = JSON.parse(create.mock.calls[0][0].input);
  expect(input.horas[0]).toMatchObject({ inicioChuva: expect.stringContaining("14:00"),
    fimChuva: expect.stringContaining("15:00"), chanceChuvaPct: 80, precipitacaoMm: 0.3 });
  expect(input.horas[1].precipitacaoMm).toBeNull();
  expect(input.dias[0]).toMatchObject({ chanceChuvaMaxPct: 90, precipitacaoTotalMm: 7.8 });
});
