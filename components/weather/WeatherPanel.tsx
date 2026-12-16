"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LocateFixed, RotateCw, Search } from "lucide-react";
import { weatherRequest } from "./request";
import type { WeatherForecast, WeatherPlace } from "@/lib/weather";
import { useWeatherScenes } from "./useWeatherScenes";
import type { WeatherObservation } from "@/lib/weather";
import { ForecastView } from "./ForecastView";
import styles from "./weather.module.css";

function CitySearch({ choose, onFocus }: { choose: (p: WeatherPlace) => void; onFocus: () => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const results = useQuery({
    queryKey: ["weather-city", search],
    queryFn: ({ signal }) => weatherRequest<{ places: WeatherPlace[] }>("locations?q=" + encodeURIComponent(search), { signal }),
    enabled: search.length >= 2, retry: false, staleTime: 300_000,
  });
  return <div>
    <form className={styles.search} onSubmit={e => {
      e.preventDefault();
      if (query.trim() === search) void results.refetch();
      else setSearch(query.trim());
    }}>
      <input type="search" aria-label="Buscar cidade" placeholder="Buscar cidade" minLength={2} maxLength={100} required
        value={query} onFocus={onFocus} onChange={e => { setQuery(e.target.value); setSearch(""); }} />
      <button type="submit" disabled={query.trim().length < 2} aria-label="Buscar"><Search size={17} /></button>
    </form>
    {search && results.isFetching && <p role="status">Buscando cidades…</p>}
    {search && results.error && <p role="alert">{results.error.message}</p>}
    {search && results.data?.places.length === 0 && <p role="status">Nenhuma cidade encontrada.</p>}
    {search && <ul className={styles.places}>{results.data?.places.map(p =>
      <li key={p.label + p.lat + "," + p.lon}><button type="button" onClick={() => choose(p)}>{p.label}</button></li>)}</ul>}
  </div>;
}

export default function WeatherPanel() {
  const [place, setPlace] = useState<(Omit<WeatherPlace, "label"> & { label: string | null }) | null>(null);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("Buscando sua localização…");
  const locationRequest = useRef<symbol | null>(null);
  const locate = useCallback(() => {
    const token = Symbol();
    locationRequest.current = token;
    setMessage("Buscando sua localização…");
    const failed = () => {
      if (token !== locationRequest.current) return;
      setMessage("Localização indisponível. Busque sua cidade.");
      setEditing(true);
    };
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (token !== locationRequest.current) return;
      setPlace({ label: null, lat: +coords.latitude.toFixed(2), lon: +coords.longitude.toFixed(2) });
      setEditing(false);
      setMessage("");
    }, failed, { timeout: 8000, maximumAge: 300_000, enableHighAccuracy: false });
  }, []);
  useEffect(() => {
    const timer = setTimeout(locate, 0);
    return () => { clearTimeout(timer); locationRequest.current = null; };
  }, [locate]);
  const gps = place?.label === null ? place : null;
  const locality = useQuery({
    queryKey: ["weather-locality", gps?.lat, gps?.lon],
    enabled: !!gps,
    queryFn: ({ signal }) => weatherRequest<{ label: string | null }>("locality?lat=" + gps!.lat + "&lon=" + gps!.lon, { signal }),
    staleTime: 86_400_000, retry: 1, retryDelay: 1250,
  });
  const label = place?.label ?? (gps ? locality.data?.label ?? "Minha localização" : "Escolher local");
  const query = useQuery({
    queryKey: ["weather-forecast", place?.lat, place?.lon],
    enabled: !!place,
    queryFn: ({ signal }) => weatherRequest<WeatherForecast>("forecast?lat=" + place!.lat + "&lon=" + place!.lon, { signal }),
    staleTime: 600_000, refetchInterval: 900_000, refetchOnWindowFocus: true, retry: false,
  });
  const station = useQuery({
    queryKey: ["weather-observation", place?.lat, place?.lon], enabled: !!place,
    queryFn: ({ signal }) => weatherRequest<{ observation: WeatherObservation | null }>(
      "observation?lat=" + place!.lat + "&lon=" + place!.lon, { signal }),
    staleTime: 300_000, refetchInterval: 300_000, refetchOnWindowFocus: true, retry: false,
  });
  const images = useWeatherScenes(place, query.data);
  return <section aria-label="Previsão do tempo" className={styles.panel}>
    <header className={styles.header}>
      <button type="button" className={styles.city} aria-expanded={editing || !place} onClick={() => {
        locationRequest.current = null; setMessage(""); setEditing(!editing);
      }}>{label} <ChevronDown size={16} /></button>
      <button type="button" className={styles.icon} aria-label="Usar minha localização" title="Usar minha localização" onClick={locate}><LocateFixed size={17} /></button>
      {place && <button type="button" className={styles.icon} aria-label="Atualizar previsão" title="Atualizar previsão"
        disabled={query.isFetching || station.isFetching} onClick={() => { void query.refetch(); void station.refetch(); }}><RotateCw size={16} /></button>}
    </header>
    {message && <p role="status" className={styles.note}>{message}</p>}
    {(editing || !place) && <CitySearch onFocus={() => { locationRequest.current = null; setMessage(""); }} choose={p => {
      locationRequest.current = null; setPlace(p); setMessage(""); setEditing(false);
    }} />}
    {place && query.isPending && <p role="status">Consultando a previsão…</p>}
    {(query.fetchStatus === "paused" || station.fetchStatus === "paused") && <p role="status">Sem conexão para atualizar os dados do tempo.</p>}
    {query.error && <p role="alert">{query.data ? "Falha ao atualizar. Exibindo a última previsão disponível." : query.error.message}</p>}
    {station.error && <p role="status">{station.data?.observation
      ? "Falha ao atualizar a estação. Exibindo a última medição disponível."
      : "Estação indisponível. Temperatura estimada pelo Open-Meteo."}</p>}
    {query.data && <ForecastView key={query.data.id} forecast={query.data} observation={station.data?.observation ?? null} images={images} />}
    {gps && locality.data?.label && <p className={styles.note}>Localização · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></p>}
  </section>;
}

