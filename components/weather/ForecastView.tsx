"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  CloudRain,
  ImagePlus,
  LoaderCircle,
  Sparkles,
  Sun,
  Wind,
} from "lucide-react";
import { apiUrl } from "@/lib/utils";
import {
  isTwilightWindow,
  resolveRegionalScene,
  weatherCondition,
  weatherTime,
  windDirectionLabel,
  type ForecastDay,
  type ForecastHour,
  type WeatherForecast,
  type WeatherObservation,
} from "@/lib/weather";
import { weatherRequest } from "./request";
import { WeatherIcon } from "./WeatherIcon";
import { WeatherMetricsGrid } from "./WeatherMetricsGrid";
import styles from "./weather.module.css";

type ChartMode = "temp" | "rain" | "wind" | "uv";

function measure(n: number | null | undefined, suffix: string) {
  return n == null ? "—" : Math.round(n) + suffix;
}

const decimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
function volume(n: number | null | undefined) {
  return n == null ? "—" : decimals.format(n) + " mm";
}

function HourlyChart({
  hours,
  timezone,
  selected,
  select,
  mode,
}: {
  hours: ForecastHour[];
  timezone: string;
  selected: number;
  select: (index: number) => void;
  mode: ChartMode;
}) {
  const x = (i: number) => 4 + (i / (hours.length - 1)) * 292;
  const marks = [0, 6, 12, 18, 23];
  const position = (i: number) => ({
    left: x(i) / 3 + "%",
    transform:
      i === 0 ? undefined : i === 23 ? "translateX(-100%)" : "translateX(-50%)",
  });
  const label = (i: number) =>
    weatherTime(hours[i].time, timezone, { hour: "2-digit", minute: "2-digit" });

  let series: (number | null)[];
  let secondary: (number | null)[] | null = null;
  let min = 0;
  let max = 1;
  let hasBand = false;

  if (mode === "temp") {
    series = hours.map((h) => h.temperature);
    const values = hours
      .flatMap((h) => [h.temperature, h.low, h.high])
      .filter((n): n is number => n !== null);
    min = values.length ? Math.min(...values) - 1 : 0;
    max = values.length ? Math.max(...values) + 1 : 1;
    hasBand = hours.every((h) => h.low !== null && h.high !== null);
  } else if (mode === "rain") {
    series = hours.map((h) => h.rain);
    secondary = hours.map((h) => h.precipitationMm);
    min = 0;
    max = 100;
  } else if (mode === "wind") {
    series = hours.map((h) => h.wind);
    secondary = hours.map((h) => h.windGusts ?? null);
    const values = [...series, ...secondary].filter(
      (n): n is number => n !== null
    );
    min = 0;
    max = values.length ? Math.max(15, Math.max(...values) * 1.15) : 30;
  } else {
    series = hours.map((h) => h.uvIndex ?? null);
    const values = series.filter((n): n is number => n !== null);
    min = 0;
    max = values.length ? Math.max(6, Math.max(...values) + 1) : 11;
  }

  const y = (v: number) => 88 - (66 * (v - min)) / Math.max(0.1, max - min);
  const line = series
    .map((val, i) =>
      val === null
        ? ""
        : (i === 0 || series[i - 1] === null ? "M" : "L") +
          x(i) +
          "," +
          y(val)
    )
    .join(" ");

  const secondaryLine =
    mode === "wind" && secondary
      ? secondary
          .map((val, i) =>
            val === null
              ? ""
              : (i === 0 || secondary![i - 1] === null ? "M" : "L") +
                x(i) +
                "," +
                y(val)
          )
          .join(" ")
      : "";

  const band = hasBand
    ? [
        ...hours.map((h, i) => [x(i), y(h.high!)]),
        ...hours.map((h, i) => [x(i), y(h.low!)]).reverse(),
      ]
        .map((p) => p.join(","))
        .join(" ")
    : "";

  const maxRainMm =
    mode === "rain" && secondary
      ? Math.max(
          2,
          ...secondary.filter((v): v is number => typeof v === "number")
        )
      : 1;

  const selectedVal = series[selected];
  const markSuffix =
    mode === "temp"
      ? "°"
      : mode === "rain"
        ? "%"
        : mode === "wind"
          ? ""
          : "";

  return (
    <>
      <div className={styles.plot} data-mode={mode}>
        <svg viewBox="0 0 300 96" preserveAspectRatio="none" aria-hidden="true">
          {[22, 55, 88].map((v) => (
            <line
              key={v}
              x1="0"
              x2="300"
              y1={v}
              y2={v}
              className={styles.gridLine}
            />
          ))}
          {band && <polygon points={band} className={styles.band} />}
          {mode === "rain" &&
            secondary?.map((mm, i) => {
              if (!mm || mm <= 0) return null;
              const barH = Math.max(3, (mm / maxRainMm) * 52);
              return (
                <rect
                  key={i}
                  x={x(i) - 3.5}
                  y={88 - barH}
                  width="7"
                  height={barH}
                  rx="2"
                  className={styles.rainBar}
                />
              );
            })}
          {mode === "uv" && line && (
            <path
              d={`${line} L${x(hours.length - 1)},88 L${x(0)},88 Z`}
              className={styles.uvArea}
            />
          )}
          {secondaryLine && (
            <path d={secondaryLine} className={styles.gustLine} />
          )}
          {line && <path d={line} className={styles.line} />}
          <line
            x1={x(selected)}
            x2={x(selected)}
            y1="4"
            y2="92"
            className={styles.marker}
          />
          {selectedVal !== null && (
            <circle
              cx={x(selected)}
              cy={y(selectedVal)}
              r="3.8"
              className={styles.dot}
            />
          )}
        </svg>
        {marks.map((i) => {
          const val = series[i];
          if (val === null) return null;
          const display =
            mode === "uv" ? decimals.format(val) : measure(val, markSuffix);
          return (
            <span
              aria-hidden="true"
              key={i}
              className={styles.degree}
              style={{
                ...position(i),
                top: ((y(val) - 18) / 96) * 100 + "%",
              }}
            >
              {display}
            </span>
          );
        })}
        <input
          type="range"
          min={0}
          max={hours.length - 1}
          step={1}
          value={selected}
          aria-label="Hora da previsão"
          aria-valuetext={
            label(selected) +
            ", " +
            measure(hours[selected].temperature, " graus") +
            ", chuva " +
            measure(hours[selected].rain, "%") +
            ", precipitação " +
            volume(hours[selected].precipitationMm)
          }
          onChange={(e) => select(Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse" || e.buttons) return;
            const rect = e.currentTarget.getBoundingClientRect();
            select(
              Math.max(
                0,
                Math.min(
                  hours.length - 1,
                  Math.round(
                    ((e.clientX - rect.left) / rect.width) * (hours.length - 1)
                  )
                )
              )
            );
          }}
        />
      </div>
      <div className={styles.ticks}>
        {marks.map((i) => (
          <span key={i} style={position(i)} className={styles.tickItem}>
            <WeatherIcon code={hours[i].code} isDay={hours[i].isDay} size={13} />
            {label(i)}
          </span>
        ))}
      </div>
      <div className={styles.rainRow} aria-label="Chance de chuva nos horários marcados">
        {marks.map((i) => (
          <span key={i} style={position(i)} title={"Chuva às " + label(i)}>
            <CloudRain size={12} />
            {measure(hours[i].rain, "%")}
          </span>
        ))}
      </div>
      {mode === "temp" && hasBand && (
        <p className={styles.note}>
          Faixa sombreada · 80% centrais dos cenários de temperatura
        </p>
      )}
      {mode === "rain" && (
        <p className={styles.note}>
          Linha · chance de chuva (%) · Barras · volume previsto (mm)
        </p>
      )}
      {mode === "wind" && (
        <p className={styles.note}>
          Linha contínua · velocidade média · Tracejada · rajadas (km/h)
        </p>
      )}
    </>
  );
}

function Interpretation({ id }: { id: string }) {
  const request = useRef<AbortController | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => () => request.current?.abort(), []);
  async function interpret() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setBusy(true);
    try {
      const result = await weatherRequest<{ text: string }>("interpret", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!controller.signal.aborted) setText(result.text);
    } catch (err) {
      if (!controller.signal.aborted)
        setError(
          err instanceof Error ? err.message : "Leitura indisponível."
        );
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <section className={styles.section}>
      <h3>Leitura do Sol</h3>
      {text ? (
        <p className={styles.summary}>{text}</p>
      ) : (
        <button
          type="button"
          className={styles.interpret}
          disabled={busy}
          onClick={() => void interpret()}
        >
          <Sparkles size={15} />
          {busy ? "Interpretando…" : "Interpretar previsão"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function WeeklyForecast({
  days,
  timezone,
}: {
  days: ForecastDay[];
  timezone: string;
}) {
  const [expandedTime, setExpandedTime] = useState<number | null>(null);
  const allMins = days.map((d) => d.min).filter((v): v is number => v !== null);
  const allMaxs = days.map((d) => d.max).filter((v): v is number => v !== null);
  const weekMin = allMins.length ? Math.min(...allMins) : 0;
  const weekMax = allMaxs.length ? Math.max(...allMaxs) : 30;
  const weekSpan = Math.max(1, weekMax - weekMin);
  const clock = (t: number) =>
    weatherTime(t, timezone, { hour: "2-digit", minute: "2-digit" });

  return (
    <section className={styles.section}>
      <h3>Próximos 7 dias</h3>
      <ul className={styles.days}>
        {days.map((d) => {
          const isOpen = expandedTime === d.time;
          const barLeft =
            d.min != null ? ((d.min - weekMin) / weekSpan) * 100 : 0;
          const barWidth =
            d.min != null && d.max != null
              ? Math.max(8, ((d.max - d.min) / weekSpan) * 100)
              : 100;

          return (
            <li key={d.time} className={styles.dayItem} data-open={isOpen}>
              <button
                type="button"
                className={styles.dayButton}
                aria-expanded={isOpen}
                onClick={() => setExpandedTime(isOpen ? null : d.time)}
              >
                <div className={styles.dayInfo}>
                  <WeatherIcon code={d.code} isDay size={19} />
                  <div>
                    <strong>
                      {weatherTime(d.time, timezone, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </strong>
                    <small>{weatherCondition(d.code)}</small>
                  </div>
                </div>

                <div
                  className={styles.tempRange}
                  aria-label={
                    "Mínima " +
                    measure(d.min, " graus") +
                    ", máxima " +
                    measure(d.max, " graus")
                  }
                >
                  <span className={styles.tempMin}>{measure(d.min, "°")}</span>
                  <div className={styles.tempBarTrack} aria-hidden="true">
                    <span
                      className={styles.tempBarFill}
                      style={{
                        left: `${barLeft}%`,
                        width: `${barWidth}%`,
                      }}
                    />
                  </div>
                  <b className={styles.tempMax}>{measure(d.max, "°")}</b>
                </div>

                <span
                  className={styles.dayRain}
                  title="Chance máxima e precipitação total prevista no dia"
                >
                  <span>
                    <CloudRain size={13} /> {measure(d.rain, "%")}
                  </span>
                  <small>{volume(d.precipitationMm)}</small>
                </span>
                <ChevronDown
                  size={14}
                  className={styles.dayChevron}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div className={styles.dayDetails}>
                  {d.apparentMin != null && d.apparentMax != null && (
                    <span>
                      Sensação {measure(d.apparentMin, "°")} /{" "}
                      {measure(d.apparentMax, "°")}
                    </span>
                  )}
                  {d.uvIndexMax != null && (
                    <span>
                      <Sun size={12} /> UV máx {decimals.format(d.uvIndexMax)}
                    </span>
                  )}
                  {d.windGustsMax != null && (
                    <span>
                      <Wind size={12} /> Rajadas {measure(d.windGustsMax, " km/h")}{" "}
                      {windDirectionLabel(d.windDirectionDominant)}
                    </span>
                  )}
                  {d.precipitationHours != null && d.precipitationHours > 0 && (
                    <span>
                      <CloudRain size={12} /> {decimals.format(d.precipitationHours)}h
                      de chuva
                    </span>
                  )}
                  {d.sunrise != null && d.sunset != null && (
                    <span>
                      Sol {clock(d.sunrise)}–{clock(d.sunset)}
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ForecastView({
  forecast,
  observation,
  images,
  versions = {},
  canRegenerate = false,
  regenerating = false,
  regenError = null,
  onRegenerateScene,
}: {
  forecast: WeatherForecast;
  observation: WeatherObservation | null;
  images: Record<string, string>;
  versions?: Record<string, number>;
  canRegenerate?: boolean;
  regenerating?: boolean;
  regenError?: string | null;
  onRegenerateScene?: () => void;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>("temp");
  const { timezone, current, hours, days } = forecast;
  const selected = index ?? 0;
  const hour = hours[selected];
  const sky = index === null ? current : hour;
  const today = days[0];
  const condition = weatherCondition(sky.code);
  const wet = ["Chuva", "Pancadas de chuva", "Trovoadas", "Garoa"].includes(
    condition
  );
  const fog = condition === "Nevoeiro";
  const cloudy =
    wet ||
    ["Nublado", "Parcialmente nublado", "Nevoeiro", "Neve"].includes(condition);
  const twilight = isTwilightWindow(sky.time, today?.sunrise, today?.sunset);
  const clock = (t: number) =>
    weatherTime(t, timezone, { hour: "2-digit", minute: "2-digit" });
  const observed = index === null ? observation : null;

  const sceneMatch = resolveRegionalScene(images, sky);
  const image = sceneMatch.key;
  const variantKey = image ? image.slice(7, -5) : "";
  const versionParam =
    variantKey && versions[variantKey] ? `?v=${versions[variantKey]}` : "";
  const imageUrl = image
    ? apiUrl("/api/weather/scenes/" + encodeURIComponent(image)) + versionParam
    : null;

  // Quando reaproveitamos uma foto diurna da região para uma hora noturna no gráfico 24h,
  // aplicamos o filtro noturno CSS mesmo em foto regional para manter a coerência visual.
  const applyNightFilter = sky.isDay === false && !sceneMatch.matchedPeriod;

  const displayFeels =
    observed?.apparentTemperature ?? sky.apparentTemperature ?? null;

  return (
    <>
      <div
        className={styles.scene}
        data-regional={!!image}
        data-night={sky.isDay === false}
        data-night-filter={applyNightFilter || (!image && sky.isDay === false)}
        data-cloudy={cloudy}
        data-wet={wet}
        data-fog={fog}
        data-twilight={twilight}
      >
        <div
          aria-hidden="true"
          className={styles.landscape}
          style={imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined}
        />
        {cloudy && !image && <div aria-hidden="true" className={styles.clouds} />}
        {wet && (
          <div
            aria-hidden="true"
            className={image ? styles.rainSubtle : styles.rain}
          />
        )}
        {fog && <div aria-hidden="true" className={styles.mist} />}
        {twilight && <div aria-hidden="true" className={styles.twilightGlow} />}

        <div className={styles.sceneText}>
          <span className={styles.sceneEyebrow}>
            <WeatherIcon code={sky.code} isDay={sky.isDay} size={16} />
            {index === null
              ? "Agora"
              : weatherTime(sky.time, timezone, {
                  weekday: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
          </span>
          <div className={styles.sceneTempRow}>
            <strong>
              {observed
                ? decimals.format(observed.temperature) + "°"
                : measure(sky.temperature, "°")}
            </strong>
            <div className={styles.sceneTempMeta}>
              <span className={styles.sceneCondition}>{condition}</span>
              <span className={styles.sceneHighlights}>
                {displayFeels != null && `Sensação ${measure(displayFeels, "°")}`}
                {displayFeels != null && today?.min != null && today?.max != null
                  ? " · "
                  : ""}
                {today?.min != null && today?.max != null
                  ? `Mín ${measure(today.min, "°")} · Máx ${measure(today.max, "°")}`
                  : ""}
              </span>
            </div>
          </div>
          {index === null && (
            <small className={styles.sceneOrigin}>
              {observed
                ? "Estação " +
                  observed.station +
                  " · " +
                  decimals.format(observed.distanceKm) +
                  " km · " +
                  clock(observed.time)
                : "Estimativa Open-Meteo · " + clock(current.time)}
            </small>
          )}
        </div>

        <div className={styles.sceneActions}>
          {index === null && canRegenerate && onRegenerateScene && (
            <button
              type="button"
              className={styles.sceneActionBtn}
              disabled={regenerating}
              onClick={onRegenerateScene}
              title={
                regenerating
                  ? "Gerando nova paisagem regional em alta qualidade…"
                  : "Gerar nova paisagem regional em alta qualidade"
              }
              aria-label="Regenerar paisagem regional"
            >
              {regenerating ? (
                <LoaderCircle size={14} className={styles.spin} />
              ) : (
                <ImagePlus size={14} />
              )}
            </button>
          )}
          {index !== null && (
            <button
              type="button"
              className={styles.now}
              onClick={() => setIndex(null)}
            >
              Voltar a agora
            </button>
          )}
        </div>
      </div>

      {regenError && (
        <p role="alert" className={styles.note}>
          {regenError}
        </p>
      )}

      <WeatherMetricsGrid
        sky={sky}
        today={today}
        timezone={timezone}
        observation={observation}
        airQuality={forecast.airQuality}
        isCurrent={index === null}
      />

      <section className={styles.section}>
        <div className={styles.chartHeader}>
          <h3>Próximas 24 horas</h3>
          <div className={styles.chartTabs} role="tablist" aria-label="Métrica horária">
            {(
              [
                ["temp", "Temp"],
                ["rain", "Chuva"],
                ["wind", "Vento"],
                ["uv", "UV"],
              ] as const
            ).map(([key, tabLabel]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={chartMode === key}
                className={styles.chartTab}
                data-active={chartMode === key}
                onClick={() => setChartMode(key)}
              >
                {tabLabel}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.readout}>
          <strong>
            {clock(hour.time)} · {measure(hour.temperature, "°")}
          </strong>
          <span>
            <CloudRain size={14} /> {clock(hour.time - 3600)}–{clock(hour.time)}{" "}
            · {measure(hour.rain, "%")} · {volume(hour.precipitationMm)}
          </span>
          <span>
            <Wind size={14} /> {measure(hour.wind, " km/h")}
            {hour.windGusts != null
              ? ` (raj. ${measure(hour.windGusts, "")})`
              : ""}
          </span>
        </div>
        <HourlyChart
          hours={hours}
          timezone={timezone}
          selected={selected}
          select={setIndex}
          mode={chartMode}
        />
        <p className={styles.note}>
          Temperatura · {forecast.temperatureSource}
          {forecast.temperatureSource === "WeatherNext 3"
            ? " via Open-Meteo"
            : " (alternativa ao WeatherNext)"}
          <br />
          Chuva, vento, UV e qualidade do ar · Open-Meteo
        </p>
      </section>

      <Interpretation id={forecast.id} />

      <WeeklyForecast days={days} timezone={timezone} />

      <footer className={styles.note}>
        Céu estimado às {clock(current.time)} · {timezone}
        <br />
        {observation && (
          <>
            Telemetria observada ·{" "}
            <a
              href="https://redehidrometeorologica.defesacivil.rs.gov.br/"
              target="_blank"
              rel="noreferrer"
            >
              Defesa Civil RS
            </a>
            <br />
          </>
        )}
        {image && (
          <>
            Paisagem regional ilustrativa · acervo do Gaúcho
            <br />
          </>
        )}
        Céu e previsão da semana ·{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>{" "}
        ·{" "}
        <a
          href="https://developers.google.com/weathernext/guides/models"
          target="_blank"
          rel="noreferrer"
        >
          Google DeepMind
        </a>
      </footer>
    </>
  );
}
