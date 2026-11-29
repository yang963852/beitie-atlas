/**
 * The build mode is decided by the build command itself. Vite replaces
 * `import.meta.env.VITE_RELEASE_MODE` at build time, so the guard folds to a
 * constant and the preview branch is dropped from a release bundle.
 *
 * The matching `<meta name="beitie-build-mode">` tag is still written by
 * `vite.config.ts`; `scripts/release.ts` checks it in `dist/index.html` so a
 * preview artifact cannot pass for a release one by filename alone.
 */
export const isReleaseBuild: boolean = import.meta.env.VITE_RELEASE_MODE === '1';
