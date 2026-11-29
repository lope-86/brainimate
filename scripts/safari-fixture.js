// derive a small five-second acceptance scene from the unchanged upstream bounce example
import { readFileSync, writeFileSync } from 'node:fs';
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
const files = unzipSync(readFileSync('static/examples/bounce.brainimate'));
const doc = JSON.parse(strFromU8(files['document.json']));
const length = Math.max(...doc.layers.map((layer) => layer.length));
const scale = Math.min(640 / doc.width, 360 / doc.height);
const dx = (640 - doc.width * scale) / 2, dy = (360 - doc.height * scale) / 2;
for (const layer of doc.layers) {
  layer.length = 60;
  for (const key of layer.keyframes) {
    key.frame = Math.round(key.frame * 59 / Math.max(1, length - 1));
    for (const item of key.items) {
      const [a,b,c,d,e,f] = item.transform;
      item.transform = [a*scale,b*scale,c*scale,d*scale,e*scale+dx,f*scale+dy];
    }
  }
}
doc.width = 640; doc.height = 360; doc.fps = 12; doc.name = 'Safari five-second bounce';
files['document.json'] = strToU8(JSON.stringify(doc));
writeFileSync('static/examples/safari-five-seconds.brainimate', zipSync(Object.fromEntries(Object.entries(files).map(([name, data]) => [name, [data, { mtime: new Date('2026-01-01T00:00:00Z') }]]))));
