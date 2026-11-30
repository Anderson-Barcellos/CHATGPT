import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile(new URL("../app/icon.svg", import.meta.url));

function renderIcon(size) {
  return sharp(svg).resize(size, size).png().toBuffer();
}

for (const size of [192, 512]) {
  const file = new URL(`../public/icons/icon-${size}.png`, import.meta.url);
  await writeFile(file, await renderIcon(size));
}

// ICO directory and entry for a single 32-bit PNG image.
const size = 32;
const png = await renderIcon(size);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // Icon file
header.writeUInt16LE(1, 4); // One image
header[6] = size;
header[7] = size;
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(header.length, 18);
await writeFile(
  new URL("../app/favicon.ico", import.meta.url),
  Buffer.concat([header, png]),
);
