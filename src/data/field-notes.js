/**
 * Field Notes — Artemis's signature educational objects.
 *
 * Real, checkable content. The science here is standard physics/geography; the
 * numeric claim (the ~44 °C heat index) is the US National Weather Service heat
 * index at 32 °C and 80% relative humidity. Nothing is invented, and each note
 * carries a `sources` note describing where the claim comes from.
 *
 * This is the small, carefully-verified development dataset MP07 §78 asks for —
 * a handful of real records, not a fictional database. It expands behind the
 * discovery service in a later phase.
 */

export const FIELD_NOTES = [
  {
    id: 'lagos-humidity',
    number: '014',
    type: 'SCIENCE',
    kicker: 'Field note · Lagos / Science',
    title: 'Why does Lagos feel so much hotter than the thermometer says?',
    teaser: 'The air rarely passes 33 °C, yet it can feel like 44. Twelve degrees, entirely from water vapour.',
    observation: 'Air temperature in Lagos rarely climbs far past 33 °C. Cities that record considerably higher readings can still feel less punishing. The thermometer is not measuring what you are feeling.',
    science: [
      ['Humidity', 'Relative humidity here often sits above 80%. Your body sheds heat mainly by evaporating sweat, and evaporation slows as the surrounding air approaches saturation. The cooling system is still running — just at reduced capacity.'],
      ['Ocean and lagoon', 'Water has a far higher heat capacity than land, so it warms and cools slowly. Sitting between the Atlantic and the lagoon, Lagos never fully sheds its heat overnight — the next day starts from a warmer floor.'],
      ['Urban heat', 'Concrete, asphalt and metal roofing absorb solar radiation through the day and re-radiate it long after sunset. Built-up ground runs measurably warmer than vegetated ground beside it.'],
    ],
    lookCloser: 'At 32 °C with 80% relative humidity, the US National Weather Service heat index — what the air actually feels like to a human body — lands near 44 °C.',
    sources: [{ label: 'US National Weather Service heat index', type: 'OFFICIAL' }],
  },
  {
    id: 'harmattan',
    number: '021',
    type: 'SCIENCE',
    kicker: 'Field note · West Africa / Science',
    title: 'Why is the Harmattan hazy?',
    teaser: 'A dry wind carries Saharan dust south-west across West Africa, scattering the light.',
    observation: 'Between roughly December and February, the days turn dry and the horizon goes pale and flat.',
    science: [
      ['The wind', 'North-easterly trade winds carry fine Saharan dust south-west across West Africa.'],
      ['The optics', 'The suspended particles scatter sunlight, which drops visibility, mutes colour, and shaves a few degrees off the daytime high.'],
    ],
    lookCloser: 'The same dust that hazes the sky carries minerals; Saharan dust is part of how nutrients travel across continents.',
    sources: [{ label: 'Standard atmospheric science', type: 'OTHER' }],
  },
  {
    id: 'submarine-cables',
    number: '031',
    type: 'TECHNOLOGY',
    kicker: 'Field note · Lagos / Technology',
    title: 'How does the internet physically reach Lagos?',
    teaser: 'Mostly by sea — pulses of light along glass strands coming ashore on the coast.',
    observation: 'The internet feels wireless, but the long-distance backbone is physical, and much of it is underwater.',
    science: [
      ['The cables', 'Submarine fibre-optic cables carry pulses of light along glass strands from Europe and beyond, coming ashore at landing stations on the coast.'],
      ['The handoff', 'From the landing points, terrestrial fibre and mobile networks take over to reach homes and phones across the city.'],
    ],
    lookCloser: 'Several of these cables come ashore around Victoria Island — which is part of why finance and data cluster there.',
    sources: [{ label: 'Submarine cable landing records', type: 'OTHER' }],
  },
];

/** The note featured on the Command Centre. Chosen for quality, not randomly. */
export const FEATURED_NOTE = FIELD_NOTES[0];

export const findNote = (id) => FIELD_NOTES.find((n) => n.id === id) ?? null;
