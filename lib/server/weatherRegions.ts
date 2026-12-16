import type { SceneRegion } from "@/lib/weather";
import type { WeatherPoint } from "./weather";
import { LocalityBusy, resolveLocality } from "./weatherLocality";

type Municipality = { nome: string; "regiao-imediata"?: { id: number; nome: string } };
const states = new Map<string, { expires: number; cities: Promise<Map<string, SceneRegion>> }>();
const normalized = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

async function municipalities(uf: string) {
  const response = await fetch("https://servicodados.ibge.gov.br/api/v1/localidades/estados/" + uf + "/municipios",
    { signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!response.ok) throw new Error("Cadastro de regiões indisponível.");
  const cities = new Map<string, SceneRegion>();
  for (const city of await response.json() as Municipality[]) {
    const region = city["regiao-imediata"];
    if (region && /^\d{6}$/.test(String(region.id)) && region.nome)
      cities.set(normalized(city.nome), { id: String(region.id), name: region.nome });
  }
  return cities;
}

export async function resolveRegion(point: WeatherPoint) {
  const lat = Number(point.latitude), lon = Number(point.longitude);
  if (lat < -35 || lat > 6 || lon < -75 || lon > -28) return null;
  const place = await resolveLocality(point).catch(async error => {
    if (!(error instanceof LocalityBusy)) throw error;
    await new Promise(resolve => setTimeout(resolve, 1050));
    return resolveLocality(point);
  });
  if (!place?.uf) return null;
  let state = states.get(place.uf);
  if (!state || state.expires <= Date.now()) {
    const uf = place.uf;
    const cities = municipalities(uf).catch(error => { states.delete(uf); throw error; });
    states.set(uf, state = { expires: Date.now() + 86_400_000, cities });
  }
  return (await state.cities).get(normalized(place.city)) ?? null;
}
