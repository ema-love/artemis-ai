/**
 * Client-side agent metadata.
 *
 * The authoritative list comes from GET /api/agents (public metadata only —
 * system instructions never leave the server). This module fetches it once,
 * caches it, and maps each agent's theme name to the design-system accent so
 * the UI can switch lenses. If the fetch fails, a minimal built-in fallback
 * keeps the selector usable rather than empty.
 */

import { api } from '../js/api.js';

/** theme name → CSS custom property carrying that accent. */
export const THEME_ACCENT = {
  mint: 'var(--color-mint)',
  coral: 'var(--color-coral)',
  violet: 'var(--color-violet)',
};

/** The "no specific lens" pseudo-agent — Artemis routes for herself. */
export const AUTO_AGENT = {
  id: 'auto',
  name: 'Artemis',
  tagline: 'One mind, several lenses.',
  description: 'Ask anything — Artemis picks the right lens for you.',
  theme: 'mint',
  icon: 'artemis',
  suggestedPrompts: [
    'Why does Lagos flood so easily?',
    'Is this message a scam?',
    'What is interesting about Yaba?',
    'How do I make my accounts safer?',
  ],
};

const FALLBACK = [
  AUTO_AGENT,
  { id: 'cyber-sentinel', name: 'Cyber Sentinel', theme: 'mint', icon: 'radar',
    tagline: 'Threat awareness without the theatre.', suggestedPrompts: ['Is this email suspicious?', 'What is MFA?'] },
  { id: 'digital-safety', name: 'Digital Safety', theme: 'coral', icon: 'shield',
    tagline: 'Everyday protection, explained calmly.', suggestedPrompts: ['What should I never share online?', 'Is public Wi-Fi safe?'] },
  { id: 'lagos-field-guide', name: 'Lagos Field Guide', theme: 'violet', icon: 'compass',
    tagline: 'Science, technology and the physical city.', suggestedPrompts: ['Why is Lagos humid?', 'What is Yaba known for?'] },
];

let cache = null;

/** Load agents once (auto + the three specialists). */
export async function loadAgents() {
  if (cache) return cache;
  try {
    const { agents } = await api.getAgents();
    cache = [AUTO_AGENT, ...agents];
  } catch {
    cache = FALLBACK;
  }
  return cache;
}

export function getAgentSync(id) {
  return (cache ?? FALLBACK).find((a) => a.id === id) ?? AUTO_AGENT;
}

export const accentFor = (agent) => THEME_ACCENT[agent?.theme] ?? THEME_ACCENT.mint;
