/**
 * Field Notes — the server-side copy for the /api/field-notes endpoint.
 *
 * Same content as the client's src/data/field-notes.js, kept here so the API
 * can serve it without importing across the src/ boundary. The science is
 * standard and checkable; the one numeric claim (≈44 °C heat index) is the US
 * National Weather Service heat index at 32 °C / 80% RH. Each note carries its
 * sources. Nothing is invented.
 */

export const FIELD_NOTES = [
  {
    id: 'lagos-humidity', slug: 'lagos-humidity', number: '014', type: 'SCIENCE',
    title: 'Why does Lagos feel so much hotter than the thermometer says?',
    summary: 'The air rarely passes 33 °C, yet it can feel like 44 — twelve degrees, entirely from water vapour.',
    verificationStatus: 'VERIFIED',
    sources: [{ title: 'US National Weather Service heat index', type: 'OFFICIAL' }],
  },
  {
    id: 'harmattan', slug: 'harmattan', number: '021', type: 'SCIENCE',
    title: 'Why is the Harmattan hazy?',
    summary: 'A dry wind carries Saharan dust south-west across West Africa, scattering the light.',
    verificationStatus: 'VERIFIED',
    sources: [{ title: 'Standard atmospheric science', type: 'REFERENCE' }],
  },
  {
    id: 'submarine-cables-note', slug: 'submarine-cables', number: '031', type: 'TECHNOLOGY',
    title: 'How does the internet physically reach Lagos?',
    summary: 'Mostly by sea — pulses of light along glass strands coming ashore on the coast.',
    verificationStatus: 'PARTIALLY_VERIFIED',
    sources: [{ title: 'Widely documented submarine-cable connectivity', type: 'REFERENCE' }],
  },
];
