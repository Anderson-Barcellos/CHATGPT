import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { extractResponseOutput } from "@/lib/chat/responseToMessagePatch";
import {
  sceneVariant,
  weatherCondition,
  type SceneRegion,
  type SkyReading,
} from "@/lib/weather";
import { createOpenAIClient } from "./chatRequest";

const validKey =
  /^\d{6}-(clear|partly-cloudy|cloudy|fog|drizzle|rain|showers|storm|snow)-(day|night)\.webp$/;
const imageDir = path.join(process.cwd(), "data", "weather-scenes");
const pending = new Map<string, Promise<string>>();
const missing = (error: unknown) =>
  (error as NodeJS.ErrnoException)?.code === "ENOENT";

/**
 * Descrições paisagísticas curadas por Região Geográfica Imediata (IBGE) no RS,
 * garantindo identidade territorial autêntica, composição panorâmica com respiro
 * à esquerda (área de leitura da temperatura) e riqueza atmosférica.
 */
const CURATED_LANDSCAPES: Record<string, string> = {
  "430001":
    "Orla do Lago Guaíba em Porto Alegre, águas amplas refletindo o céu, árvores frondosas e silhueta suave de morros ao fundo à direita.",
  "430002":
    "Vale dos Sinos, colinas suaves com mata atlântica subtropical, pequenas propriedades e casario discreto ao fundo.",
  "430005":
    "Litoral Norte gaúcho em Tramandaí e Osório: dunas douradas com restinga, mar do Atlântico Sul e lagoas costeiras sob céu amplo.",
  "430006":
    "Falésias basálticas e praia de Torres no Litoral Norte do RS, ondas do Atlântico Sul e vegetação costeira à direita.",
  "430008":
    "Zona Sul gaúcha próxima à Lagoa dos Patos em Pelotas: coxilhas baixas, figueiras centenárias e espelho d'água tranquilo no horizonte.",
  "430011":
    "Planalto Médio e interior gaúcho: coxilhas amplas, araucárias isoladas, lavouras em mosaico verde-dourado e horizontes abertos.",
  "430012":
    "Campanha Gaúcha em Bagé: pampa aberto de coxilhas onduladas, campos nativos dourados, cercas de pedra rústicas e capões de mato à direita.",
  "430015":
    "Fronteira Oeste gaúcha às margens do Rio Uruguai: planície ampla do pampa, mata ciliar densa e horizonte imenso.",
  "430018":
    "Depressão Central e Rebordo do Planalto em Santa Maria: morros esculpidos cobertos de mata verde emoldurando campos baixos à direita.",
  "430020":
    "Região das Missões no Noroeste gaúcho: terra roxa fértil, coxilhas onduladas, palmeiras jerivá e mata subtropical densa.",
  "430025":
    "Serra Gaúcha em Caxias do Sul: vales profundos com bosques de araucárias, parreirais em encostas e névoa leve entre os morros.",
  "430026":
    "Vale dos Vinhedos em Bento Gonçalves na Serra Gaúcha: encostas onduladas de vinhedos, ciprestes, araucárias e vales verdejantes.",
  "430027":
    "Região das Hortênsias em Gramado e Canela: mata de araucárias exuberante, vales profundos e neblina suave nos cânions serranos.",
  "430028":
    "Planalto gaúcho em Passo Fundo: ondulações amplas de campos e lavouras cortadas por capões de araucárias e mata nativa.",
  "430040":
    "Vale do Rio Pardo em Santa Cruz do Sul: morros arredondados cobertos por mata atlântica, vales férteis e pequenas propriedades rurais.",
  "430041":
    "Vale do Taquari, interior gaúcho: rio sinuoso refletindo a luz do céu entre morros verdes exuberantes, pequenas lavouras e ocupação rural discreta nas encostas à direita.",
};

function describeRegionLandscape(region: SceneRegion): string {
  if (CURATED_LANDSCAPES[region.id]) {
    return CURATED_LANDSCAPES[region.id];
  }
  if (region.id.startsWith("43")) {
    return `Interior do Rio Grande do Sul na região de ${region.name}: coxilhas ou morros verdes típicos, mata nativa subtropical com araucárias ou campos abertos e horizonte amplo.`;
  }
  return `Retrate relevo, vegetação e atmosfera típicos da região de ${region.name}, Brasil, sem inventar monumentos ou marcos urbanos específicos.`;
}

function atmosphericMood(sky: SkyReading): string {
  const cond = weatherCondition(sky.code);
  const period = sky.isDay
    ? "Luz natural diurna cinematográfica, céu aberto e profundo com rica textura de nuvens."
    : "Cena noturna atmosférica realista, céu azul-profundo estrelado ou encoberto com luar suave e luzes rurais muito sutis à distância.";

  switch (cond) {
    case "Céu limpo":
    case "Poucas nuvens":
      return `${period} Atmosfera cristalina e luz dourada natural suave.`;
    case "Parcialmente nublado":
      return `${period} Nuvens cumulus volumosas com feixes de luz atravessando o horizonte.`;
    case "Nublado":
      return `${period} Céu dramático coberto por camadas de nuvens densas com profundidade tonal.`;
    case "Nevoeiro":
      return `${period} Cerração espessa e neblina prateada envolvendo vales e árvores com mistério e profundidade.`;
    case "Garoa":
      return `${period} Chuva fina persistente, vegetação úmida e bruma baixa sobre o relevo.`;
    case "Chuva":
    case "Pancadas de chuva":
      return `${period} Cortinas de chuva visíveis no horizonte, nuvens carregadas azul-ardósia e superfícies molhadas brilhando suavemente.`;
    case "Trovoadas":
      return `${period} Nuvens cumulonimbus imponentes e dramáticas, céu carregado com contraste marcante e atmosfera elétrica de temporal.`;
    case "Neve":
      return `${period} Frio intenso de inverno sulista com geada/neve fina sobre a vegetação e ar gélido.`;
    default:
      return period;
  }
}

export async function listScenes(region: SceneRegion): Promise<{
  images: Record<string, string>;
  versions: Record<string, number>;
}> {
  const images: Record<string, string> = {};
  const versions: Record<string, number> = {};
  try {
    const entries = await readdir(imageDir);
    await Promise.all(
      entries.map(async (key) => {
        if (!key.startsWith(region.id + "-") || !validKey.test(key)) return;
        const variant = key.slice(7, -5);
        images[variant] = key;
        try {
          const info = await stat(path.join(imageDir, key));
          versions[variant] = Math.round(info.mtimeMs);
        } catch {
          // ignore
        }
      })
    );
  } catch (error) {
    if (!missing(error)) throw error;
  }
  return { images, versions };
}

export async function readScene(key: string) {
  if (!validKey.test(key)) return null;
  try {
    return await readFile(path.join(imageDir, key));
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

async function createScene(
  key: string,
  region: SceneRegion,
  sky: SkyReading,
  force = false
): Promise<{ key: string; version: number }> {
  // O índice é o nome determinístico do arquivo. rename só torna visível a imagem completa.
  if (!force) {
    const existing = await readScene(key);
    if (existing) {
      const info = await stat(path.join(imageDir, key)).catch(() => null);
      return { key, version: info ? Math.round(info.mtimeMs) : Date.now() };
    }
  }
  const client = createOpenAIClient();
  if (!client) throw new Error("Geração de paisagem indisponível.");
  const landscape = describeRegionLandscape(region);
  const mood = atmosphericMood(sky);

  const result = await client.responses.create(
    {
      model: "gpt-6-luna",
      store: false,
      reasoning: { effort: "low" },
      max_output_tokens: 1200,
      instructions:
        "Gere uma paisagem fotográfica ilustrativa de altíssima qualidade, cinematográfica, panorâmica e horizontal. Sem texto, sem números, sem mapas, sem molduras e sem logotipos. Mantenha o elemento principal da paisagem e o relevo rico na metade direita e mantenha o terço esquerdo com profundidade atmosférica mais limpa e calma para boa legibilidade de tipografia branca sobreposta.",
      input: [
        `Região geográfica imediata de ${region.name}, Brasil (IBGE ${region.id}).`,
        landscape,
        `Condição meteorológica: ${weatherCondition(sky.code)}.`,
        mood,
      ].join(" "),
      tools: [
        {
          type: "image_generation",
          model: "gpt-image-2.6-flare",
          quality: "high",
          size: "1536x1024",
          output_format: "png",
        },
      ],
      tool_choice: { type: "image_generation" },
    },
    { timeout: 180_000, maxRetries: 0 }
  );

  const output = extractResponseOutput(result).imageBase64;
  if (!output) throw new Error("O gerador não devolveu uma imagem.");

  // Crop panorâmico consistente (1440×640, proporção 2.25:1) para evitar cortes
  // arbitrários no hero em desktop normal, ampliado e mobile.
  const webp = await sharp(Buffer.from(output, "base64"))
    .resize({
      width: 1440,
      height: 640,
      fit: "cover",
      position: "right",
      withoutEnlargement: true,
    })
    .webp({ quality: 86 })
    .toBuffer();

  const temp = path.join(imageDir, key + "." + randomUUID() + ".tmp");
  await mkdir(imageDir, { recursive: true, mode: 0o700 });
  const target = path.join(imageDir, key);
  try {
    await writeFile(temp, webp, { mode: 0o600, flag: "wx" });
    await rename(temp, target);
  } finally {
    await rm(temp, { force: true });
  }
  const info = await stat(target).catch(() => null);
  return { key, version: info ? Math.round(info.mtimeMs) : Date.now() };
}

export async function ensureScene(
  region: SceneRegion,
  sky: SkyReading,
  options: { force?: boolean } = {}
): Promise<{ key: string; version: number } | null> {
  const variant = sceneVariant(sky);
  if (!variant) return null;
  const key = region.id + "-" + variant + ".webp";
  const pendingKey = options.force ? `${key}:force` : key;
  const running = pending.get(pendingKey);
  if (running) {
    const resolvedKey = await running;
    const info = await stat(path.join(imageDir, resolvedKey)).catch(() => null);
    return { key: resolvedKey, version: info ? Math.round(info.mtimeMs) : Date.now() };
  }
  let resolvedVersion = Date.now();
  const task = createScene(key, region, sky, options.force === true)
    .then((res) => {
      resolvedVersion = res.version;
      return res.key;
    })
    .finally(() => pending.delete(pendingKey));
  pending.set(pendingKey, task);
  const resolvedKey = await task;
  return { key: resolvedKey, version: resolvedVersion };
}
