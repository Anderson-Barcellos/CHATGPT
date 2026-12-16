import { apiUrl } from "@/lib/utils";

export async function weatherRequest<T>(path: string, options: RequestInit) {
  const response = await fetch(apiUrl("/api/weather/" + path), { ...options, cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Falha ao consultar o tempo.");
  return body as T;
}
