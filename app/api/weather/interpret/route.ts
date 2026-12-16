import { createOpenAIClient } from "@/lib/server/chatRequest";
import { getWeatherSnapshot } from "@/lib/server/weather";
import { weatherCondition, weatherTime } from "@/lib/weather";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !/^[a-f0-9]{64}$/.test(body.id))
    return Response.json({ error: "Referência de previsão inválida." }, { status: 400 });
  const forecast = getWeatherSnapshot(body.id);
  if (!forecast) return Response.json({ error: "Esta previsão expirou. Atualize os dados para interpretar." }, { status: 409 });
  const client = createOpenAIClient();
  if (!client) return Response.json({ error: "A leitura do Sol está indisponível." }, { status: 503 });
  const local = (time: number) => weatherTime(time, forecast.timezone, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  try {
    const result = await client.responses.create({
      model: "gpt-6.2-sol", store: false, reasoning: { effort: "low" }, max_output_tokens: 1200,
      instructions: "Em português brasileiro, interprete a previsão enviada em até três frases curtas. Priorize mudanças úteis nas próximas 24 horas e uma tendência da semana. Use somente números e horários locais dos dados. Diferencie chance em % e volume previsto em mm no intervalo informado ou no dia. Dado ausente é desconhecido. P10 a P90 contém os 80% centrais dos cenários de temperatura. Só descreva a dispersão quando houver percentis. Não invente alertas nem garantias.",
      input: JSON.stringify({
        temperaturaHoraria: forecast.temperatureSource, condicaoAtual: weatherCondition(forecast.current.code),
        horas: forecast.hours.map(h => ({ hora: local(h.time), temperaturaC: h.temperature, p10: h.low, p90: h.high, inicioChuva: local(h.time - 3600), fimChuva: local(h.time), chanceChuvaPct: h.rain, precipitacaoMm: h.precipitationMm, ventoKmh: h.wind })),
        dias: forecast.days.map(d => ({ dia: weatherTime(d.time, forecast.timezone, { day: "2-digit", month: "2-digit" }), minimaC: d.min, maximaC: d.max, chanceChuvaMaxPct: d.rain, precipitacaoTotalMm: d.precipitationMm })),
      }),
    }, { signal: request.signal, timeout: 45_000, maxRetries: 0 });
    if (result.status !== "completed" || !result.output_text?.trim()) throw new Error("Resposta incompleta");
    return Response.json({ text: result.output_text.trim() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "A leitura do Sol falhou. Você pode tentar novamente." }, { status: 502 });
  }
}
