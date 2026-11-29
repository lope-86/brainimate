/// <reference types="vitest/config" />
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import packagedNotices from './static/licenses/packages.json';

// fail a release build if a shipped package is absent from its accompanying notices
function noticeCoverage(): Plugin {
  return {
    name: 'brainimate-license-coverage',
    apply: 'build',
    generateBundle(_options, bundle) {
      // adapter-static distributes the client bundle, not the temporary SSR build
      if (_options.dir?.endsWith('/server')) return;
      const covered: { name: string; version: string }[] = packagedNotices;
      const shipped = new Map<string, { name: string; version: string }>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of Object.keys(chunk.modules)) {
          if (!id.includes('/node_modules/')) continue;
          // pnpm embeds the resolved package identity in every real module path
          const match = id.replace(/\\/g, '/').match(/\/\.pnpm\/((?:@[^/@+]+\+)?[^/@]+)@([^/_]+)[^/]*\/node_modules\//);
          if (!match) this.error(`Cannot identify shipped package for licensing: ${id}`);
          const pkg = { name: match[1].replace('+', '/'), version: match[2] };
          if (!covered.some((c) => c.name === pkg.name && c.version === pkg.version)) this.error(`No release notice for ${pkg.name}@${pkg.version}`);
          shipped.set(`${pkg.name}@${pkg.version}`, { name: pkg.name, version: pkg.version });
        }
      }
      this.emitFile({ type: 'asset', fileName: 'licenses/bundled-packages.json', source: JSON.stringify([...shipped.values()].sort((a, b) => a.name.localeCompare(b.name)), null, 2) });
    }
  };
}

export default defineConfig({
  plugins: [tailwindcss(), sveltekit(), noticeCoverage()],
  worker: {
    format: 'es'
  },
  build: {
    // the editor is one chunk of about 600 kB, paper, opentype.js and mediabunny load when first used
    chunkSizeWarningLimit: 650
  },
  // paper only loads on the first boolean and opentype.js with the first text, found that late
  // vite would reload the page in dev
  optimizeDeps: {
    include: ['paper/dist/paper-core', 'opentype.js']
  },
  server: {
    watch: {
      // projects and exports kept next to the checkout must not trigger reloads
      ignored: ['**/*.brainimate', '**/*.gif', '**/*.mp4', '**/*.webm', '**/*.png']
    }
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node'
  }
});
