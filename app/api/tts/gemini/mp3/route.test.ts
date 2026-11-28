import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ auth: vi.fn().mockResolvedValue(null) }));
vi.mock("@/lib/server/routeAuth", () => ({ requireAppAuth: mocks.auth }));
import { POST } from "@/app/api/tts/gemini/mp3/route";

function wavTone(seconds: number): Buffer {
  const result = spawnSync("/usr/bin/ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", `sine=frequency=440:duration=${seconds}`, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", "-f", "wav", "pipe:1"]);
  if (result.status !== 0) throw new Error(String(result.stderr));
  return result.stdout;
}

const post = (body: Uint8Array) => POST(new NextRequest("http://local/api/tts/gemini/mp3", {
  method: "POST", headers: { "Content-Type": "audio/wav" }, body: new Blob([body as BlobPart]),
}));

describe("conversão da leitura Gemini para MP3", () => {
  it("exige autenticação antes de aceitar áudio", async () => {
    mocks.auth.mockResolvedValueOnce(new Response(null, { status: 401 }));
    const response = await POST(new NextRequest("http://local/api/tts/gemini/mp3", { method: "POST" }));
    expect(response.status).toBe(401);
  });

  it("recusa o que não é WAV", async () => {
    const response = await post(new TextEncoder().encode("isto não é áudio, é só um texto qualquer para preencher o corpo"));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/WAV/);
  });

  it("converte o WAV da leitura num MP3 íntegro com a mesma duração", async () => {
    const response = await post(new Uint8Array(wavTone(1.5)));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const mp3 = Buffer.from(await response.arrayBuffer());
    // Pelo pipe o ffprobe não mede a duração do MP3; o arquivo temporário dá a medida real.
    const directory = mkdtempSync(path.join(tmpdir(), "gaucho-gemini-mp3-test-"));
    const file = path.join(directory, "leitura.mp3");
    writeFileSync(file, mp3);
    const probe = spawnSync("/usr/bin/ffprobe", ["-v", "error", "-show_entries", "stream=codec_name:format=duration", "-of", "csv=p=0", file]);
    rmSync(directory, { recursive: true, force: true });
    expect(probe.status).toBe(0);
    const [codec, duration] = String(probe.stdout).trim().split(/\s+/);
    expect(codec).toBe("mp3");
    expect(Number(duration)).toBeGreaterThan(1.4);
    expect(Number(duration)).toBeLessThan(1.7);
  });
});
