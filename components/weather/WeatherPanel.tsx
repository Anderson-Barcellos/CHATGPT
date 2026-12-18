"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  LocateFixed,
  RotateCw,
  Search,
  Star,
  X,
} from "lucide-react";
import { weatherRequest } from "./request";
import type {
  WeatherForecast,
  WeatherObservation,
  WeatherPlace,
} from "@/lib/weather";
import { useWeatherScenes } from "./useWeatherScenes";
import { ForecastView } from "./ForecastView";
import styles from "./weather.module.css";

const STORAGE_KEY = "gaucho-weather:places:v1";
const MAX_FAVORITES = 5;

type ActivePlace = Omit<WeatherPlace, "label"> & { label: string | null };

interface StoredWeatherPrefs {
  lastPlace?: WeatherPlace | null;
  favorites?: WeatherPlace[];
}

function readStoredPrefs(): StoredWeatherPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredWeatherPrefs;
    return {
      lastPlace: parsed.lastPlace ?? null,
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.slice(0, MAX_FAVORITES)
        : [],
    };
  } catch {
    return {};
  }
}

function writeStoredPrefs(prefs: StoredWeatherPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota
  }
}

function samePlace(a: ActivePlace | null, b: WeatherPlace): boolean {
  if (!a || !a.label) return false;
  return (
    Math.abs(a.lat - b.lat) < 0.02 &&
    Math.abs(a.lon - b.lon) < 0.02 &&
    a.label === b.label
  );
}

function shortCityName(label: string): string {
  return label.split(",")[0]?.trim() || label;
}

function CitySearch({
  choose,
  onFocus,
}: {
  choose: (p: WeatherPlace) => void;
  onFocus: () => void;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const results = useQuery({
    queryKey: ["weather-city", search],
    queryFn: ({ signal }) =>
      weatherRequest<{ places: WeatherPlace[] }>(
        "locations?q=" + encodeURIComponent(search),
        { signal }
      ),
    enabled: search.length >= 2,
    retry: false,
    staleTime: 300_000,
  });
  return (
    <div>
      <form
        className={styles.search}
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim() === search) void results.refetch();
          else setSearch(query.trim());
        }}
      >
        <input
          type="search"
          aria-label="Buscar cidade"
          placeholder="Buscar cidade"
          minLength={2}
          maxLength={100}
          required
          value={query}
          onFocus={onFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearch("");
          }}
        />
        <button
          type="submit"
          disabled={query.trim().length < 2}
          aria-label="Buscar"
        >
          <Search size={17} />
        </button>
      </form>
      {search && results.isFetching && <p role="status">Buscando cidades…</p>}
      {search && results.error && <p role="alert">{results.error.message}</p>}
      {search && results.data?.places.length === 0 && (
        <p role="status">Nenhuma cidade encontrada.</p>
      )}
      {search && (
        <ul className={styles.places}>
          {results.data?.places.map((p) => (
            <li key={p.label + p.lat + "," + p.lon}>
              <button type="button" onClick={() => choose(p)}>
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function WeatherPanel() {
  const [place, setPlace] = useState<ActivePlace | null>(null);
  const [favorites, setFavorites] = useState<WeatherPlace[]>([]);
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
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (token !== locationRequest.current) return;
        setPlace({
          label: null,
          lat: +coords.latitude.toFixed(2),
          lon: +coords.longitude.toFixed(2),
        });
        setEditing(false);
        setMessage("");
        const current = readStoredPrefs();
        writeStoredPrefs({ ...current, lastPlace: null });
      },
      failed,
      { timeout: 8000, maximumAge: 300_000, enableHighAccuracy: false }
    );
  }, []);

  useEffect(() => {
    const prefs = readStoredPrefs();
    const timer = setTimeout(() => {
      if (prefs.favorites?.length) {
        setFavorites(prefs.favorites);
      }
      if (prefs.lastPlace) {
        setPlace(prefs.lastPlace);
        setMessage("");
      } else {
        locate();
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      locationRequest.current = null;
    };
  }, [locate]);

  const choosePlace = useCallback((next: WeatherPlace) => {
    locationRequest.current = null;
    setPlace(next);
    setMessage("");
    setEditing(false);
    const current = readStoredPrefs();
    writeStoredPrefs({ ...current, lastPlace: next });
  }, []);

  const gps = place?.label === null ? place : null;
  const locality = useQuery({
    queryKey: ["weather-locality", gps?.lat, gps?.lon],
    enabled: !!gps,
    queryFn: ({ signal }) =>
      weatherRequest<{ label: string | null }>(
        "locality?lat=" + gps!.lat + "&lon=" + gps!.lon,
        { signal }
      ),
    staleTime: 86_400_000,
    retry: 1,
    retryDelay: 1250,
  });

  const label =
    place?.label ??
    (gps ? locality.data?.label ?? "Minha localização" : "Escolher local");

  const currentFavoriteTarget = useMemo<WeatherPlace | null>(
    () =>
      place
        ? {
            label: place.label ?? locality.data?.label ?? "",
            lat: place.lat,
            lon: place.lon,
          }
        : null,
    [place, locality.data?.label]
  );
  const canFavorite = Boolean(
    currentFavoriteTarget && currentFavoriteTarget.label.length > 0
  );
  const isFavorited = Boolean(
    currentFavoriteTarget &&
      favorites.some((fav) => samePlace(currentFavoriteTarget, fav))
  );

  const toggleFavorite = useCallback(() => {
    if (!currentFavoriteTarget || !currentFavoriteTarget.label) return;
    setFavorites((prev) => {
      const exists = prev.some((fav) => samePlace(currentFavoriteTarget, fav));
      const next = exists
        ? prev.filter((fav) => !samePlace(currentFavoriteTarget, fav))
        : [currentFavoriteTarget, ...prev].slice(0, MAX_FAVORITES);
      const current = readStoredPrefs();
      writeStoredPrefs({ ...current, favorites: next });
      return next;
    });
  }, [currentFavoriteTarget]);

  const removeFavorite = useCallback((target: WeatherPlace) => {
    setFavorites((prev) => {
      const next = prev.filter((fav) => !samePlace(target, fav));
      const current = readStoredPrefs();
      writeStoredPrefs({ ...current, favorites: next });
      return next;
    });
  }, []);

  const query = useQuery({
    queryKey: ["weather-forecast", place?.lat, place?.lon],
    enabled: !!place,
    queryFn: ({ signal }) =>
      weatherRequest<WeatherForecast>(
        "forecast?lat=" + place!.lat + "&lon=" + place!.lon,
        { signal }
      ),
    staleTime: 600_000,
    refetchInterval: 900_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const station = useQuery({
    queryKey: ["weather-observation", place?.lat, place?.lon],
    enabled: !!place,
    queryFn: ({ signal }) =>
      weatherRequest<{ observation: WeatherObservation | null }>(
        "observation?lat=" + place!.lat + "&lon=" + place!.lon,
        { signal }
      ),
    staleTime: 300_000,
    refetchInterval: 300_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const scenes = useWeatherScenes(place, query.data);

  return (
    <section aria-label="Previsão do tempo" className={styles.panel}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.city}
          aria-expanded={editing || !place}
          onClick={() => {
            locationRequest.current = null;
            setMessage("");
            setEditing(!editing);
          }}
        >
          {label} <ChevronDown size={16} />
        </button>
        {canFavorite && (
          <button
            type="button"
            className={styles.icon}
            data-favorited={isFavorited}
            aria-label={
              isFavorited
                ? "Remover cidade dos favoritos"
                : "Salvar cidade nos favoritos"
            }
            title={
              isFavorited
                ? "Remover dos favoritos"
                : "Salvar nos favoritos"
            }
            onClick={toggleFavorite}
          >
            <Star size={16} fill={isFavorited ? "currentColor" : "none"} />
          </button>
        )}
        <button
          type="button"
          className={styles.icon}
          aria-label="Usar minha localização"
          title="Usar minha localização"
          onClick={locate}
        >
          <LocateFixed size={17} />
        </button>
        {place && (
          <button
            type="button"
            className={styles.icon}
            aria-label="Atualizar previsão"
            title="Atualizar previsão"
            disabled={query.isFetching || station.isFetching}
            onClick={() => {
              void query.refetch();
              void station.refetch();
            }}
          >
            <RotateCw size={16} />
          </button>
        )}
      </header>

      {favorites.length > 0 && (
        <div className={styles.favBar} aria-label="Locais rápidos">
          <button
            type="button"
            className={styles.favPill}
            data-active={place?.label === null}
            onClick={locate}
          >
            <LocateFixed size={12} /> GPS
          </button>
          {favorites.map((fav) => {
            const active = samePlace(place, fav);
            return (
              <span
                key={fav.label + fav.lat + "," + fav.lon}
                className={styles.favPillWrap}
                data-active={active}
              >
                <button
                  type="button"
                  className={styles.favPillMain}
                  onClick={() => choosePlace(fav)}
                >
                  {shortCityName(fav.label)}
                </button>
                <button
                  type="button"
                  className={styles.favPillRemove}
                  aria-label={`Remover ${shortCityName(fav.label)} dos favoritos`}
                  onClick={() => removeFavorite(fav)}
                >
                  <X size={11} />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {message && (
        <p role="status" className={styles.note}>
          {message}
        </p>
      )}
      {(editing || !place) && (
        <CitySearch
          onFocus={() => {
            locationRequest.current = null;
            setMessage("");
          }}
          choose={choosePlace}
        />
      )}
      {place && query.isPending && (
        <p role="status">Consultando a previsão…</p>
      )}
      {(query.fetchStatus === "paused" || station.fetchStatus === "paused") && (
        <p role="status">Sem conexão para atualizar os dados do tempo.</p>
      )}
      {query.error && (
        <p role="alert">
          {query.data
            ? "Falha ao atualizar. Exibindo a última previsão disponível."
            : query.error.message}
        </p>
      )}
      {station.error && (
        <p role="status">
          {station.data?.observation
            ? "Falha ao atualizar a estação. Exibindo a última medição disponível."
            : "Estação indisponível. Temperatura estimada pelo Open-Meteo."}
        </p>
      )}
      {query.data && (
        <ForecastView
          key={query.data.id}
          forecast={query.data}
          observation={station.data?.observation ?? null}
          images={scenes.images}
          versions={scenes.versions}
          canRegenerate={scenes.canRegenerate}
          regenerating={scenes.regenerating}
          regenError={scenes.regenError}
          onRegenerateScene={() => void scenes.regenerateCurrent()}
        />
      )}
      {gps && locality.data?.label && (
        <p className={styles.note}>
          Localização ·{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap
          </a>
        </p>
      )}
    </section>
  );
}
