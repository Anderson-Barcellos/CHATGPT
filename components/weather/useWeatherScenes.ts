import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  sceneVariant,
  type SceneCollection,
  type WeatherForecast,
} from "@/lib/weather";
import { weatherRequest } from "./request";

export function useWeatherScenes(
  place: { lat: number; lon: number } | null,
  forecast?: WeatherForecast
) {
  const client = useQueryClient();
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const collection = useQuery({
    queryKey: ["weather-scenes", place?.lat, place?.lon],
    enabled: !!place,
    queryFn: ({ signal }) =>
      weatherRequest<SceneCollection>(
        "scenes?lat=" + place!.lat + "&lon=" + place!.lon,
        { signal }
      ),
    staleTime: 300_000,
    retry: 1,
    retryDelay: 1300,
  });

  const { region, images, versions } = collection.data ?? {
    region: null,
    images: {},
    versions: {},
  };
  const variant = forecast && sceneVariant(forecast.current);

  const created = useQuery({
    queryKey: ["weather-scene-image", region?.id, variant],
    enabled: !!place && !!forecast && !!region && !!variant && !images[variant],
    queryFn: async () => {
      const result = await weatherRequest<{
        key: string | null;
        version?: number | null;
      }>("scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: place!.lat,
          lon: place!.lon,
          id: forecast!.id,
        }),
      });
      const key = result.key;
      if (key && variant && region) {
        client.setQueriesData<SceneCollection>(
          { queryKey: ["weather-scenes"] },
          (old) =>
            old?.region?.id === region.id
              ? {
                  ...old,
                  images: { ...old.images, [variant]: key },
                  versions: {
                    ...(old.versions ?? {}),
                    ...(result.version ? { [variant]: result.version } : {}),
                  },
                }
              : old
        );
      }
      return result;
    },
    staleTime: Infinity,
    retry: false,
  });

  const regenerateCurrent = useCallback(async () => {
    if (!place || !forecast || !region || !variant || regenerating) return;
    setRegenerating(true);
    setRegenError(null);
    try {
      const result = await weatherRequest<{
        key: string | null;
        version?: number | null;
      }>("scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: place.lat,
          lon: place.lon,
          id: forecast.id,
          force: true,
        }),
      });
      if (result.key) {
        const nextVersion = result.version ?? Date.now();
        client.setQueriesData<SceneCollection>(
          { queryKey: ["weather-scenes"] },
          (old) =>
            old?.region?.id === region.id
              ? {
                  ...old,
                  images: { ...old.images, [variant]: result.key! },
                  versions: {
                    ...(old.versions ?? {}),
                    [variant]: nextVersion,
                  },
                }
              : old
        );
      }
    } catch (err) {
      setRegenError(
        err instanceof Error ? err.message : "Não consegui regenerar a paisagem."
      );
    } finally {
      setRegenerating(false);
    }
  }, [client, forecast, place, region, regenerating, variant]);

  const mergedImages =
    variant && created.data?.key
      ? { ...images, [variant]: created.data.key }
      : images;
  const mergedVersions =
    variant && created.data?.version
      ? { ...(versions ?? {}), [variant]: created.data.version }
      : (versions ?? {});

  return {
    region,
    images: mergedImages,
    versions: mergedVersions,
    canRegenerate: Boolean(place && forecast && region && variant),
    regenerating: regenerating || created.isFetching,
    regenError,
    regenerateCurrent,
  };
}
