// Cutest Cat Picture Showdown — entry for make.fun
// Competition: u-mfnakmal-cutest-cat-picture-showdown-f9f5e429
//
// The program copies the cat picture stored next to it (cat.jpg) to
// /output/entry.png. The picture shows a small cream-ginger kitten,
// wedged into a cardboard box that is slightly too small for it,
// caught mid-yawn with one paw draped over the edge, in warm
// morning light. Copying the file keeps every run identical and
// needs no network: the same bytes are written each time.
// The picture is a JPEG, 1024 by 1024 pixels, 146858 bytes, which
// fits the gate (a complete PNG or JPEG, no more than 1 MiB and
// no side longer than 1024 pixels).
// Needs Node 22 and the standard library only.
// When not grading, MAKEFUN_OUTPUT_DIR replaces /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 1024 * 1024;
const MAX_SIDE_PX = 1024;
const outDir = process.env["MAKEFUN_OUTPUT_DIR"] ?? "/output";
const target = join(outDir, "entry.png");

const bytes = readFileSync(new URL("./cat.jpg", import.meta.url));

type Dims = { width: number; height: number };

function readPngDims(buf: Buffer): Dims | null {
  if (buf.length < 24) return null; // too short for a PNG header
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null; // not a PNG
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJpegDims(buf: Buffer): Dims | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null; // not a JPEG
  let pos = 2;
  while (pos + 9 < buf.length) {
    if (buf[pos] !== 0xff) return null; // lost the marker chain
    const marker = buf[pos + 1];
    const segLen = buf.readUInt16BE(pos + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      return { width: buf.readUInt16BE(pos + 7), height: buf.readUInt16BE(pos + 5) };
    }
    pos += 2 + segLen;
  }
  return null; // no size marker found
}

const dims = readPngDims(bytes) ?? readJpegDims(bytes);
const issues: string[] = [];
if (bytes.length > MAX_BYTES) issues.push(`too big: ${bytes.length} bytes (limit ${MAX_BYTES})`);
if (dims === null) issues.push("not a readable PNG or JPEG");
else if (dims.width > MAX_SIDE_PX || dims.height > MAX_SIDE_PX) issues.push(`too large: ${dims.width}x${dims.height} (limit ${MAX_SIDE_PX}x${MAX_SIDE_PX})`);
if (issues.length > 0) {
  for (const issue of issues) console.error(`gate: ${issue}`);
  process.exit(1); // refuse an invalid entry
}

mkdirSync(outDir, { recursive: true }); // ensure the output folder exists
writeFileSync(target, bytes); // the entry image
console.log(`wrote ${target}: ${bytes.length} bytes, ${dims!.width}x${dims!.height}`);
