/// <reference types="vitest/config" />
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { runReleaseGate } from './scripts/lib/release-gate';
import { knowledgePlugin } from './scripts/lib/knowledge-plugin';
import { publicUrl } from './src/domain/public-url';

// Keep esbuild's scratch files inside the project. On Windows a sandboxed or
// antivirus-locked system temp directory can refuse the delete that esbuild
// performs after transpiling, which fails the build after a successful bundle.
const localTemp = join(process.cwd(), '.private', 'tmp');
mkdirSync(localTemp, { recursive: true });
process.env.TEMP = localTemp;
process.env.TMP = localTemp;
process.env.TMPDIR = localTemp;

// The edition label in the interface must follow the package release instead of
// being typed into a component. Vite replaces `__APP_VERSION__` in the client
// and in Vitest's transform, so there is one source for both.
const packageVersion = (
  JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as { version: string }
).version;

/**
 * The formal edition changes only at release time, while `main` deploys every
 * merge. The interface shows this short revision beside the edition so a
 * reader can tell that the deployed content may be newer than the last release.
 * A source archive without Git simply records no revision.
 */
const buildRevision = (() => {
  try {
    const result = spawnSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    });
    return result.status === 0 && typeof result.stdout === 'string'
      ? result.stdout.trim()
      : '';
  } catch {
    return '';
  }
})();

const buildTime = new Date().toISOString();

/**
 * Writes the build mode into the served HTML. `scripts/release.ts` checks the
 * same tag in `dist/index.html`, so a preview bundle cannot pass as a release
 * bundle even if the filename looks right.
 */
function buildModePlugin(mode: 'preview' | 'release'): Plugin {
  return {
    name: 'beitie-build-mode',
    transformIndexHtml(html) {
      return html.replace(
        '</head>',
        `    <meta name="beitie-build-mode" content="${mode}" />\n  </head>`,
      );
    },
  };
}

/**
 * The home shell is not passed through the prerender injection, so give it the
 * same canonical pair from the one public URL definition. Record shells are
 * replaced again per page by `injectPage`.
 */
function publicUrlPlugin(): Plugin {
  const home = publicUrl({ type: 'home' });
  return {
    name: 'beitie-public-url',
    transformIndexHtml(html) {
      return html.replace(
        '</head>',
        `    <link rel="canonical" href="${home}" />\n`
          + `    <meta property="og:url" content="${home}" />\n  </head>`,
      );
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // `VITE_BASE_PATH` lets a build target a sub-path such as `/beitie-atlas/`.
  // It is read at build time only; it never contains a secret.
  const base = env.VITE_BASE_PATH?.trim() || '/';

  // The only release path is `npm run release`, which sets this variable after
  // the strict data gate has passed. `npm run build` stays a preview build.
  const buildMode = env.VITE_RELEASE_MODE === '1' ? 'release' : 'preview';
  if (command === 'build' && buildMode === 'release') {
    const report = runReleaseGate();
    if (!report.ok) throw new Error(`Release data gate rejected ${report.errors.length} issue(s). Run npm run check:release for details.`);
  }

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(packageVersion),
      __BUILD_REVISION__: JSON.stringify(buildRevision),
      __BUILD_TIME__: JSON.stringify(buildTime),
    },
    server: { watch: { ignored: ['**/.private/**'] } },
    plugins: [react(), knowledgePlugin(process.cwd()), buildModePlugin(buildMode), publicUrlPlugin()],
    build: {
      outDir: 'dist',
      // A preview build keeps its maps for local debugging. The published
      // edition does not: the maps are 2.5 MB of the artifact and GitHub Pages
      // serves every byte of `dist/`.
      sourcemap: buildMode !== 'release',
      manifest: true,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      // One jsdom per worker instead of one per file. The default pool rebuilt
      // the environment 40 times and spent most of the suite's wall clock on
      // it; vmThreads keeps per-file isolation.
      pool: 'vmThreads',
      // A developer's .env.local must not change what the suite exercises:
      // tests cover the unconfigured map path, the adapter is tested separately.
      env: { VITE_TIANDITU_KEY: '' },
      setupFiles: ['tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
    },
  };
});
