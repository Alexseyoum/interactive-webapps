import type { PanoScene, ShowcaseScene } from "./schema";

/**
 * Client-safe URL helpers (no node imports — usable in client components).
 * Tour assets live under /public/tours/<slug>/ and config paths are
 * relative to that folder.
 */

export function tourAssetUrl(slug: string, relativePath: string): string {
  return `/tours/${slug}/${relativePath}`;
}

/** Thumbnail defaults to thumbs/<scene-id>.jpg when not set in the config. */
export function sceneThumbnailUrl(
  slug: string,
  scene: Pick<PanoScene | ShowcaseScene, "id" | "thumbnail">
): string {
  return tourAssetUrl(slug, scene.thumbnail ?? `thumbs/${scene.id}.jpg`);
}
