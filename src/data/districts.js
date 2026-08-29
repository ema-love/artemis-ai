/**
 * Districts shown on the Lagos technology map.
 *
 * `x` / `y` are positions inside the map's 1200x620 drawing surface. They are
 * ARRANGED, not surveyed — the drawing is an abstract diagram and makes no
 * claim to geographic accuracy. Real mapping data arrives in Phase 07.
 *
 * `coords` are genuine approximate centre coordinates for each district and
 * are the only precise values in this section.
 */

export const MAP_VIEWBOX = { width: 1200, height: 620 };

export const DISTRICTS = [
  {
    id: 'ikeja',
    name: 'Ikeja',
    x: 250, y: 118,
    coords: '6.6018° N, 3.3515° E',
    tag: 'Hardware',
    body: 'The state capital, and the hardware end of the city. Computer Village sits here — one of West Africa’s largest markets for phones, components and repair.',
  },
  {
    id: 'yaba',
    name: 'Yaba',
    x: 336, y: 302,
    coords: '6.5095° N, 3.3711° E',
    tag: 'Software',
    body: 'The densest concentration of software teams, incubators and engineering students in Nigeria, packed between two universities. The reason people call it Yabacon Valley.',
  },
  {
    id: 'lagos-island',
    name: 'Lagos Island',
    x: 452, y: 468,
    coords: '6.4541° N, 3.3947° E',
    tag: 'Origin',
    body: 'The original city core: a tight colonial-era street grid still carrying the oldest commercial district in Lagos, and the bridges that hold the rest of it together.',
  },
  {
    id: 'ikoyi',
    name: 'Ikoyi',
    x: 592, y: 452,
    coords: '6.4550° N, 3.4350° E',
    tag: 'Quiet grid',
    body: 'Low-rise, tree-lined and deliberately unhurried — the calmest street grid in a city that rarely stops moving.',
  },
  {
    id: 'victoria-island',
    name: 'Victoria Island',
    x: 668, y: 540,
    coords: '6.4281° N, 3.4219° E',
    tag: 'Landing point',
    body: 'Finance and fintech, built on reclaimed sand. Several of the submarine fibre-optic cables that carry Nigeria’s internet come ashore along this stretch of coast.',
  },
  {
    id: 'lekki',
    name: 'Lekki',
    x: 942, y: 516,
    coords: '6.4698° N, 3.5852° E',
    tag: 'Corridor',
    body: 'A long coastal corridor of estates, data centres and the Lekki Free Zone, still being built outward along a single spine road.',
  },
  {
    id: 'lagos-lagoon',
    name: 'Lagos Lagoon',
    x: 754, y: 268,
    coords: '6.5000° N, 3.4500° E',
    tag: 'Water',
    body: 'The brackish body of water the city wraps around. It sets the humidity, moderates the heat, and turns over with the tide twice a day.',
  },
];

/** Named routes drawn across the map, referenced by district id. */
export const ROUTES = [
  { id: 'tech',    label: 'Tech Corridor',  through: ['ikeja', 'yaba', 'lagos-island', 'victoria-island'] },
  { id: 'science', label: 'Science Trail',  through: ['yaba', 'lagos-lagoon', 'lekki'] },
];

export const findDistrict = (id) => DISTRICTS.find((d) => d.id === id);
