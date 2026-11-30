/**
 * Warm the route a reader is about to enter.
 *
 * The opening desk knows its destination as soon as the paper is clicked, so
 * the atlas chunk and its shared corpus can arrive while the brush and ink
 * play. The navigation still goes through the normal router; this only makes
 * the same request earlier, and a failure is left to the normal route loader.
 */
export function preloadAtlas(): Promise<unknown> {
  return import('../components/AtlasTimeline');
}
