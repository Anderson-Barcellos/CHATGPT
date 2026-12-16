import { afterEach, beforeEach, expect, it, vi } from "vitest";

const upstream = vi.fn();
const request = (lat: string, lon: string) => new Request("http://localhost/api/weather/locality?lat=" + lat + "&lon=" + lon);
beforeEach(() => { vi.resetModules(); upstream.mockReset(); vi.stubGlobal("fetch", upstream); });
afterEach(() => vi.unstubAllGlobals());

it("nomeia a posição aproximada e compartilha consultas simultâneas e em cache", async () => {
  const { GET } = await import("./route");
  upstream.mockResolvedValue(Response.json({ address: { city: "Uruguaiana", state: "Rio Grande do Sul", "ISO3166-2-lvl4": "BR-RS" } }));
  const req = request("-29.751", "-57.081");
  const [a, b] = await Promise.all([GET(req), GET(req)]);
  expect(await a.json()).toEqual({ label: "Uruguaiana, RS" });
  expect(await b.json()).toEqual({ label: "Uruguaiana, RS" });
  expect((await GET(req)).status).toBe(200);
  expect(upstream).toHaveBeenCalledTimes(1);
  const url = new URL(upstream.mock.calls[0][0]);
  expect(url.searchParams.get("lat")).toBe("-29.75");
  expect(url.searchParams.get("lon")).toBe("-57.08");
  expect(url.searchParams.get("zoom")).toBe("10");
  expect((await GET(request("0", "0"))).status).toBe(429);
});

it("não inventa município no mar nem expõe endereço de rua", async () => {
  const { GET } = await import("./route");
  upstream.mockResolvedValue(Response.json({ error: "Unable to geocode" }));
  expect(await (await GET(request("0", "0"))).json()).toEqual({ label: null });
  expect((await GET(request("", "0"))).status).toBe(400);
});

it("mantém o estado por extenso fora do Brasil", async () => {
  const { GET } = await import("./route");
  upstream.mockResolvedValue(Response.json({ address: { town: "Paso de los Libres", state: "Corrientes" } }));
  expect(await (await GET(request("-29.71", "-57.09"))).json()).toEqual({ label: "Paso de los Libres, Corrientes" });
});
