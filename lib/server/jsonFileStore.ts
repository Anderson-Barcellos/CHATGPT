import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const lockChains = new Map<string, Promise<void>>();

interface CachedDataFile {
  mtimeMs: number;
  size: number;
  value: unknown;
}

const globalCacheHost = globalThis as typeof globalThis & {
  __gauchoJsonFileCache?: Map<string, CachedDataFile>;
};
const fileCache = (globalCacheHost.__gauchoJsonFileCache ??= new Map<
  string,
  CachedDataFile
>());

function resolveDataFile(fileName: string): string {
  return path.join(DATA_DIR, fileName);
}

export interface WriteDataFileOptions {
  compact?: boolean;
}

async function writeFileAtomic<T>(
  filePath: string,
  value: T,
  options: WriteDataFileOptions = {}
): Promise<void> {
  const tmpPath = `${filePath}.tmp`;
  const serialized = options.compact
    ? JSON.stringify(value)
    : JSON.stringify(value, null, 2);
  await fs.writeFile(tmpPath, serialized, "utf-8");
  await fs.rename(tmpPath, filePath);
  try {
    const stat = await fs.stat(filePath);
    fileCache.set(filePath, {
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      value,
    });
  } catch {
    fileCache.delete(filePath);
  }
}

export function invalidateDataFileCache(fileName?: string): void {
  if (!fileName) {
    fileCache.clear();
    return;
  }
  fileCache.delete(resolveDataFile(fileName));
}

async function ensureDataFile<T>(filePath: string, defaultValue: T): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(filePath);
  } catch {
    await writeFileAtomic(filePath, defaultValue);
  }
}

async function preserveCorruptFile(filePath: string): Promise<void> {
  const corruptPath = `${filePath}.corrupt-${Date.now()}`;

  try {
    await fs.rename(filePath, corruptPath);
    console.error(
      `[jsonFileStore] JSON corrompido preservado em ${corruptPath}; usando valor default.`
    );
  } catch (error) {
    console.error(
      `[jsonFileStore] JSON corrompido em ${filePath} e falha ao preservar copia:`,
      error
    );
  }
}

export async function readDataFile<T>(fileName: string, defaultValue: T): Promise<T> {
  const filePath = resolveDataFile(fileName);
  await ensureDataFile(filePath, defaultValue);

  const stat = await fs.stat(filePath);
  const cached = fileCache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.value as T;
  }

  const raw = await fs.readFile(filePath, "utf-8");

  try {
    const parsed = JSON.parse(raw) as T;
    fileCache.set(filePath, {
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      value: parsed,
    });
    return parsed;
  } catch {
    fileCache.delete(filePath);
    await preserveCorruptFile(filePath);
    return defaultValue;
  }
}

export async function writeDataFile<T>(
  fileName: string,
  value: T,
  options?: WriteDataFileOptions
): Promise<void> {
  const filePath = resolveDataFile(fileName);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await writeFileAtomic(filePath, value, options);
}

export async function withDataFileLock<T>(
  fileName: string,
  fn: () => Promise<T>
): Promise<T> {
  const key = resolveDataFile(fileName);
  const previous = lockChains.get(key) ?? Promise.resolve();

  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const next = previous.then(() => current);
  lockChains.set(key, next);

  await previous;

  try {
    return await fn();
  } finally {
    release();

    if (lockChains.get(key) === next) {
      lockChains.delete(key);
    }
  }
}
