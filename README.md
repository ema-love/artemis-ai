# Artemis AI

An intelligence system for the connected world: cyber awareness, everyday
digital safety, and a field guide to the science and technology of Lagos.

> **Phase 01 — design system and landing page.**
> This build establishes the visual language. There is no authentication, no
> backend and no model integration yet, and nothing in the interface pretends
> otherwise. See [Build phases](#build-phases).

---

## Running it

The site is plain HTML, CSS and JavaScript with no build step. It does need to
be served over HTTP rather than opened from the filesystem, because the scripts
are ES modules.

```bash
cd public
python3 -m http.server 8000
# then open http://localhost:8000
```

Any static server works (`npx serve public`, `php -S localhost:8000 -t public`).

## Structure

```
public/
├── index.html                  the landing page — one document, nine sections
├── favicon.svg
├── assets/
│   ├── fonts/                  self-hosted woff2 (latin subset, 76 KB total)
│   └── logo/                   generated from scripts/…/graphics/logo.js
├── styles/
│   ├── main.css                import manifest — the only file index.html links
│   ├── base/                   tokens · fonts · reset · typography · layout
│   │                           · texture · a11y
│   ├── components/             nav · button · icon · card · meta · radar
│   │                           · lagos-map · field-note · url-anatomy
│   │                           · reveal · footer
│   └── sections/               one file per landing-page section
└── scripts/
    ├── main.js                 entry point — boots each module independently
    ├── data/districts.js       the Lagos district dataset
    ├── modules/
    │   ├── graphics/           the large inline SVGs, generated in code
    │   ├── nav.js              drawer, focus trap, at-top state
    │   ├── lagos-map.js        marker buttons + readout panel
    │   ├── reveal.js           scroll reveal
    │   ├── section-index.js    the rail, and active-section nav sync
    │   └── pending.js          honest states for unbuilt destinations
    └── utils/                  dom · motion · breakpoints
```

No file exceeds a few hundred lines, and no module knows about another
module's internals.

## Design system

Full reference: **[docs/DESIGN.md](docs/DESIGN.md)**.

Everything visual is a token in `styles/base/tokens.css` — colour, spacing,
type, radius, elevation, motion, z-index, breakpoints. No rule below that file
hardcodes a value that belongs in a token.

| | |
|---|---|
| Ground | Ink `#050907`, Deep Forest `#0B1511` |
| Paper | `#F2F0E8` — the science section inverts to it |
| Signature | Mint `#B8FFCF` |
| Energy | Acid `#DFFF72` |
| Attention | Coral `#FF705B` |
| Discovery | Ultraviolet `#8B78FF` |
| Display | Space Grotesk |
| Body | Manrope |
| Technical, and the hero statement | DM Mono |

Typefaces are **self-hosted**, not loaded from a font CDN: no third-party
request on page load, nothing about a visitor leaves the origin to render
text, and the page renders identically offline. All three are SIL Open Font
License 1.1.

## Accessibility

- Semantic landmarks, one `h1`, headings in order, a skip link
- Every interactive element is a real `button` or `a` — including the map
  markers, which are buttons positioned over a decorative drawing
- Visible focus everywhere via `:focus-visible`; the ring retints on paper
- The mobile drawer traps focus, closes on `Escape`, restores focus, locks
  scroll and hides the background from assistive technology
- Meaning is never carried by colour alone — every coloured state is also
  written, labelled or marked with `aria-pressed` / `aria-current`
- `prefers-reduced-motion` is honoured: ambient animation stops, the radar
  parks at a fixed angle rather than disappearing, and scroll reveals are
  skipped entirely
- Contrast verified against WCAG AA — the values are recorded in `tokens.css`

The page is readable and navigable with JavaScript disabled. Decorative SVGs
simply do not appear, and the map publishes its districts as a plain
definition list.

## Security

- **No secrets in this repository, and none in the browser.** `GEMINI_API_KEY`
  and every other credential belong in server-side environment variables. They
  must never be read by client JavaScript, inlined into HTML, or committed.
- `.env` is gitignored.
- Phase 01 makes no network requests at all beyond its own static assets.

When the model integration arrives in Phase 05, the data path is:

```
Browser  →  Artemis backend API  →  Gemini  →  backend  →  Browser
```

The browser never talks to Gemini directly.

## Real vs. demonstration behaviour

Rule: nothing mocked may be presented as working.

| Element | Status |
|---|---|
| Radar readout (`ARTEMIS-01`, `98.4`, `ONLINE`) | Interface decoration. Labelled *"Illustrative interface · values are not live"* on the page. |
| Lagos map geometry | An abstract diagram. Labelled *"Abstract survey · not a navigational map"*. Real geometry arrives in Phase 07. |
| District coordinates | **Real** approximate centre coordinates. |
| Science content | **Real.** The 44 °C heat index is the US NWS heat index at 32 °C / 80% RH. |
| "Enter Artemis" | Announces that authentication ships in Phase 02 (`scripts/modules/pending.js`). It does not simulate a sign-in. |

## Build phases

| | | |
|---|---|---|
| 01 | Design system + landing page | **complete** |
| 02 | Authentication | not started |
| 03 | Dashboard — *Command Centre* | not started |
| 04 | Chat architecture | not started |
| 05 | Gemini integration | not started |
| 06 | Specialist agents | not started |
| 07 | Knowledge systems and real-world tools | not started |
| 08 | Security, testing and deployment | not started |

Phases are built one at a time and reviewed before the next begins. The visual
system established here is the foundation for every later screen and should not
be weakened to accommodate functionality.

## Notes for later phases

- `styles/main.css` uses `@import`, which costs one extra round trip. Phase 08
  should concatenate the files in import order and serve one stylesheet. They
  are kept separate while the system is still being written.
- `assets/logo/artemis-avatar.svg` exists for the Command Centre conversation
  view (Phase 04) and is unused on the landing page.
- Every file in `assets/logo/` is **generated** from
  `public/scripts/modules/graphics/logo.js`. Edit the geometry there and
  regenerate; do not hand-edit the SVGs.
