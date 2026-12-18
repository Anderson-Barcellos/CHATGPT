"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Gauge,
  Sun,
  Thermometer,
  Waves,
  Wind,
} from "lucide-react";
import {
  aqiRiskInfo,
  uvRiskInfo,
  weatherTime,
  windDirectionLabel,
  type ForecastDay,
  type SkyReading,
  type WeatherForecast,
  type WeatherObservation,
} from "@/lib/weather";
import styles from "./weather.module.css";

const decimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function formatNum(n: number | null | undefined, suffix: string, precision = 0) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  if (precision === 1) return decimals.format(n) + suffix;
  if (precision === 2) return twoDecimals.format(n) + suffix;
  return Math.round(n) + suffix;
}

function TrendBadge({ trend }: { trend?: string | null }) {
  if (!trend) return null;
  const lower = trend.toLowerCase();
  if (lower.includes("sub") || lower.includes("alta") || lower.includes("up")) {
    return (
      <span className={styles.trend} title={`Tendência: ${trend}`}>
        <ArrowUp size={12} /> {trend}
      </span>
    );
  }
  if (lower.includes("cai") || lower.includes("baix") || lower.includes("down")) {
    return (
      <span className={styles.trend} title={`Tendência: ${trend}`}>
        <ArrowDown size={12} /> {trend}
      </span>
    );
  }
  return (
    <span className={styles.trend} title={`Tendência: ${trend}`}>
      <ArrowRight size={12} /> {trend}
    </span>
  );
}

function SolarArc({
  now,
  sunrise,
  sunset,
}: {
  now: number;
  sunrise: number;
  sunset: number;
}) {
  const span = Math.max(1, sunset - sunrise);
  const progress = Math.max(0, Math.min(1, (now - sunrise) / span));
  const isDaylight = now >= sunrise && now <= sunset;
  // Arco semicircular de (8, 30) a (92, 30) com vértice em (50, 6)
  const angle = Math.PI * (1 - progress);
  const sunX = 50 + 42 * Math.cos(angle);
  const sunY = 30 - 22 * Math.sin(angle);

  return (
    <svg viewBox="0 0 100 36" className={styles.solarArc} aria-hidden="true">
      <line x1="4" y1="30" x2="96" y2="30" className={styles.solarHorizon} />
      <path
        d="M 8 30 A 42 22 0 0 1 92 30"
        className={styles.solarTrack}
      />
      {isDaylight && (
        <circle cx={sunX} cy={sunY} r="4.2" className={styles.solarDot} />
      )}
    </svg>
  );
}

export function WeatherMetricsGrid({
  sky,
  today,
  timezone,
  observation,
  airQuality,
  isCurrent,
}: {
  sky: SkyReading;
  today?: ForecastDay;
  timezone: string;
  observation: WeatherObservation | null;
  airQuality?: WeatherForecast["airQuality"];
  isCurrent: boolean;
}) {
  const obs = isCurrent ? observation : null;
  const feelsLike = obs?.apparentTemperature ?? sky.apparentTemperature ?? null;
  const humidity = obs?.humidity ?? sky.humidity ?? null;
  const pressure = obs?.pressure ?? sky.pressureMsl ?? null;
  const windSpeed = obs?.windSpeed ?? sky.wind ?? null;
  const windGust = obs?.windGust ?? sky.windGusts ?? null;
  const windDir = obs?.windDirection ?? sky.windDirection ?? null;
  const uv = sky.uvIndex ?? null;
  const uvInfo = uvRiskInfo(uv);
  const aqiInfo = aqiRiskInfo(airQuality?.aqi);
  const visibilityKm =
    typeof sky.visibility === "number" && Number.isFinite(sky.visibility)
      ? sky.visibility / 1000
      : null;

  const clock = (t: number) =>
    weatherTime(t, timezone, { hour: "2-digit", minute: "2-digit" });

  const hasStationExtras = Boolean(
    obs &&
      (obs.rainAccumulated ||
        obs.river ||
        obs.temperatureMin != null ||
        obs.temperatureMax != null ||
        obs.solarRadiation != null)
  );

  return (
    <>
      {observation?.river?.floodAlertActive && (
        <div role="alert" className={styles.floodBanner}>
          <AlertTriangle size={18} className={styles.floodIcon} />
          <div>
            <strong>
              Alerta de inundação · {observation.river.name}
              {observation.river.floodStatus ? ` (${observation.river.floodStatus})` : ""}
            </strong>
            <span>
              {observation.river.level !== null
                ? `Cota ${twoDecimals.format(observation.river.level)} m`
                : "Monitoramento ativo"}
              {observation.river.trend ? ` · ${observation.river.trend}` : ""} · Estação{" "}
              {observation.river.station} ({decimals.format(observation.river.distanceKm)} km)
            </span>
          </div>
        </div>
      )}

      <section className={styles.section} aria-label="Condições detalhadas">
        <div className={styles.bentoGrid}>
          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Thermometer size={14} />
              <span>Sensação</span>
            </header>
            <strong className={styles.metricValue}>
              {formatNum(feelsLike, "°")}
            </strong>
            <small className={styles.metricSub}>
              {sky.dewPoint != null
                ? `Orvalho ${formatNum(sky.dewPoint, "°")}`
                : obs?.apparentTemperature != null
                  ? "Estação RS"
                  : "Estimativa local"}
            </small>
          </article>

          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Droplets size={14} />
              <span>Umidade</span>
            </header>
            <strong className={styles.metricValue}>
              {formatNum(humidity, "%")}
            </strong>
            <small className={styles.metricSub}>
              {obs?.humidityTrend ? (
                <TrendBadge trend={obs.humidityTrend} />
              ) : sky.cloudCover != null ? (
                `Nuvens ${formatNum(sky.cloudCover, "%")}`
              ) : (
                "Umidade relativa"
              )}
            </small>
          </article>

          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Wind size={14} />
              <span>Vento</span>
            </header>
            <div className={styles.windRow}>
              <strong className={styles.metricValue}>
                {formatNum(windSpeed, " km/h")}
              </strong>
              {windDir != null && (
                <span
                  className={styles.compassPill}
                  title={`Direção ${Math.round(windDir)}° (${windDirectionLabel(windDir)})`}
                >
                  <Compass
                    size={13}
                    style={{ transform: `rotate(${Math.round(windDir)}deg)` }}
                  />
                  {windDirectionLabel(windDir)}
                </span>
              )}
            </div>
            <small className={styles.metricSub}>
              {windGust != null
                ? `Rajadas ${formatNum(windGust, " km/h")}`
                : "Velocidade média"}
            </small>
          </article>

          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Gauge size={14} />
              <span>Pressão</span>
            </header>
            <strong className={styles.metricValue}>
              {formatNum(pressure, " hPa")}
            </strong>
            <small className={styles.metricSub}>
              {obs?.pressureTrend ? (
                <TrendBadge trend={obs.pressureTrend} />
              ) : (
                "Nível do mar"
              )}
            </small>
          </article>

          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Sun size={14} />
              <span>Índice UV</span>
            </header>
            <div className={styles.uvRow}>
              <strong className={styles.metricValue}>
                {uv != null ? decimals.format(uv) : "—"}
              </strong>
              {uv != null && (
                <span className={styles.uvBadge} data-level={uvInfo.level}>
                  {uvInfo.label}
                </span>
              )}
            </div>
            <div className={styles.uvBar} aria-hidden="true">
              <span
                className={styles.uvFill}
                data-level={uvInfo.level}
                style={{
                  width: `${Math.min(100, Math.max(6, ((uv ?? 0) / 11) * 100))}%`,
                }}
              />
            </div>
            <small className={styles.metricSub}>
              {today?.uvIndexMax != null
                ? `Pico hoje ${decimals.format(today.uvIndexMax)}`
                : "Radiação solar"}
            </small>
          </article>

          {today?.sunrise != null && today?.sunset != null && (
            <article className={styles.metricCard}>
              <header className={styles.metricHead}>
                <Sun size={14} />
                <span>Sol</span>
              </header>
              <SolarArc
                now={sky.time}
                sunrise={today.sunrise}
                sunset={today.sunset}
              />
              <div className={styles.solarTimes}>
                <span>↑ {clock(today.sunrise)}</span>
                <span>↓ {clock(today.sunset)}</span>
              </div>
            </article>
          )}

          <article className={styles.metricCard}>
            <header className={styles.metricHead}>
              <Eye size={14} />
              <span>Visibilidade</span>
            </header>
            <strong className={styles.metricValue}>
              {visibilityKm != null ? formatNum(visibilityKm, " km", 1) : "—"}
            </strong>
            <small className={styles.metricSub}>
              {sky.cloudCover != null
                ? `Cobertura ${formatNum(sky.cloudCover, "%")}`
                : "Alcance horizontal"}
            </small>
          </article>

          {airQuality && airQuality.aqi != null && (
            <article className={styles.metricCard}>
              <header className={styles.metricHead}>
                <Waves size={14} />
                <span>Qualidade do ar</span>
              </header>
              <div className={styles.uvRow}>
                <strong className={styles.metricValue}>
                  {Math.round(airQuality.aqi)}
                </strong>
                <span className={styles.aqiBadge} data-level={aqiInfo.level}>
                  {aqiInfo.label}
                </span>
              </div>
              <small className={styles.metricSub}>
                {airQuality.pm25 != null
                  ? `PM2.5 ${decimals.format(airQuality.pm25)} µg/m³`
                  : "Índice US AQI"}
              </small>
            </article>
          )}
        </div>
      </section>

      {hasStationExtras && obs && (
        <section
          className={styles.section}
          aria-label="Telemetria Defesa Civil RS"
        >
          <div className={styles.stationHeader}>
            <h3>Defesa Civil RS · {obs.station}</h3>
            <span className={styles.stationMeta}>
              {decimals.format(obs.distanceKm)} km · {clock(obs.time)}
            </span>
          </div>

          <div className={styles.stationBody}>
            {obs.rainAccumulated && (
              <div className={styles.stationBlock}>
                <div className={styles.stationBlockTitle}>
                  <CloudRain size={14} />
                  <span>Chuva acumulada real</span>
                </div>
                <div className={styles.rainChips}>
                  {[
                    ["1h", obs.rainAccumulated.h1],
                    ["24h", obs.rainAccumulated.h24],
                    ["48h", obs.rainAccumulated.h48],
                    ["7d", obs.rainAccumulated.d7],
                  ].map(([label, val]) => (
                    <div key={String(label)} className={styles.rainChip}>
                      <span>{label}</span>
                      <strong>
                        {typeof val === "number" ? decimals.format(val) + " mm" : "—"}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(obs.temperatureMin != null ||
              obs.temperatureMax != null ||
              obs.river) && (
              <div className={styles.stationBlock}>
                {obs.river ? (
                  <>
                    <div className={styles.stationBlockTitle}>
                      <Waves size={14} />
                      <span>Rio {obs.river.name}</span>
                    </div>
                    <div className={styles.riverStats}>
                      <strong>
                        {obs.river.level != null
                          ? `${twoDecimals.format(obs.river.level)} m`
                          : "Sem cota"}
                      </strong>
                      {obs.river.trend && <TrendBadge trend={obs.river.trend} />}
                      {obs.river.floodStatus && (
                        <span
                          className={styles.riverStatus}
                          data-alert={obs.river.floodAlertActive}
                        >
                          {obs.river.floodStatus}
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.stationBlockTitle}>
                      <Thermometer size={14} />
                      <span>Extremos observados hoje</span>
                    </div>
                    <div className={styles.riverStats}>
                      <span>
                        Mín <strong>{formatNum(obs.temperatureMin, "°", 1)}</strong>
                      </span>
                      <span>
                        Máx <strong>{formatNum(obs.temperatureMax, "°", 1)}</strong>
                      </span>
                      {obs.temperatureTrend && (
                        <TrendBadge trend={obs.temperatureTrend} />
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
