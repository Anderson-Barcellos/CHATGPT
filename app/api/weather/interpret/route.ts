import { createOpenAIClient } from "@/lib/server/chatRequest";
import { getWeatherSnapshot, getWeatherSnapshotPoint } from "@/lib/server/weather";
import { getCachedObservation } from "@/lib/server/weatherStations";
import { weatherCondition, weatherTime } from "@/lib/weather";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !/^[a-f0-9]{64}$/.test(body.id))
    return Response.json(
      { error: "Referência de previsão inválida." },
      { status: 400 }
    );
  const forecast = getWeatherSnapshot(body.id);
  if (!forecast)
    return Response.json(
      { error: "Esta previsão expirou. Atualize os dados para interpretar." },
      { status: 409 }
    );
  const client = createOpenAIClient();
  if (!client)
    return Response.json(
      { error: "A leitura do Sol está indisponível." },
      { status: 503 }
    );

  const point =
    typeof getWeatherSnapshotPoint === "function"
      ? getWeatherSnapshotPoint(body.id)
      : null;
  const observation = point ? getCachedObservation(point) : null;

  const local = (time: number) =>
    weatherTime(time, forecast.timezone, {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

  try {
    const result = await client.responses.create(
      {
        model: "gpt-6.2-sol",
        store: false,
        reasoning: { effort: "low" },
        max_output_tokens: 1200,
        instructions:
          "Em português brasileiro, interprete a previsão enviada em até três frases curtas e práticas. Priorize mudanças úteis nas próximas 24 horas (chuva, vento/rajadas, sensação térmica, UV ou nevoeiro quando relevantes), cite observação da estação Defesa Civil RS (como chuva já acumulada ou alerta de rio) quando presente nos dados, e feche com a tendência da semana. Use somente números e horários locais dos dados. Diferencie chance em % e volume previsto em mm no intervalo informado ou no dia. Dado ausente é desconhecido. P10 a P90 contém os 80% centrais dos cenários de temperatura. Só descreva a dispersão quando houver percentis. Não invente alertas nem garantias.",
        input: JSON.stringify({
          temperaturaHoraria: forecast.temperatureSource,
          condicaoAtual: weatherCondition(forecast.current.code),
          agora: {
            temperaturaC: forecast.current.temperature,
            sensacaoC: forecast.current.apparentTemperature ?? null,
            umidadePct: forecast.current.humidity ?? null,
            pressaoHpa: forecast.current.pressureMsl ?? null,
            rajadaKmh: forecast.current.windGusts ?? null,
            uv: forecast.current.uvIndex ?? null,
            visibilidadeKm:
              typeof forecast.current.visibility === "number"
                ? Number((forecast.current.visibility / 1000).toFixed(1))
                : null,
          },
          qualidadeDoAr: forecast.airQuality ?? null,
          estacaoDefesaCivilRS: observation
            ? {
                estacao: observation.station,
                temperaturaC: observation.temperature,
                sensacaoC: observation.apparentTemperature ?? null,
                umidadePct: observation.humidity ?? null,
                pressaoHpa: observation.pressure ?? null,
                pressaoTendencia: observation.pressureTrend ?? null,
                chuvaAcumuladaMm: observation.rainAccumulated
                  ? {
                      h1: observation.rainAccumulated.h1,
                      h24: observation.rainAccumulated.h24,
                      h48: observation.rainAccumulated.h48,
                    }
                  : null,
                rio: observation.river
                  ? {
                      nome: observation.river.name,
                      nivelM: observation.river.level,
                      tendencia: observation.river.trend,
                      alertaInundacaoAtivo: observation.river.floodAlertActive,
                      status: observation.river.floodStatus,
                    }
                  : null,
              }
            : null,
          horas: forecast.hours.map((h) => ({
            hora: local(h.time),
            temperaturaC: h.temperature,
            sensacaoC: h.apparentTemperature ?? null,
            p10: h.low,
            p90: h.high,
            inicioChuva: local(h.time - 3600),
            fimChuva: local(h.time),
            chanceChuvaPct: h.rain,
            precipitacaoMm: h.precipitationMm,
            ventoKmh: h.wind,
            rajadaKmh: h.windGusts ?? null,
            uv: h.uvIndex ?? null,
          })),
          dias: forecast.days.map((d) => ({
            dia: weatherTime(d.time, forecast.timezone, {
              day: "2-digit",
              month: "2-digit",
            }),
            minimaC: d.min,
            maximaC: d.max,
            chanceChuvaMaxPct: d.rain,
            precipitacaoTotalMm: d.precipitationMm,
            uvMax: d.uvIndexMax ?? null,
            rajadaMaxKmh: d.windGustsMax ?? null,
          })),
        }),
      },
      { signal: request.signal, timeout: 45_000, maxRetries: 0 }
    );
    if (result.status !== "completed" || !result.output_text?.trim())
      throw new Error("Resposta incompleta");
    return Response.json(
      { text: result.output_text.trim() },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return Response.json(
      { error: "A leitura do Sol falhou. Você pode tentar novamente." },
      { status: 502 }
    );
  }
}
