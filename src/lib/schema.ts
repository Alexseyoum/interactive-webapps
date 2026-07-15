import { z } from "zod";

/**
 * Tour config schema — the single source of truth for tour definitions.
 *
 * Everything a client would want to change lives in a tour config file
 * (`content/tours/<slug>.json`) validated against this schema at build time.
 * Angles are degrees (yaw -180..180, pitch -90..90); the viewer converts
 * to Photo Sphere Viewer's internal format.
 *
 * All objects are strict: unknown keys are rejected so config typos fail
 * the build instead of being silently ignored.
 */

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "expected a 6-digit hex color like #0ea5e9");

/** Path relative to /public/tours/<slug>/ — no leading slash, no traversal. */
const assetPath = z
  .string()
  .regex(
    /^(?!\/)(?!.*\.\.)[\w./ -]+$/,
    "expected a path relative to the tour's asset folder, e.g. panos/lobby.jpg"
  );

export const viewPositionSchema = z.strictObject({
  /** Degrees, -180..180. 0 = center of the panorama image. */
  yaw: z.number().min(-180).max(180),
  /** Degrees, -90 (down)..90 (up). */
  pitch: z.number().min(-90).max(90),
});

export const initialViewSchema = z.strictObject({
  yaw: z.number().min(-180).max(180),
  pitch: z.number().min(-90).max(90),
  /** Photo Sphere Viewer zoom level, 0 (wide)..100 (tight). */
  zoom: z.number().min(0).max(100).optional(),
});

export const linkHotspotSchema = z.strictObject({
  /** Scene id to navigate to — must exist within the same tour. */
  target: z.string().min(1),
  position: viewPositionSchema,
  /** Tooltip label, e.g. "To hallway". */
  label: z.string().optional(),
});

export const ctaSchema = z.strictObject({
  label: z.string().min(1),
  href: z.string().min(1),
});

export const infoHotspotSchema = z.strictObject({
  id: z.string().min(1),
  position: viewPositionSchema,
  /** e.g. "Master bedroom — 24 m²" */
  title: z.string().min(1),
  body: z.string(),
  image: assetPath.optional(),
  cta: ctaSchema.optional(),
});

/** Showcase info cards have no spherical position — rendered as caption cards. */
export const showcaseInfoSchema = infoHotspotSchema.omit({ position: true });

const sceneBase = {
  /** Unique within the tour. Used for routing, thumbnails, preloading. */
  id: z.string().regex(/^[a-z0-9-]+$/, "scene ids are kebab-case"),
  title: z.string().min(1),
  /** Defaults to thumbs/<id>.jpg if omitted. */
  thumbnail: assetPath.optional(),
} as const;

export const panoSceneSchema = z.strictObject({
  ...sceneBase,
  /** Equirectangular (2:1) JPEG, up to 8192×4096. */
  panorama: assetPath,
  initialView: initialViewSchema.optional(),
  links: z.array(linkHotspotSchema),
  infoHotspots: z.array(infoHotspotSchema).optional(),
});

export const showcaseSceneSchema = z.strictObject({
  ...sceneBase,
  /** Flat render / photo. */
  image: assetPath,
  caption: z.string().optional(),
  /** When present, enables a before/after slider for this scene. */
  compareImage: assetPath.optional(),
  /**
   * Tier-1 flat→360: project the flat image onto a partial sphere so the
   * visitor can look around it (surroundings blurred). `fovDeg` is the
   * horizontal field of view the render covers (default 95).
   */
  immersive: z
    .strictObject({
      enabled: z.boolean(),
      fovDeg: z.number().min(30).max(150).optional(),
    })
    .optional(),
  infoHotspots: z.array(showcaseInfoSchema).optional(),
});

export const brandingSchema = z.strictObject({
  /** Client logo overlay, relative to the tour's asset folder. */
  logo: assetPath.optional(),
  /** Drives UI accents: hotspots, loading bar, buttons. */
  primaryColor: hexColor,
  /** Loading screen / letterbox background. */
  backgroundColor: hexColor.optional(),
});

export const autorotateSchema = z.strictObject({
  enabled: z.boolean(),
  /** Seconds of inactivity before auto-rotate resumes. */
  idleDelaySeconds: z.number().positive().default(10),
  speedDegPerSec: z.number().positive().default(2),
});

export const sectorSchema = z.enum(["architecture", "hotel", "tourism"]);

const tourBase = {
  /** Must match the config filename and the folder under public/tours/. */
  slug: z.string().regex(/^[a-z0-9-]+$/, "slugs are kebab-case"),
  title: z.string().min(1),
  client: z.string().min(1),
  sector: sectorSchema,
  /** Shown on tour cards and used as SEO meta description. */
  description: z.string().optional(),
  /** Social share image, relative to the tour's asset folder. */
  ogImage: assetPath.optional(),
  branding: brandingSchema,
  autorotate: autorotateSchema.optional(),
} as const;

export const tourConfigSchema = z
  .discriminatedUnion("mode", [
    z.strictObject({
      ...tourBase,
      mode: z.literal("360"),
      /** Defaults to the first scene. */
      startScene: z.string().optional(),
      scenes: z.array(panoSceneSchema).min(1),
    }),
    z.strictObject({
      ...tourBase,
      mode: z.literal("showcase"),
      scenes: z.array(showcaseSceneSchema).min(1),
    }),
  ])
  .superRefine((tour, ctx) => {
    const ids = new Set<string>();
    tour.scenes.forEach((scene, i) => {
      if (ids.has(scene.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i, "id"],
          message: `duplicate scene id "${scene.id}"`,
        });
      }
      ids.add(scene.id);
    });

    if (tour.mode === "360") {
      if (tour.startScene !== undefined && !ids.has(tour.startScene)) {
        ctx.addIssue({
          code: "custom",
          path: ["startScene"],
          message: `startScene "${tour.startScene}" does not match any scene id`,
        });
      }
      tour.scenes.forEach((scene, i) => {
        scene.links.forEach((link, j) => {
          if (!ids.has(link.target)) {
            ctx.addIssue({
              code: "custom",
              path: ["scenes", i, "links", j, "target"],
              message: `link target "${link.target}" does not match any scene id`,
            });
          }
          if (link.target === scene.id) {
            ctx.addIssue({
              code: "custom",
              path: ["scenes", i, "links", j, "target"],
              message: `scene "${scene.id}" links to itself`,
            });
          }
        });
      });
    }
  });

export type ViewPosition = z.infer<typeof viewPositionSchema>;
export type LinkHotspot = z.infer<typeof linkHotspotSchema>;
export type InfoHotspot = z.infer<typeof infoHotspotSchema>;
export type ShowcaseInfo = z.infer<typeof showcaseInfoSchema>;
export type PanoScene = z.infer<typeof panoSceneSchema>;
export type ShowcaseScene = z.infer<typeof showcaseSceneSchema>;
export type TourBranding = z.infer<typeof brandingSchema>;
export type Sector = z.infer<typeof sectorSchema>;
export type TourConfig = z.infer<typeof tourConfigSchema>;
export type Tour360 = Extract<TourConfig, { mode: "360" }>;
export type TourShowcase = Extract<TourConfig, { mode: "showcase" }>;
