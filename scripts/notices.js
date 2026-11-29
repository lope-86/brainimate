// deterministic, offline notice/source packaging from the exact installed dependencies
import { readFileSync, readdirSync, realpathSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import path from 'node:path';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const framework = ['svelte', '@sveltejs/kit', 'esm-env', 'devalue', 'clsx', 'tailwindcss'];
const fonts = Object.keys(manifest.devDependencies).filter((name) => name.startsWith('@fontsource/'));
const names = [...Object.keys(manifest.dependencies), ...framework, ...fonts].sort();
const output = 'static/licenses';
mkdirSync(output, { recursive: true });
let notices = 'brainIMATE third-party notices\n\nApplication license\n\n' + readFileSync('LICENSE', 'utf8');
const packages = [];
for (const name of names) {
  // resolve transitive runtime helpers alongside Svelte when pnpm does not hoist them
  let root;
  try { root = realpathSync(`node_modules/${name}`); }
  catch { root = realpathSync(`node_modules/.pnpm/node_modules/${name}`); }
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const files = readdirSync(root).filter((file) => /^(licen[cs]e|notice|copying)(\.|$|-)/i.test(file) && statSync(path.join(root, file)).isFile());
  const texts = files.map((file) => `${file}\n\n${readFileSync(path.join(root, file), 'utf8')}`);
  if (name === 'bezier-js' && pkg.version === '6.1.4') {
    texts.push('Upstream LICENSE.md (https://github.com/Pomax/bezierjs/blob/4e767299184ab4079dc8d7c970020103db14f431/LICENSE.md)\n\n' + readFileSync('scripts/licenses/bezier-js-6.1.4-LICENSE.txt', 'utf8'));
  }
  if (!texts.length) throw new Error(`Missing full license: ${name}@${pkg.version}`);
  notices += `\n\n${'='.repeat(72)}\n${name}@${pkg.version} — ${pkg.license}\n${JSON.stringify(pkg.repository ?? pkg.homepage ?? '')}\n\n${texts.join('\n\n')}`;
  packages.push({ name, version: pkg.version, license: pkg.license });
  if (fonts.includes(name)) writeFileSync(`${output}/${name.split('/')[1]}-OFL.txt`, texts.join('\n\n'));
}
writeFileSync(`${output}/THIRD_PARTY_NOTICES.txt`, notices);
writeFileSync(`${output}/brainimate-MIT.txt`, readFileSync('LICENSE'));
writeFileSync(`${output}/packages.json`, JSON.stringify(packages, null, 2) + '\n');

// ship the complete matching covered source, not just a link to a moving upstream branch
const root = realpathSync('node_modules/mediabunny');
const pkg = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'));
const source = {};
function add(dir) {
  for (const entry of readdirSync(path.join(root, dir)).sort()) {
    const file = path.posix.join(dir, entry);
    if (statSync(path.join(root, file)).isDirectory()) add(file);
    else source[`mediabunny-${pkg.version}/${file}`] = [new Uint8Array(readFileSync(path.join(root, file))), { mtime: new Date('2026-01-01T00:00:00Z') }];
  }
}
add('src');
for (const file of ['LICENSE', 'package.json', 'README.md']) source[`mediabunny-${pkg.version}/${file}`] = [new Uint8Array(readFileSync(path.join(root, file))), { mtime: new Date('2026-01-01T00:00:00Z') }];
const archive = zipSync(source, { level: 9 });
const archiveName = `mediabunny-${pkg.version}-source.zip`;
writeFileSync(`${output}/${archiveName}`, archive);
const digest = createHash('sha256').update(archive).digest('hex');
writeFileSync(`${output}/SOURCE.txt`, `Mediabunny ${pkg.version}, MPL-2.0\n\nThe video exporter includes unmodified Mediabunny covered source. The complete matching\nTypeScript source, package metadata, README, and MPL-2.0 license accompany this build:\n${archiveName}\nSHA-256: ${digest}\n\nSource may be used, modified and distributed under MPL-2.0; see LICENSE inside the archive\nand THIRD_PARTY_NOTICES.txt. These files are served locally with the app, without an\naccount or charge. Separate brainIMATE application files retain their MIT license.\nUpstream: https://github.com/Vanilagy/mediabunny\n\nGenerated offline by scripts/notices.js from the installed, locked package.\n`);
writeFileSync(`${output}/index.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>brainIMATE licenses</title><body><h1>brainIMATE licenses and source</h1><p>All notices and source below accompany this build and can be downloaded without an account.</p><ul><li><a href="brainimate-MIT.txt">Application MIT license</a></li><li><a href="THIRD_PARTY_NOTICES.txt">Full third-party and font notices</a></li><li><a href="packages.json">Package versions and licenses</a></li><li><a href="SOURCE.txt">Mediabunny MPL source availability</a></li><li><a href="${archiveName}">Matching Mediabunny ${pkg.version} source and license</a></li></ul><p>The third-party notice file includes all six bundled font families and their full SIL Open Font License texts, copyright and Reserved Font Name notices.</p></body></html>\n`);
console.log(`Packaged ${packages.length} package notices, six font licenses, and ${archiveName} (${archive.length} bytes).`);
