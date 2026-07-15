import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { tourConfigSchema, type TourConfig } from "./schema";

/**
 * Server-side tour loader. Reads configs from content/tours/*.json,
 * validates them against the schema, and cross-checks that every
 * referenced asset file actually exists under public/tours/<slug>/.
 *
 * Called from server components / generateStaticParams, so an invalid
 * config fails the production build with a readable error instead of
 * breaking at runtime.
 */

const CONTENT_DIR = path.join(process.cwd(), "content", "tours");
const PUBLIC_TOURS_DIR = path.join(process.cwd(), "public", "tours");

export function getTourSlugs(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort();
}

export function getTour(slug: string): TourConfig {
  const file = path.join(CONTENT_DIR, `${slug}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(
      `Tour config not found: content/tours/${slug}.json (known tours: ${getTourSlugs().join(", ") || "none"})`
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (e) {
    throw new Error(
      `content/tours/${slug}.json is not valid JSON: ${(e as Error).message}`
    );
  }

  const parsed = tourConfigSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `content/tours/${slug}.json failed validation:\n${z.prettifyError(parsed.error)}`
    );
  }
  const tour = parsed.data;

  if (tour.slug !== slug) {
    throw new Error(
      `content/tours/${slug}.json declares slug "${tour.slug}" — it must match its filename`
    );
  }

  const missing = collectAssetPaths(tour).filter(
    (rel) => !fs.existsSync(path.join(PUBLIC_TOURS_DIR, slug, rel))
  );
  if (missing.length > 0) {
    throw new Error(
      `Tour "${slug}" references missing asset files under public/tours/${slug}/:\n` +
        missing.map((m) => `  - ${m}`).join("\n")
    );
  }

  return tour;
}

export function getAllTours(): TourConfig[] {
  return getTourSlugs().map(getTour);
}

/** Every asset path a config can reference, relative to public/tours/<slug>/. */
function collectAssetPaths(tour: TourConfig): string[] {
  const paths: (string | undefined)[] = [tour.branding.logo, tour.ogImage];

  if (tour.mode === "360") {
    for (const scene of tour.scenes) {
      paths.push(scene.thumbnail ?? `thumbs/${scene.id}.jpg`, scene.panorama);
      for (const info of scene.infoHotspots ?? []) paths.push(info.image);
    }
  } else {
    for (const scene of tour.scenes) {
      paths.push(
        scene.thumbnail ?? `thumbs/${scene.id}.jpg`,
        scene.image,
        scene.compareImage
      );
      for (const info of scene.infoHotspots ?? []) paths.push(info.image);
    }
  }

  return paths.filter((p): p is string => p !== undefined);
}
