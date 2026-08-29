# Artemis — visual system

The reference for every screen. Later phases extend this; they do not
renegotiate it.

---

## 1. What Artemis should feel like

A digital intelligence laboratory crossed with a field guide and an editorial
publication. Sophisticated, calm, physically connected to Lagos.

Explicitly **not**: military software, hacker-movie theatre, a children's
learning app, or a corporate analytics dashboard.

When a conventional UI solution and a distinctive one are both available,
choose the distinctive one — provided usability is untouched.

## 2. Colour

| Token | Value | Meaning |
|---|---|---|
| `--color-ink` | `#050907` | Primary dark ground |
| `--color-deep-forest` | `#0B1511` | Secondary dark surface |
| `--color-paper` | `#F2F0E8` | Light ground |
| `--color-mint` | `#B8FFCF` | **Signature.** Intelligence, safety, system-alive |
| `--color-acid` | `#DFFF72` | High energy. Used sparingly |
| `--color-coral` | `#FF705B` | "Pay attention." Warnings, digital safety |
| `--color-violet` | `#8B78FF` | "Discover." Science, the field guide |
| `--color-muted` | `#78827D` | Secondary text, metadata |

Hierarchy of use, most to least:
**ink → deep forest → paper → mint → acid → coral / ultraviolet.**

Colour carries meaning. Coral is never used because it looks good; violet is
never used because it looks futuristic. If a colour is not saying something,
it should not be on screen.

Alpha compositions use the `--rgb-*` channel tokens, e.g.
`rgb(var(--rgb-mint) / 0.09)` — so every hairline and glow stays on-palette.

### On paper

Bright coral and ultraviolet fall below 4.5:1 on `--color-paper`, so paper
regions swap in darkened variants. Add `.on-paper` to a section and the whole
semantic layer retints — surfaces, text, borders, focus ring and accents.

| | On ink | On paper |
|---|---|---|
| Coral | `#FF705B` (7.4:1) | `--color-coral-ink` `#C2341F` (4.8:1) |
| Ultraviolet | `#8B78FF` (5.9:1) | `--color-violet-ink` `#5B4BD1` (5.5:1) |

Measured contrasts are recorded inline in `tokens.css`.

## 3. Typography

| Role | Family | Used for |
|---|---|---|
| Display | Space Grotesk | Page and section titles, large numerals |
| Body | Manrope | Prose, navigation, controls, forms, chat |
| Technical | DM Mono | The hero statement; timestamps, coordinates, system states, metadata, labels |

Character: editorial and confident. Oversized headings, tight line heights
(`--leading-display: 0.9`), short measures (34–62ch), deliberate breaks.

### The statement

The hero headline is set in **DM Mono**, not in the display face — `.statement`,
sized by `--text-statement`. This is the loudest single thing about Artemis's
identity: monospace at display size reads as an instrument printing a line
rather than as a brand announcing itself, and the even rhythm of the characters
is what makes the three lines stack.

It is an exception, not a second display face. Nothing else on the page uses
mono above `--text-lead`. Monospace characters are wider than the display
face's, which is why the statement carries its own smaller scale.

Line breaks in a statement headline are **authored**, not left to the browser:
each line is its own `.line` element.

```html
<h1 class="display-1">
  <span class="line">Know the web.</span>
  <span class="line">Know your city.</span>
  <span class="line">Move smarter.</span>
</h1>
```

Mono is always uppercase with wide tracking (`--tracking-mono` / `--tracking-label`)
and `tabular-nums`. The recurring metadata unit is `LABEL` / `VALUE` separated
by a hairline or a slash.

## 4. Spacing

Base unit **4px**. Steps: 4, 8, 12, 16, 24, 32, 48, 64, 80, 96, 128
(`--space-1` … `--space-11`).

Sections use `--section-pad`, which is fluid. Negative space is part of the
design — but generous is not the same as empty. If a gap reads as an accident
rather than a decision, close it.

Do not put everything in a card.

## 5. Borders, corners, elevation

- **1px, always.** `--border-hairline` on dark, brighter only for active state.
- Sharp corners by default. `--radius-1` (2px) commonly, `--radius-2` (4px)
  occasionally. Pills (`--radius-pill`) only for statuses, filters and compact
  controls. Circles only for radar and intelligence graphics.
- Almost no shadow. One soft bloom per section at most, as a single deliberate
  light source — never a background gradient.
- Registration ticks (`.ticked`) mark two opposing corners, like print crop
  marks. Cheaper and more editorial than a full box.

## 6. Texture

Three layers, all `pointer-events: none`, all beneath the content:

1. **Grain** — `feTurbulence` as a data URI, fixed, ~5% opacity, `overlay`
   blend. Drifts one pixel so it does not read as a dirty screen.
2. **Technical grid** — an 80px hairline lattice on `.textured` sections, radially
   masked so it never forms a hard box. `.textured--fine` tightens it to 40px
   for the map.
3. **Coordinate lines** — full-height hairlines pinned to the grid columns in
   the hero.

Felt before noticed. If you consciously see the grid, it is too strong.

## 7. The mark

Artemis is the huntress and the moon, and the mark carries both: a crescent at
her back, her profile facing the shot, her bow held low and right, an arrow
loosed north-east through a break in the surrounding disc, and three points of
starlight. Fine line art — never a shield, robot, brain, circuit, globe or AI
sparkle.

**Two tiers.** No single drawing serves 16px and 160px.

| Tier | Box | Used at | Carries |
|---|---|---|---|
| `markFull` | 64 | 40px and up | disc, crescent, profile, bow, arrow, stars |
| `markCompact` | 24 | 16–40px | solid crescent, arrow, one star |

Below roughly 28px the profile and bow strokes merge into noise, so the compact
tier drops them and keeps what actually carries recognition: the crescent
silhouette and the arrow's bearing. The two read as one mark.

Geometry, so it can be edited without guesswork:

```
disc      r29 about (32,32), broken between bearings 42° and 72°
crescent  r23 outer limb against an r36 inner limb, (32,9) to (32,55)
arrow     (34,50) to (58,14); crosses the disc at bearing 57°, inside the break
```

The arrow clears the nose and the chin by about three units, so it never reads
as striking the face. The bowstring is deliberately omitted: at this scale a
chord sits nearly parallel to the shaft and the two close into a lens that
reads as a leaf.

**One source.** `scripts/modules/graphics/logo.js` holds the geometry; every
file in `assets/logo/` is generated from it. Edit the module, regenerate — never
hand-edit the SVGs.

Renditions: `-dark` (mint), `-light` (ink, for paper), `-compact`, `-favicon`
(32px ink tile), `-avatar` (40px disc, for the Command Centre).

The mark is drawn with `stroke="currentColor"` and `fill: none`, so it takes
its colour from context. A host must therefore set **`color`**, not `fill` —
setting `fill` leaves every stroke unpainted.

## 8. Iconography

One line system: 24px geometry, 1.25 stroke, round caps, `currentColor`,
`vector-effect: non-scaling-stroke`. Minimal, thin, geometric, technical.

Vocabulary: shield, radar, eye, fingerprint, lock, map, compass, flask,
satellite, signal, location, search, arrow, plus, chevron.

No emoji in the interface chrome, no coloured icon circles, no detailed
illustration. Emoji belong to Artemis's conversational personality, not to
the UI.

## 9. Motion

| | |
|---|---|
| UI transitions | 150–300ms (`--dur-fast` / `--dur-base` / `--dur-slow`) |
| Reveal | 620ms |
| Radar sweep | 14s, linear, continuous |
| Background drift | 26s |
| Easing | `--ease-out` `cubic-bezier(.22,1,.36,1)` |

Animate `opacity` and `transform` only. Motion communicates system activity,
discovery or feedback — never decoration.

Forbidden: bouncing, constant movement, parallax, flashing, scroll-jacking.

**Reduced motion** is handled in one place (`base/a11y.css`) plus per-component
opt-outs. Ambient animation stops. The radar *parks at 42°* rather than
vanishing, so the composition survives. Scroll reveals are skipped entirely —
`reveal.js` returns before it ever hides anything.

## 10. Components

**Buttons.** Rectangular, `--radius-1`, 44px minimum height. Primary is solid
mint with ink text. Acid is reserved for the single highest-energy action on a
page. Secondary is transparent with a hairline. Ghost is mono text plus an
arrow that steps right on hover — the workhorse card CTA. No giant pills.

**Cards** are editorial objects. They share a system — hairline, ticks, index
numeral, accent rule, mono metadata — and differ in composition:

- `.card--tower` — vertical, large graphic leading
- `.card--lateral` — horizontal, graphic beside the text
- `.card--layered` — graphic as the ground, text over it

Three identical cards is a failure state, not a layout.

**The radar** is the defining element. Orbital rings, a graduated bezel that
counter-rotates, a sweep built from stacked slices (SVG has no conic
gradient), nodes whose ping is negatively delayed to its own bearing so each
flares exactly as the beam crosses it, and three expanding centre pulses
behind the mark.

Its readouts are interface decoration and are labelled as such on the page.

## 11. Accessibility rules

Non-negotiable, in every phase:

- Semantic HTML first. Real `button` and `a` elements — never a `div` with a
  click handler.
- Visible focus everywhere. `:focus-visible`, 2px, 3px offset, retinting on
  paper. Never removed.
- Never colour alone. Every coloured state is also written, labelled, or
  carried by `aria-pressed` / `aria-current`.
- `prefers-reduced-motion` respected.
- Contrast meets WCAG AA, and the measurement goes in the token comment.
- Interactive graphics get real controls layered over them — the way the map's
  district markers are buttons over a decorative drawing.

## 12. Honesty

Nothing mocked may look production-ready.

Anything illustrative carries a `.disclosure` label on screen. Any control
whose destination does not exist yet uses `data-pending` and says plainly what
is not built, rather than 404-ing or simulating success.

---

## Naming ahead of Phase 03

The dashboard is the **Command Centre** — a personal intelligence workstation,
not an admin panel. Sidebar: Command Centre · Cyber Sentinel · Digital Safety ·
Lagos Field Guide · Discover · Your Space · Saved · Security Health · Profile ·
Settings. The sidebar stays quiet; the content is the focus.

Microcopy vocabulary: FIELD NOTE · LIVE SIGNAL · SYSTEM STATUS · DISCOVERY ·
OBSERVATION · SECURITY CHECK · YOUR SIGNAL · CURIOUS? · EXPLORE · LEARN MORE ·
RUN CHECK · OPEN FIELD GUIDE.
