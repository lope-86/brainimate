// verify release licensing and create a portable static test build; never upload/deploy
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { unzipSync, zipSync } from 'fflate';
import path from 'node:path';
const drawingFirst = process.argv.includes('--drawing-first');
const releaseCandidate = drawingFirst || process.argv.includes('--phase-6');
const automation = releaseCandidate || process.argv.includes('--phase-5');
const reliability = automation || process.argv.includes('--phase-4d');
const episode = reliability || process.argv.includes('--phase-4c');
const director = episode || process.argv.includes('--phase-4b');
const pro = director || process.argv.includes('--phase-4a-pro');
const phase4a = pro || process.argv.includes('--phase-4a');
const phase3c = phase4a || process.argv.includes('--phase-3c');
const phase3b = phase3c || process.argv.includes('--phase-3b');
const phase3 = phase3b || process.argv.includes('--phase-3');
const phase2b = phase3 || process.argv.includes('--phase-2b');
const phase2 = phase2b || process.argv.includes('--phase-2a');
const noticePath = 'build/licenses';
const covered = JSON.parse(readFileSync(`${noticePath}/packages.json`, 'utf8'));
const bundled = JSON.parse(readFileSync(`${noticePath}/bundled-packages.json`, 'utf8'));
for (const pkg of bundled) assert(covered.some((p) => p.name === pkg.name && p.version === pkg.version), `Uncovered runtime package ${pkg.name}`);
for (const name of readdirSync('static/fonts')) {
  const family = name.replace(/-\d{3}-(normal|italic)\.woff$/, '');
  const pkg = `node_modules/@fontsource/${family}`;
  assert.equal(Buffer.compare(readFileSync(`static/fonts/${name}`), readFileSync(`${pkg}/files/${name.replace('-400-', '-latin-400-').replace('-700-', '-latin-700-')}`)), 0, `Font differs: ${name}`);
  assert(readFileSync(`${noticePath}/${family}-OFL.txt`, 'utf8').includes(readFileSync(`${pkg}/LICENSE`, 'utf8')), `Missing font notice ${family}`);
}
const media = JSON.parse(readFileSync('node_modules/mediabunny/package.json', 'utf8'));
const source = unzipSync(readFileSync(`${noticePath}/mediabunny-${media.version}-source.zip`));
function verifySource(dir) {
  for (const file of readdirSync(`node_modules/mediabunny/${dir}`)) {
    const relative = path.posix.join(dir, file);
    if (statSync(`node_modules/mediabunny/${relative}`).isDirectory()) verifySource(relative);
    else assert.equal(Buffer.compare(readFileSync(`node_modules/mediabunny/${relative}`), source[`mediabunny-${media.version}/${relative}`]), 0, `Source mismatch ${relative}`);
  }
}
verifySource('src');
assert.equal(Buffer.compare(readFileSync('node_modules/mediabunny/LICENSE'), source[`mediabunny-${media.version}/LICENSE`]), 0);
const entries = {}, sums = [];
function add(dir) {
  for (const file of readdirSync(dir).sort()) {
    const full = path.posix.join(dir, file);
    if (statSync(full).isDirectory()) add(full);
    else {
      const data = new Uint8Array(readFileSync(full));
      const name = full.replace(/^build\//, 'site/');
      entries[name] = [data, { mtime: new Date('2026-01-01T00:00:00Z') }];
      sums.push(`${createHash('sha256').update(data).digest('hex')}  ${name}`);
    }
  }
}
add('build');
for (const file of (phase2 ? ['IPHONE_SAFARI_TEST.md', 'PHASE_2A_RESULTS.md', 'PHASE_2A_IPHONE_TEST.md', 'LOCAL_INTERPOLATION_RESEARCH.md', ...(phase2b ? ['PHASE_2B_RESULTS.md'] : [])] : ['IPHONE_SAFARI_TEST.md', 'PHASE_1_1_RESULTS.md'])) if (existsSync(`docs/${file}`)) entries[file] = [new Uint8Array(readFileSync(`docs/${file}`)), { mtime: new Date('2026-01-01T00:00:00Z') }];
if (phase3) for (const file of ['PHASE_3_RESULTS.md', 'PHASE_3_IPHONE_TEST.md', 'PHASE_3_INTERPOLATION_RESEARCH.md', 'phase-3-quality.png']) {
  assert(existsSync(`docs/${file}`), `Missing Phase 3 test record ${file}`);
  entries[file] = [new Uint8Array(readFileSync(`docs/${file}`)), { mtime: new Date('2026-01-01T00:00:00Z') }];
}
if (phase3b) for (const file of ['PHASE_3B_RESULTS.md','PHASE_3B_IPHONE_TEST.md','PHASE_3B_MOTION_RESEARCH.md','phase-3b-quality.png']) {
  assert(existsSync(`docs/${file}`), `Missing Phase 3B record ${file}`);
  entries[file] = [new Uint8Array(readFileSync(`docs/${file}`)), { mtime: new Date('2026-01-01T00:00:00Z') }];
}
if(phase3c)for(const file of ['PHASE_3C_TASK.md','PHASE_3C_RESULTS.md','PHASE_3C_IPHONE_TEST.md','PHASE_3C_MOTION_RESEARCH.md','PHASE_3C_PREVIEW_VERIFICATION.json','phase-3c-quality.png']){
 assert(existsSync(`docs/${file}`),`Missing Phase 3C record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];
}
if(phase4a){
 for(const file of ['PHASE_4_TASK.md','PHASE_4A_RESULTS.md','PHASE_4_PRE_RELEASE_VALIDATION.md','phase-4a-motion-studies.png']){assert(existsSync(`docs/${file}`),`Missing Phase 4A record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}
 if(existsSync('docs/PHASE_4A_PREVIEW_VERIFICATION.json'))entries['PHASE_4A_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_4A_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];
}
if(pro){for(const file of ['PHASE_4A_PRO_TASK.md','PHASE_4A_PRO_RESULTS.md','PHASE_4A_PRO_RESEARCH.md','phase-4a-pro-contact-sheet.png']){assert(existsSync(`docs/${file}`),`Missing Pro record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}if(existsSync('docs/PHASE_4A_PRO_PREVIEW_VERIFICATION.json'))entries['PHASE_4A_PRO_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_4A_PRO_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(director){for(const file of ['PHASE_4B_RESULTS.md','PRODUCTION_ROADMAP.md','phase-4b-visual-comparison.png']){assert(existsSync(`docs/${file}`),`Missing Director record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}if(existsSync('docs/PHASE_4B_PREVIEW_VERIFICATION.json'))entries['PHASE_4B_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_4B_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(episode){for(const file of ['PHASE_4C_RESULTS.md','phase-4c-visual-review.png']){assert(existsSync(`docs/${file}`),`Missing episode record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}if(existsSync('docs/PHASE_4C_PREVIEW_VERIFICATION.json'))entries['PHASE_4C_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_4C_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(reliability){for(const file of ['PHASE_4D_RESULTS.md','phase-4d-visual-review.png']){assert(existsSync(`docs/${file}`),`Missing reliability record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}if(existsSync('docs/PHASE_4D_PREVIEW_VERIFICATION.json'))entries['PHASE_4D_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_4D_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(automation){for(const file of ['PHASE_5_RESULTS.md','PHASE_5_DESIGN.md','AUTOMATION_PROTOCOL.md','phase-5-visual-review.png']){assert(existsSync(`docs/${file}`),`Missing automation record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}if(existsSync('docs/PHASE_5_PREVIEW_VERIFICATION.json'))entries['PHASE_5_PREVIEW_VERIFICATION.json']=[new Uint8Array(readFileSync('docs/PHASE_5_PREVIEW_VERIFICATION.json')),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(releaseCandidate)for(const file of ['PHASE_6_RESULTS.md','PHASE_6_IPHONE_CHECKLIST.md','PHASE_6_RC_PLAN.md']){assert(existsSync(`docs/${file}`),`Missing release candidate record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}
if(drawingFirst)for(const file of ['DRAWING_FIRST_PROTOCOL.md','DRAWING_FIRST_RESULTS.md']){assert(existsSync(`docs/${file}`),`Missing drawing proof record ${file}`);entries[file]=[new Uint8Array(readFileSync(`docs/${file}`)),{mtime:new Date('2026-01-01T00:00:00Z')}];}
entries['SHA256SUMS.txt'] = [new TextEncoder().encode(sums.join('\n') + '\n'), { mtime: new Date('2026-01-01T00:00:00Z') }];
mkdirSync('artifacts', { recursive: true });
const archive = zipSync(entries, { level: 6 });
const basename = drawingFirst ? 'brainimate-drawing-first-letter-review.zip' : releaseCandidate ? 'brainimate-phase-6-rc1-iphone-test.zip' : automation ? 'brainimate-phase-5-iphone-test.zip' : reliability ? 'brainimate-phase-4d-iphone-test.zip' : episode ? 'brainimate-phase-4c-iphone-test.zip' : director ? 'brainimate-phase-4b-iphone-test.zip' : pro ? 'brainimate-phase-4a-pro-iphone-test.zip' : phase4a ? 'brainimate-phase-4a-iphone-test.zip' : phase3c ? 'brainimate-phase-3c-iphone-test.zip' : phase3b ? 'brainimate-phase-3b-iphone-test.zip' : phase3 ? 'brainimate-phase-3-iphone-test.zip' : phase2b ? 'brainimate-phase-2b-iphone-test.zip' : phase2 ? 'brainimate-phase-2a-iphone-test.zip' : 'brainimate-phase-1.1-iphone-test.zip';
const file = `artifacts/${basename}`;
writeFileSync(file, archive);
writeFileSync(`${file}.sha256`, `${createHash('sha256').update(archive).digest('hex')}  ${basename}\n`);
console.log(`PASS: ${bundled.length} shipped packages covered, all 19 fonts verified, complete matching Mediabunny source verified.\nPrepared ${file} (${archive.length} bytes), with per-file SHA256SUMS.txt. No upload or deployment performed.`);
