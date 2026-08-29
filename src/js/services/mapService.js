/**
 * Mapping — interface only.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  NOT IMPLEMENTED. Artemis has no mapping capability.                     │
 * │                                                                          │
 * │  What exists today is an abstract SVG diagram of Lagos with district      │
 * │  markers on it. It is not to scale, it is not derived from map data, and  │
 * │  it must never be used for navigation. Every method below throws rather   │
 * │  than returning a plausible-looking route.                                │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * This file exists so mapping logic has somewhere to live that is not a UI
 * component, and so the eventual provider — whichever it is — is swappable.
 * The one genuinely useful thing it can do today is arithmetic on coordinates
 * that are real, which is why `distanceBetween` is implemented and labelled.
 */

const notImplemented = (method) => {
  throw new Error(
    `mapService.${method} is not implemented. Artemis has no mapping provider; `
    + 'the Lagos visual is an abstract diagram, not a map. (Phase 07.)',
  );
};

export const mapService = {
  /** True when a real provider is wired up. Check this before offering map UI. */
  isAvailable: () => false,

  /** NOT IMPLEMENTED — needs a geocoding provider. */
  geocode: () => notImplemented('geocode'),

  /** NOT IMPLEMENTED — needs a routing provider and live road data. */
  route: () => notImplemented('route'),

  /** NOT IMPLEMENTED — needs device location plus a place index. */
  nearby: () => notImplemented('nearby'),

  /** NOT IMPLEMENTED — needs verified trail data. */
  buildTrail: () => notImplemented('buildTrail'),

  /**
   * Great-circle distance in kilometres between two {lat, lon} points.
   *
   * IMPLEMENTED, because it is pure arithmetic on coordinates that are real —
   * no provider required. It measures a straight line over the globe, NOT a
   * travel distance: it knows nothing about roads, bridges or the lagoon, and
   * in a city built around water those differ enormously.
   */
  distanceBetween(from, to) {
    const R = 6371;                       // mean Earth radius, km
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(to.lat - from.lat);
    const dLon = toRad(to.lon - from.lon);
    const a = Math.sin(dLat / 2) ** 2
            + Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  },
};
