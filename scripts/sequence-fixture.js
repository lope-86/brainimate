// Original, generated RGBA artwork for Files import tests; no outside assets or new dependencies.
import { mkdirSync, writeFileSync } from 'node:fs';
import { zlibSync, zipSync } from 'fflate';
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4), crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
function png(x) {
  const width = 64, height = 64, pixels = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) for (let col = 0; col < width; col++) {
    const at = y * (width * 4 + 1) + 1 + col * 4;
    pixels[at] = 50; pixels[at + 1] = 170; pixels[at + 2] = 230;
    pixels[at + 3] = (col - x) ** 2 + (y - 32) ** 2 <= 10 ** 2 ? 255 : 0;
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width); ihdr.writeUInt32BE(height,4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlibSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
const entries = {};
mkdirSync('static/examples/image-sequence', {recursive:true});
for (const [number, x] of [[1,14],[2,32],[10,50]]) {
  const name = `art${number}.png`, data = png(x);
  writeFileSync(`static/examples/image-sequence/${name}`,data);
  entries[name] = [data,{mtime:new Date('2026-01-01T00:00:00Z')}];
}
entries['README.txt'] = [new TextEncoder().encode('brainIMATE original generated test artwork.\nUnzip in iPhone Files, choose the three PNGs in Image sequence animation.\nExpected numeric order: art1.png, art2.png, art10.png. Transparent corners; ball moves left to right.\nDefault 12 artwork FPS at a 24 FPS scene: holds 2,2,2; total 6 scene frames = 0.25 seconds.\n'),{mtime:new Date('2026-01-01T00:00:00Z')}];
writeFileSync('static/examples/image-sequence.zip',zipSync(entries));
console.log('Prepared three original transparent PNGs and image-sequence.zip.');
