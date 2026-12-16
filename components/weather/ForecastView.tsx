"use client";

import { useEffect, useRef, useState } from "react";
import { CloudRain, Sparkles, Wind } from "lucide-react";
import { apiUrl } from "@/lib/utils";
import { sceneVariant, type WeatherObservation, weatherCondition, weatherTime, type ForecastHour, type WeatherForecast } from "@/lib/weather";
import { weatherRequest } from "./request";
import styles from "./weather.module.css";

function measure(n: number | null, suffix: string) {
  return n === null ? "—" : Math.round(n) + suffix;
}

const decimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
function volume(n: number | null | undefined) { return n == null ? "—" : decimals.format(n) + " mm"; }

function TemperatureChart({ hours, timezone, selected, select }: {
  hours: ForecastHour[]; timezone: string; selected: number; select: (index: number) => void;
}) {
  const values = hours.flatMap(h => [h.temperature, h.low, h.high]).filter((n): n is number => n !== null);
  const min = values.length ? Math.min(...values) - 1 : 0;
  const max = values.length ? Math.max(...values) + 1 : 1;
  const x = (i: number) => 3 + i / (hours.length - 1) * 294;
  const y = (v: number) => 74 - 53 * (v - min) / (max - min);
  const marks = [0, 6, 12, 18, 23];
  const position = (i: number) => ({
    left: x(i) / 3 + "%",
    transform: i === 0 ? undefined : i === 23 ? "translateX(-100%)" : "translateX(-50%)",
  });
  const label = (i: number) => weatherTime(hours[i].time, timezone, { hour: "2-digit", minute: "2-digit" });
  const hasBand = hours.every(h => h.low !== null && h.high !== null);
  const line = hours.map((h, i) => h.temperature === null ? "" :
    (i === 0 || hours[i-1].temperature === null ? "M" : "L") + x(i) + "," + y(h.temperature)).join(" ");
  const band = hasBand ? [...hours.map((h, i) => [x(i), y(h.high!)]),
    ...hours.map((h, i) => [x(i), y(h.low!)]).reverse()].map(p => p.join(",")).join(" ") : "";
  return <>
    <div className={styles.plot}>
      <svg viewBox="0 0 300 82" preserveAspectRatio="none" aria-hidden="true">
        {[18, 46, 74].map(v => <line key={v} x1="0" x2="300" y1={v} y2={v} className={styles.gridLine} />)}
        {band && <polygon points={band} className={styles.band} />}
        <path d={line} className={styles.line} />
        <line x1={x(selected)} x2={x(selected)} y1="0" y2="82" className={styles.marker} />
        {hours[selected].temperature !== null && <circle cx={x(selected)} cy={y(hours[selected].temperature)} r="3" className={styles.dot} />}
      </svg>
      {marks.map(i => {
        const temp = hours[i].temperature;
        return temp === null ? null : <span aria-hidden="true" key={i} className={styles.degree}
          style={{ ...position(i), top: (y(temp) - 17) / 82 * 100 + "%" }}>{measure(temp, "°")}</span>;
      })}
      <input type="range" min={0} max={hours.length - 1} step={1} value={selected} aria-label="Hora da previsão"
        aria-valuetext={label(selected) + ", " + measure(hours[selected].temperature, " graus") + ", chuva " + measure(hours[selected].rain, "%") + ", precipitação " + volume(hours[selected].precipitationMm)}
        onChange={e => select(Number(e.target.value))}
        onPointerMove={e => {
          if (e.pointerType !== "mouse" || e.buttons) return;
          const rect = e.currentTarget.getBoundingClientRect();
          select(Math.max(0, Math.min(hours.length - 1, Math.round((e.clientX - rect.left) / rect.width * (hours.length - 1)))));
        }} />
    </div>
    <div className={styles.ticks}>{marks.map(i => <span key={i} style={position(i)}>{label(i)}</span>)}</div>
    <div className={styles.rainRow} aria-label="Chance de chuva nos horários marcados">{marks.map(i =>
      <span key={i} style={position(i)} title={"Chuva às " + label(i)}><CloudRain size={12} />{measure(hours[i].rain, "%")}</span>)}</div>
    {hasBand && <p className={styles.note}>Faixa sombreada · 80% centrais dos cenários de temperatura</p>}
  </>;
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
    setError(""); setBusy(true);
    try {
      const result = await weatherRequest<{ text: string }>("interpret", { method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      if (!controller.signal.aborted) setText(result.text);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Leitura indisponível.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return <section className={styles.section}>
    <h3>Leitura do Sol</h3>
    {text ? <p className={styles.summary}>{text}</p> :
      <button type="button" className={styles.interpret} disabled={busy} onClick={() => void interpret()}>
        <Sparkles size={15} />{busy ? "Interpretando…" : "Interpretar previsão"}
      </button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function ForecastView({ forecast, observation, images }: {
  forecast: WeatherForecast; observation: WeatherObservation | null; images: Record<string,string>;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const { timezone, current, hours, days } = forecast;
  const selected = index ?? 0;
  const hour = hours[selected];
  const sky = index === null ? current : hour;
  const condition = weatherCondition(sky.code);
  const wet = ["Chuva", "Pancadas de chuva", "Trovoadas", "Garoa"].includes(condition);
  const cloudy = wet || ["Nublado", "Parcialmente nublado", "Nevoeiro", "Neve"].includes(condition);
  const clock = (t: number) => weatherTime(t, timezone, { hour: "2-digit", minute: "2-digit" });
  const observed = index === null ? observation : null;
  const image = images[sceneVariant(sky) ?? ""];
  return <>
    <div className={styles.scene} data-regional={!!image} data-night={sky.isDay === false} data-cloudy={cloudy} data-wet={wet}>
      <div aria-hidden="true" className={styles.landscape} style={image ? { backgroundImage: "url(" + apiUrl("/api/weather/scenes/" + encodeURIComponent(image)) + ")" } : undefined} />
      {cloudy && !image && <div aria-hidden="true" className={styles.clouds} />}
      {wet && !image && <div aria-hidden="true" className={styles.rain} />}
      <div className={styles.sceneText}>
        <span>{index === null ? "Agora" : weatherTime(sky.time, timezone, { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span>
        <strong>{observed ? decimals.format(observed.temperature) + "°" : measure(sky.temperature, "°")}</strong>
        {index === null && <small>{observed
          ? "Estação " + observed.station + " · " + decimals.format(observed.distanceKm) + " km · " + clock(observed.time)
          : "Estimativa Open-Meteo · " + clock(current.time)}</small>}
        <span>{condition}</span>
      </div>
      {index !== null && <button className={styles.now} onClick={() => setIndex(null)}>Voltar a agora</button>}
    </div>
    <section className={styles.section}>
      <h3>Próximas 24 horas</h3>
      <div className={styles.readout}><strong>{clock(hour.time)} · {measure(hour.temperature, "°")}</strong>
        <span><CloudRain size={15} /> {clock(hour.time - 3600)}–{clock(hour.time)} · {measure(hour.rain, "%")} de chance · {volume(hour.precipitationMm)} previstos</span><span><Wind size={15} /> Vento {measure(hour.wind, " km/h")}</span></div>
      <TemperatureChart hours={hours} timezone={timezone} selected={selected} select={setIndex} />
      <p className={styles.note}>Temperatura · {forecast.temperatureSource}{forecast.temperatureSource === "WeatherNext 3" ? " via Open-Meteo" : " (alternativa ao WeatherNext)"}<br />Chuva e vento · Open-Meteo</p>
    </section>
    <Interpretation id={forecast.id} />
    <section className={styles.section}>
      <h3>Próximos 7 dias</h3>
      <ul className={styles.days}>{days.map(d => <li key={d.time}>
        <div><strong>{weatherTime(d.time, timezone, { weekday: "short", day: "numeric", month: "short" })}</strong>
          <small>{weatherCondition(d.code)}</small></div>
        <span aria-label={"Mínima " + measure(d.min, " graus") + ", máxima " + measure(d.max, " graus")}>{measure(d.min, "°")} / <b>{measure(d.max, "°")}</b></span>
        <span className={styles.dayRain} title="Chance máxima e precipitação total prevista no dia">
          <span><CloudRain size={14} /> {measure(d.rain, "%")}</span><small>{volume(d.precipitationMm)}</small>
        </span>
      </li>)}</ul>
    </section>
    <footer className={styles.note}>Céu estimado às {clock(current.time)} · {timezone}<br />
      {observation && <>Temperatura observada · <a href="https://redehidrometeorologica.defesacivil.rs.gov.br/" target="_blank" rel="noreferrer">Defesa Civil RS</a><br /></>}
      {image && <>Paisagem regional ilustrativa · acervo do Gaúcho<br /></>}
      Céu e previsão da semana · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · <a href="https://developers.google.com/weathernext/guides/models" target="_blank" rel="noreferrer">Google DeepMind</a>
    </footer>
  </>;
}

