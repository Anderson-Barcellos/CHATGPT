import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sceneVariant, type SceneCollection, type WeatherForecast } from "@/lib/weather";
import { weatherRequest } from "./request";

export function useWeatherScenes(place: { lat: number; lon: number } | null, forecast?: WeatherForecast) {
  const client = useQueryClient();
  const collection = useQuery({
    queryKey: ["weather-scenes", place?.lat, place?.lon], enabled: !!place,
    queryFn: ({ signal }) => weatherRequest<SceneCollection>("scenes?lat=" + place!.lat + "&lon=" + place!.lon, { signal }),
    staleTime: 300_000, retry: 1, retryDelay: 1300,
  });
  const { region, images } = collection.data ?? { region: null, images: {} };
  const variant = forecast && sceneVariant(forecast.current);
  const created = useQuery({
    queryKey: ["weather-scene-image", region?.id, variant],
    enabled: !!place && !!forecast && !!region && !!variant && !images[variant],
    queryFn: async () => {
      const result = await weatherRequest<{ key: string | null }>("scenes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: place!.lat, lon: place!.lon, id: forecast!.id }),
      });
      const key = result.key;
      if (key && variant && region)
        client.setQueriesData<SceneCollection>({ queryKey: ["weather-scenes"] }, old =>
          old?.region?.id === region.id ? { ...old, images: { ...old.images, [variant]: key } } : old);
      return result;
    },
    staleTime: Infinity, retry: false,
  });
  return variant && created.data?.key ? { ...images, [variant]: created.data.key } : images;
}
