/**
 * THE ARTEMIS MARK — single source of geometry.
 *
 * Artemis is the huntress and the moon, and the mark carries both: a crescent
 * at her back, her profile facing the shot, her bow drawn along the right, and
 * an arrow loosed north-east through a break in the surrounding disc. Three
 * points of starlight.
 *
 * Two tiers, because no single drawing serves 16px and 160px:
 *
 *   FULL     64x64. Everything above. Used at 32px and up — nav lockup,
 *            footer, avatar, hero instrument.
 *   COMPACT  24x24. A solid crescent and the arrow on the same bearing.
 *            The profile, bow and disc are dropped: below roughly 28px their
 *            strokes merge into noise. Silhouette and the arrow's angle carry
 *            the recognition, so the two read as one mark.
 *
 * Line art throughout — `fill: none`, `stroke: currentColor` — so the mark
 * takes its colour from context rather than needing per-ground variants.
 *
 * Geometry notes, so this can be edited without guesswork:
 *   disc      r29 about (32,32), broken between bearings 42° and 72°
 *   crescent  r23 outer limb against an r36 inner limb, both from (32,9)
 *             to (32,55) — thickest due west
 *   arrow     (34,50) to (58,14); crosses the disc at bearing 57°, inside the
 *             break. It clears the nose and the chin by ~3 units, so it never
 *             reads as striking the face.
 */

/** Full mark — 64x64 viewBox. */
export function markFull({ stroke = 1.6 } = {}) {
  return `
<g fill="none" stroke="currentColor" stroke-width="${stroke}"
   stroke-linecap="round" stroke-linejoin="round">

  <!-- Surrounding disc, broken where the arrow leaves -->
  <path d="M59.6 23A29 29 0 1 1 51.4 10.4" opacity="0.45"/>

  <!-- Crescent moon at her back -->
  <path d="M32 9A23 23 0 0 0 32 55A36 36 0 0 1 32 9Z"
        fill="currentColor" fill-opacity="0.16" stroke-opacity="0.75"/>

  <!-- Profile: skull, brow, bridge, nose, lip, mouth, chin, jaw -->
  <path d="M30 20
           C34.2 20.2 37.2 22.6 37.4 26.2
           C37.5 28 36.4 28.8 36.6 30.2
           C36.9 32 40.6 33.6 40.6 34.8
           C40.6 35.6 37.6 35.4 37 35.9
           C36.5 36.3 37.6 36.6 37.4 37.2
           C37.2 37.8 35.9 37.6 36 38.2
           C36.1 38.9 37.3 38.8 37 39.8
           C36.8 40.6 36 40.6 36.2 41.6
           C36.4 43 34 45.2 30.6 45.6"/>

  <!-- Hair, sweeping back over the crescent's inner limb -->
  <path d="M30 20
           C23.5 20.6 19.6 25.4 19.4 31.4
           C19.2 37.4 21.8 41.2 22.6 45.4
           C22.9 47.2 22.9 48 23.2 48.8" opacity="0.8"/>

  <!-- Bow: one limb held low and right, drawn as an explicit curve so its
       bulge is controlled rather than inferred from arc flags. It is kept
       roughly perpendicular to the shaft and meets it only near the nock —
       run parallel and the two close into a lens that reads as a leaf. The
       string is omitted for the same reason. -->
  <path d="M35 57.6C45.4 55.6 52.6 49.6 55 40.4" opacity="0.9"/>
  <path d="M34 55.8 36 59.8" opacity="0.5"/>
  <path d="M53.4 39.2 56.2 41.6" opacity="0.5"/>

  <!-- Arrow, nocked low and loosed north-east. Clears the nose and the chin by
       about three units, so it never reads as striking the face. -->
  <path d="M34 50 58 14"/>
  <path d="M52 17.6 58 14 56.9 20.9"/>
  <path d="M35.2 43.6 39.6 46.4" opacity="0.7"/>
  <path d="M33.2 46.4 37.6 49.2" opacity="0.5"/>

  <!-- Starlight -->
  <path d="M44 11C44 14.8 45.2 16 49 16C45.2 16 44 17.2 44 21C44 17.2 42.8 16 39 16C42.8 16 44 14.8 44 11Z"
        fill="currentColor" stroke="none"/>
  <circle cx="25.4" cy="13.2" r="1.1" fill="currentColor" stroke="none" opacity="0.75"/>
  <circle cx="47.6" cy="46.4" r="0.95" fill="currentColor" stroke="none" opacity="0.6"/>
</g>`;
}

/** Compact mark — 24x24 viewBox. For 16–28px. */
export function markCompact({ stroke = 1.7 } = {}) {
  return `
<g fill="none" stroke="currentColor" stroke-width="${stroke}"
   stroke-linecap="round" stroke-linejoin="round">
  <!-- Solid crescent: a filled shape survives small sizes; an outline does not -->
  <path d="M12 2.6A9.4 9.4 0 0 0 12 21.4A22 22 0 0 1 12 2.6Z"
        fill="currentColor" stroke="none"/>
  <!-- Arrow on the full mark's bearing -->
  <path d="M10.5 16.5 20.5 6.5"/>
  <path d="M16.2 7.7 20.5 6.5 19.3 10.9"/>
  <circle cx="13.6" cy="5" r="1.05" fill="currentColor" stroke="none"/>
</g>`;
}

/** Wrap a mark body in a standalone <svg>. */
export function markSVG({ compact = false, size = 24, title } = {}) {
  const box = compact ? 24 : 64;
  const body = compact ? markCompact() : markFull();
  const a11y = title
    ? `role="img" aria-label="${title}"`
    : 'aria-hidden="true" focusable="false"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" ` +
         `width="${size}" height="${size}" ${a11y}>${body}</svg>`;
}
