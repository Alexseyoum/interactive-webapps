/**
 * Validates every tour config in content/tours/ against the schema,
 * including referential checks and asset-file existence.
 *
 * Usage: npm run check:tours
 */
import { getTour, getTourSlugs } from "../src/lib/tours";

const slugs = getTourSlugs();
if (slugs.length === 0) {
  console.error("No tour configs found in content/tours/");
  process.exit(1);
}

let failed = false;
for (const slug of slugs) {
  try {
    const tour = getTour(slug);
    console.log(
      `✓ ${slug} — mode=${tour.mode}, ${tour.scenes.length} scene(s), sector=${tour.sector}`
    );
  } catch (e) {
    failed = true;
    console.error(`✗ ${slug}\n${(e as Error).message}\n`);
  }
}
process.exit(failed ? 1 : 0);
