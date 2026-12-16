import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { extractResponseOutput } from "@/lib/chat/responseToMessagePatch";
import { sceneVariant, weatherCondition, type SceneRegion, type SkyReading } from "@/lib/weather";
import { createOpenAIClient } from "./chatRequest";

const validKey = /^\d{6}-(clear|partly-cloudy|cloudy|fog|drizzle|rain|showers|storm|snow)-(day|night)\.webp$/;
const imageDir = path.join(process.cwd(), "data", "weather-scenes");
const pending = new Map<string, Promise<string>>();
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === "ENOENT";

export async function listScenes(region: SceneRegion) {
  const images: Record<string,string> = {};
  try {
    for (const key of await readdir(imageDir))
      if (key.startsWith(region.id + "-") && validKey.test(key))
        images[key.slice(7, -5)] = key;
  } catch (error) { if (!missing(error)) throw error; }
  return images;
}

export async function readScene(key: string) {
  if (!validKey.test(key)) return null;
  try { return await readFile(path.join(imageDir, key)); }
  catch (error) { if (missing(error)) return null; throw error; }
}

async function createScene(key: string, region: SceneRegion, sky: SkyReading) {
  // O índice é o nome determinístico do arquivo. rename só torna visível a imagem completa.
  if (await readScene(key)) return key;
  const client = createOpenAIClient();
  if (!client) throw new Error("Geração de paisagem indisponível.");
  const landscape = region.id === "430041"
    ? "Vale do Taquari, interior gaúcho: rio entre morros verdes, pequenas lavouras e ocupação dispersa nas encostas."
    : "Retrate relevo, vegetação e ocupação típicos da região, sem inventar monumentos ou marcos específicos.";
  const result = await client.responses.create({
    model: "gpt-6-luna", store: false, reasoning: { effort: "low" }, max_output_tokens: 1200,
    instructions: "Gere uma paisagem ilustrativa realista, panorâmica, horizontal. Sem texto, mapas ou logotipos. Composição principal à direita.",
    input: ["Região geográfica imediata de " + region.name + ", Brasil (IBGE " + region.id + ").", landscape, weatherCondition(sky.code), sky.isDay ? "Cena diurna." : "Cena noturna."].join(" "),
    tools: [{ type: "image_generation", model: "gpt-image-2.6-flare", quality: "low", size: "auto", output_format: "png" }],
    tool_choice: { type: "image_generation" },
  }, { timeout: 180_000, maxRetries: 0 });
  const output = extractResponseOutput(result).imageBase64;
  if (!output) throw new Error("O gerador não devolveu uma imagem.");
  const webp = await sharp(Buffer.from(output, "base64")).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  const temp = path.join(imageDir, key + "." + randomUUID() + ".tmp");
  await mkdir(imageDir, { recursive: true, mode: 0o700 });
  try {
    await writeFile(temp, webp, { mode: 0o600, flag: "wx" });
    await rename(temp, path.join(imageDir, key));
  } finally { await rm(temp, { force: true }); }
  return key;
}

export async function ensureScene(region: SceneRegion, sky: SkyReading) {
  const variant = sceneVariant(sky);
  if (!variant) return null;
  const key = region.id + "-" + variant + ".webp";
  const running = pending.get(key);
  if (running) return running;
  const task = createScene(key, region, sky).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}
