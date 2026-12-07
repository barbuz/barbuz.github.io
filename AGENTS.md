# barbuz.github.io — working notes

Notes for anyone (human or agent) working in this repo. This site is the source
of truth for the brand. `docs/BRAND.md` records what each app takes from it and
what needs particular care in each one.

## Repos

- `barbuz/barbuz.github.io` — this repo. The personal site (SvelteKit +
  Tailwind, `adapter-static`, deployed to GitHub Pages by
  `.github/workflows/deploy.yml`). Source of truth for the brand.
- `barbuz/match-the-gatherer` — Svelte + Vite PWA (MTG daily game).
- `barbuz/firefox-data-tracker` — Firefox extension, no build step. Its icons
  come from the shared mark; its UI keeps Firefox's own palette and type and is
  deliberately not branded. It carries the credit in the manifest (`developer`,
  `homepage_url`) rather than in the UI. Listed on the hub as a tool.
- Sibling apps: `byom`, `digitofono`, `the-stylus`.

## Docs

`docs/` holds the brand notes. **None of it is served by the site** — the Pages
workflow uploads only the `build/` artifact produced by `adapter-static`, so
nothing in `docs/` reaches the public site. Do not move it into `static/`.

| File | What it is |
|---|---|
| `docs/BRAND.md` | The current state: what each app takes, per-app attention, and the rules for changes. |
| `docs/DESIGN-NOTES.md` | Palette, type and mark: the values, the measurements, and how to change them safely. |
| `docs/VOICE-NOTES.md` | The two registers and the shared rules for all copy. |

## Build and run

```bash
npm ci
npm run dev      # local dev
npm run build    # static output in build/
npm run check    # svelte-check
npm run preview  # preview the production build
npm run og       # regenerate static/og/*.png (the app social cards)
```

`build/` is gitignored; serve it with `python3 -m http.server` for a quick
static check.

## The design system

Two personas, one accent hue.

- **barbuz** = night, dark, **cool** end-to-end. Accent `#3D7BFF`. Default
  landing at `/`.
- **Leo** = day, light, **warm**. Accent `#1D4ED8`. Deep-linked at `?leo`.

The rule: **night is cool, day is warm, blue is the one colour that crosses
both.** Any new colour must fit its face's temperature. All text pairs meet WCAG
AA; hairline borders are deliberately below 3:1 and must switch to the accent if
they ever carry meaning.

The palette is generated from `brand/tokens.json` into `brand/tokens.css`
(imported by `src/app.css`) and `brand/tokens.js`. **Edit only the JSON**, never
the generated files, and run `npm run tokens`. CI runs `npm run tokens:check`
and fails on drift. Details: `brand/README.md`.

**Type does the split the palette cannot.** barbuz is Bricolage Grotesque at 800;
Leo is Instrument Serif over Instrument Sans, with `--font-display-weight: 400`
because that serif ships one weight only. JetBrains Mono is shared across both
faces and is what makes them read as one site. Do not add a second serif or a
bold Leo display — the single weight is the constraint that keeps the serif a
display face only. Reasoning and measurements: `docs/DESIGN-NOTES.md` →
"Why this pairing".

The fonts load from Google Fonts with `display=swap`, so the fallback→real swap
reflows the heroes and **that reflow is the entire CLS** (0.0186 desktop,
0.0222 mobile). It passes comfortably; it is accepted, not fixed. One trap if you
ever measure it: both faces stay in the layout tree (`.face` is
`position: absolute; inset: 0`), so the hidden face's reflow counts toward the
visible page — scope measurements to `.face--leo` / `.face--barbuz` and hide one
face to attribute a shift. Details: `docs/DESIGN-NOTES.md` → "The cost".

The active persona is the `data-persona` attribute on `<html>`, set before first
paint by the script in `src/app.html` so there is no flash. That script also sets
`html.js` pre-paint, which is the gate for the scroll reveal below.

## Scroll reveal

Elements marked `.reveal` fade up as they come into view. `src/lib/reveal.ts`
runs it, called from `+page.svelte` on mount; the animation is `rise` in
`src/app.css`.

**The hidden state is gated on `html.js`**, set pre-paint in `app.html`, so
content is never hidden without the JS that reveals it — with JS off, or under
`prefers-reduced-motion`, everything is visible and static.

It is a **scroll-driven check, not an `IntersectionObserver`**, and that is
load-bearing. An observer only fires when an element's intersection ratio
changes; jumping to a nav anchor moves an element from below the viewport to
above it with the ratio pinned at 0 the whole way, so the callback never runs
and the element stays invisible for good. The check instead reveals an element
once it enters from below **or** has been scrolled past, which survives a jump.
It listens on `document` with `capture: true` because `scroll` does not bubble
and the faces are the scroll containers, not the window.

Every section animates; the per-list `animation-delay` stagger is set inline on
the elements themselves. If you add a section, mark its blocks `.reveal` or it
will arrive without the rest of the page.

## The mark

The mark is the letter `b` — the one letter that touches all four corners of the
primitive. The primitive is a **graph on four points**: P1 the ascender tip
(reached by `b` only), P4 the right angle, P3 the shoulder, P2 the foot. Every
stroke in the system ends on one of those four, so containment is node-set
containment and it is exact. Of the four edges, three are axis-aligned and stay
straight; **only the diagonal `D` bends**. That is why `k` is a property of one
edge, not a treatment applied to shapes.

`brand/mark.mjs` is the source of truth. `nodePoints()` returns the four points;
the check is that `nodePoints(letterStrokes(c))` is the same three points for
`c` in `a r u z`.

The `z` is the one letter that carries a stroke outside the `b`'s vocabulary:
a **foot**, `H` set at the baseline, without which `H + D` reads as a `7`. It is
drawn in the **accent** — the mark's ink — so it reads as the mark's stroke
rather than a third edge of the letter, and `nodePoints()` skips accent strokes
so the letter still reaches exactly P2, P3 and P4. `splitAccent()` returns the
two runs; `lockupSvg()` and the social card draw the foot as its own
accent-coloured path, **behind** the word ink — the foot meets the diagonal at
the baseline, so painting it last would put it on top of the letter and read as
crossing it rather than tucking behind it.

The **node device** (a knockout hole plus a ring at each corner) ships with the
mark: `markSvg()`, `tileSvg()` and `lockupSvg()` all draw it, and so does the
icon set. The knockout is a **mask**, not a disc of ground colour, so the hole
is real and reads on a transparent background (the favicon). In the rasterizer
it is an erasing disc, except on the opaque tiles and the card, where painting
the ground colour keeps the icon opaque. Pass `{ nodes: false }` for the bare
stroke. **No size opts out:** the device is kept even at 16px, where it is
texture rather than a readable ring — a mark with the device, however small, is
preferred to one without it. `favicon.ico` and `favicon.svg` both draw it.

The page reads the mark too: `src/lib/Wordmark.svelte` renders the nav lockup
from `lockupSvg()`, sized by a `height` prop (default 28px). The device is on
in the nav, as it is everywhere else. 28px is a sizing default, not a
device threshold: the word's thinner stroke makes its knockouts the smallest
elements on the page, and 28px keeps them near 1.9px. `mark.mjs` is not in the
type-checked program, so `brand/mark.d.mts` declares the surface the page
imports — update it if a signature changes.

In any lockup the mark is the first `b`, so the word beside it is `arbuz`,
never `barbuz`. Use `lockup()`, which places both parts and matches the bowls
and baseline.

Reasoning and the full argument: `docs/DESIGN-NOTES.md`, "The mark".

## The social cards

`static/og/<slug>.png` — one card per app, 1200×630, served from the hub. The
apps reference them by absolute URL, so the cards live here and nowhere else.

Generated by `brand/generate-og.mjs` (`npm run og`). CI runs `npm run og:check`
and fails on drift. **Edit the template, never the PNGs.**

**Why a second generator.** `generate-icons.mjs` rasterizes the mark with a
hand-rolled renderer that draws strokes. A card also carries an app icon and, for
two apps, type — neither is a stroke. So the cards go through `resvg`, with the
two brand faces vendored under `brand/fonts/` as **static instances**, because
resvg does not instance variable axes and would otherwise render at the default
weight.

**The template:** night ground, a 13% accent glow, the app's icon at 188px with a
42px radius, the name in Bricolage 800 at 56px, and the lockup at 132px in the
bottom-right corner as the credit — the credits-line rule, drawn.

**The tagline is not universal.** It appears only where the name does not say
what the app is: `byom` → *real world maps*, `the stylus` → *for 3CB gurus*.
`match the gatherer` and `digitofono` carry the name alone, and the block sits
22px lower so it stays centred without one.

**No `og:site_name` on an app page.** The apps are their own identities, not
pages of the barbuz site. The credits line is the only brand they share, and
naming the site `barbuz` claims more than a credit does. The hub does not set it
either — its `og:title` is the identity.

**The tile question.** Three of the four icons already sit on the ground —
match's background is exactly `#0a0e17`, digitofono's `#0b0d12`, the stylus's is
transparent — so there is nothing to drop. byom's icon is a solid `#1d4ed8`
square, and it stays: that square is the app's identity, not a container around
it.

Icons are copies under `brand/app-icons/`; its README records where each came
from and the licensing note on the stylus art. If an app changes its icon, copy
the new file and run `npm run og`.

The hub's own card is separate: `static/og.png`, drawn by `generate-icons.mjs`
because it is the lockup alone — no icon, no type, nothing the hand-rolled
rasterizer cannot do.

## The element kit (frozen, experimental — not shipping)

`brand/elements.mjs` is a reusable element library for other projects. It is
**frozen at nine elements and marked experimental**: nothing imports it and no
app consumes it. Do not polish or extend it on spec — grow it from a real screen
that needs an icon.

The core set names a UI verb: `chevron`, `play`, `caret`, `arrow`, `check`,
`cross`, `dot`, `ring`, `progress`. Shapes that name no screen were dropped
rather than kept as dead geometry.

These are **not** cut from the `b`; they apply the mark's *grammar* to other
shapes:

1. **An edge bends iff it is a diagonal.** Axis-aligned edges stay straight,
   diagonals bulge by the shared `K`. Applied in one place (`edges()`), so an
   element is just a list of points.
2. **45° discipline** on every bulged edge, like the mark's diagonal.
3. **Nodes on corners** — the corner device is available on any element. A
   filled element (`play`) has no stroke, so the device sizes from the kit
   default instead, or its radii would be zero.

`check` and `cross` are deliberately straight (`orthogonal: true`); a bend on a
tick reads as a wobble.

The viewBox is padded to cover the ink — a round cap reaches half a stroke past
the nominal box, and a node ring a little further — so nothing is clipped.

`npm run elements:check` asserts the rules and the emitted geometry. It is not a
CI gate — run it by hand when the module is touched. Kit rationale:
`docs/DESIGN-NOTES.md` → "The element kit".

## Paths: one `M` per run

`strokedPath()` in `mark.mjs` turns a list of strokes into an SVG `d`. A stroke
carries only its two endpoints, so each contributes a bare `L`/`Q` that assumes
the pen already sits on its start — true only while the strokes form **one
continuous line**. One letter is; a **word is not**, and neither is an element
like `arrow` or `cross`. Drawn without a fresh `M`, the pen travels straight
across the gap and the shape fuses.

`strokedPath()` starts a subpath wherever the pen jumps, and both `mark.mjs` and
`elements.mjs` share it. `npm run mark:check` and rule 4 of `elements:check`
assert one `M` per run, so a future multi-run shape cannot regress silently.

## Basemap tiles (the Journey map)

The Journey map reads a Protomaps vector tileset over PMTiles, so its base layer
is an external dependency. Use the stable mirror:

```
pmtiles://https://data.source.coop/protomaps/openstreetmap/v4.pmtiles
```

**Never pin a dated Protomaps build.** `build.protomaps.com/<date>.pmtiles` keeps
only the last week of daily builds plus the latest build of each patch version;
older dates 404. A pinned date is a delayed failure, not a stable pin. If the
basemap disappears but the country outlines and journey line still draw, the
tileset is the first thing to check — those come from a separate GeoJSON source,
so the map looks like a styling bug while the real cause is a dead URL.

The mirror is a large archive (~135 GB), but PMTiles is range-addressed, so the
browser fetches only the byte ranges for the tiles in view. It serves
`access-control-allow-origin: *` and `accept-ranges: bytes`, both required for
the browser to range-read it.

The style's `source-layer` names (`earth`, `landcover`, `landuse`, `roads`,
`water`, …) must match the tileset's schema. They match this mirror exactly. If
you change the tileset, check the schema with `pmtiles show <url>` first.

The sprite and glyphs assets (`protomaps.github.io/basemaps-assets/…`) are
path-versioned (`/v4/`), not date-versioned, so they are stable.

If a fully self-hosted basemap is ever wanted, `pmtiles extract` cuts a small
global or regional archive — a world z0–5 extract is ~15 MB, which removes the
external dependency entirely. Not done because it adds a build step.

### Loading order and the reveal

The base layer is the slow part, so it starts on **page open**, not on scroll.
The country outlines and the journey line are the fast part, and they wait until
the map is scrolled into view, so the reader sees the reveal rather than finding
it already finished when they arrive.

The split is in `JourneyMap.svelte`: `map.on('style.load')` sets `styleLoaded`,
and `maybeReveal()` runs the reveal once both `styleLoaded` and the map's own
`getBoundingClientRect()` says it is in view. It runs on style load, on `scroll`
(captured, so it catches the `.face` scroll container) and on `resize`.
`journeyRevealed` makes it idempotent.

**It is gated on the style, not on `map.on('load')`.** `load` also waits for the
first base tiles to *render*, and the outlines need no tile at all — gating on it
puts the outlines behind the slowest thing on the page.

The outlines are also **prefetched** on `requestIdleCallback` (falling back to a
timer where that is unsupported), so the network round trip is already spent by
the time the reader scrolls down.

The reveal is choreographed in three beats, because the order carries the story:
**Italy, then the route drawing west to east, then Australia.** The timings are
`ITALY_HOLD_MS`, `LINE_DRAW_MS` and `LINE_SEGMENTS` at the top of the component.

The route is **one layer**, not one per segment. It is a single `line` layer with
`line-gradient` over `line-progress`, and the animation grows the source's
coordinates one step per frame. Truncating the geometry (rather than using
`line-trim-offset`, which this MapLibre does not have) keeps `line-progress`
relative to what is drawn, so the gradient stretches smoothly and lands exactly
on the final ramp.

The remaining floor is the basemap's own tile loading, which is a separate
dependency.

### The country fill is hover-only

Hovering the country *name* in the prose fills that country on the map; leaving
clears it. The fill is a hover affordance, not a selection state — clicking a
name flies the map there and deliberately does **not** fill, or the country
would stay painted after the pointer left.

The handlers are on `pointerenter` / `pointerleave`, not `mouseenter` /
`mouseleave`, and they bail unless `pointerType === 'mouse'`. Touch fires an
emulated `mouseenter` on tap and no `mouseleave` until something else is tapped,
so a mouse is the only input with a meaningful "still hovering" state.

### The country outlines are vendored

`static/geo/italy-australia.geojson` holds exactly the two outlines the map
draws — **~329 KB of JSON, ~102 KB gzipped**. It is generated by
`npm run outlines` (`scripts/build-country-outlines.mjs`) from
`datasets/geo-countries`, coordinates rounded to 4dp, and committed. Regenerate
it only if the source or the country list changes; it is not a build step.

Serving it from our own origin makes it cacheable indefinitely and immune to
upstream rot — the same reasoning that keeps the papers in `static/papers/`.
The upstream world dataset also carried a five-minute cache and required parsing
all 258 countries to draw two. When sizing a payload, measure the transferred
bytes (`content-encoding` in hand), not the parsed size.

`getCountryBoundary(name)` takes the plain `name` field from the extract.

The tileset cannot supply these outlines for free: its `earth` layer is one
unnamed landmass per tile, so there is nothing to select a country by.

## Conventions

- The persona is resolved from the URL query (`?leo`), not the route.
- Cross-face links are `?leo` / `?barbuz` with `preventDefault` and
  `setPersona(...)`, so they flip without a reload. **They carry no `↗`** — a
  flip stays on the site, and the arrow means leaving it. Both faces put their
  cross-face link **at the foot of the page**, so the pair is symmetric by
  position: barbuz's closes its About (its last section), Leo's sits in a
  headless `.section--aside` above Contact. The tip jar is the **second
  paragraph of About**, not a section of its own: About has to stay the last
  section so the cross-face link keeps closing the page.
- **A flip drops the URL hash.** `setPersona` writes `/?leo` / `/` with no
  `#anchor`: a flip is not a jump to a section, and the anchor belongs to the
  face being left, so it must not survive the turn.
- The two footers share one shape: name · `github.com/barbuz` · year.
- **The apps share a credits line, not a layout.** Every app with a page carries
  "made by barbuz" linking to the hub; where it sits is the app's own call. Each
  app keeps its own chrome and identity. The Firefox extension is the exception:
  no line in the UI, because a line there proves nothing a fork could not copy;
  its `developer` and `homepage_url` manifest fields carry the credit instead.
- State lives in `src/lib/persona.svelte.ts` (`$state` runes), shared by the
  toggle and the flip shell.
- `JourneyMap.svelte` is imported in the browser only — MapLibre touches
  `window` at import time.

## The Leo portrait

`static/leo-ghignone.{webp,jpg}` is the portrait in the About section — the only
photograph on the site, and only on the Leo face. A photo belongs to the warm
face: barbuz's identity is the **mark**, and a portrait there would compete with
it. Leo's identity is a person, and the face needs the human.

It sits **beside the prose, on the right**, uncropped (0.96 aspect). The image is
downsampled to 704px (2× the 320px display slot) and served through `<picture>` —
WebP at 69 KB, JPEG fallback at 92 KB. Framing is untouched.

`loading="eager"` is deliberate: it is above the fold, so lazy would hurt LCP.
Explicit `width`/`height` come from the **resized** file (704×732), not the
original, or the aspect-ratio hint would be wrong.

The photo column is `clamp(14rem, 24vw, 20rem)`, not a fixed 20rem. A fixed
column squeezes the prose to ~45 characters just above the 60rem breakpoint;
clamping lets the photo yield first, so the text holds ~71ch at 960px while
desktop still gets the full 320px.

Below 60rem the two stack and the photo **leads**, so the face introduces the
section before the words do. `order: -1` does it, reset to `0` inside the
two-column query — without the reset the photo takes column 1 on desktop and
swaps sides. The reveal delays follow the same order: the photo is at `0s` and
the prose at `0.08s`, so the photo animates first when stacked. On desktop both
sit side by side, where the stagger is barely visible either way.

The 0.0186 CLS is **not** from this photo and **not** from the nav. It is the
Google Fonts fallback→real swap reflowing the hero text; blocking the font
request takes it to 0. See `docs/DESIGN-NOTES.md` → "The cost: font swap and
CLS".

## The barbuz cards

The app and tool cards on the barbuz face (`BarbuzFace.svelte`, rendered by one
`{#snippet card}`) each carry **two destinations**: the app itself, and its
source on GitHub.

Because two anchors cannot nest, the card is an `<article>`, not one big `<a>`.
The "open ↗" link is stretched over the whole card by `.card__go::after`, so a
click anywhere opens the app; the GitHub button sits above it (`.card__repo`,
`z-index: 1`) so it stays its own click. The decorative `.card::after` glow is
`pointer-events: none` so it cannot swallow either.

The GitHub button is **icon only** (`lucide-svelte`'s `Github`), so it adds no
words to the card. It therefore needs an explicit accessible name —
`aria-label="Source for <app> on GitHub"` — since there is no visible text to
borrow one from. Card data lives in the `apps` / `tools` arrays: `tag`, `name`,
`href`, `repo`, `body`. Adding a card means adding a row, not markup.

The tags name **what each app is**, not the technology behind it
(`real world maps`, `music pad`, `MTG daily game`, `for 3CB gurus`), and are
lowercase labels per `docs/VOICE-NOTES.md`.

## The persona switcher

`PersonaToggle.svelte` starts **icon only** — a moon and a sun on a sliding
thumb, with no words. It is meant to read as an Easter egg: the glyphs hint that
the site has two faces without explaining the trick. `press F to flip` (the
`.hint`) is the discoverable path.

**After the first flip the words come in.** `persona.hasFlipped` puts a
`.flipped` class on the toggle, and the `barbuz` / `Leo` labels expand beside
the glyphs (`max-width` 0 → 6rem, so the width eases open). A visitor who has
crossed over can then see which face they are on and which one they came from —
the Easter egg is spent, and finding the way back matters more than the trick.
The labels are `aria-hidden`; the accessible name does not depend on them.

The switch widens from ~95px to ~212px when the labels appear, and the Leo bar
carries four links plus the name, so on a middling screen they do not fit on
one row. `.leo-right` therefore wraps: the links drop to a second line rather
than overflowing (measured clean from 320px to 1440px). The links keep their
place in the reading order, so no markup changes with it.

The **accessible** words are always present: the `<button>` keeps
`role="switch"`, `aria-checked`, and a live `aria-label` (`Switch to Leo` /
`Switch to barbuz`).
Do not add a `title` — the visible labels are the discoverable path, and a
tooltip would only repeat them. Styling for it is in `src/app.css` under
`.switch*`.

It lives **inside each face's nav**, not in fixed chrome over the page. That is
deliberate: the switch is part of the page, so the flip rotates it along with
everything else and the whole thing reads as one sheet turning over. A fixed
switch would hang still while the page turned under it.

Each face renders its own copy, on the **opposite end of the bar** — barbuz
leads with it, Leo trails with it — so a flip swaps the switch with the other
face's name and mirrors the bar. The inactive face is `inert`, so the
duplicate is not reachable. If you add a face, put a toggle in its nav too, or
the switch will vanish on that face.

The `--c-*` chrome tokens it reads are emitted on `.face--*`, alongside the
face's colours, **not** on `html[data-persona]`. That is load-bearing: keyed on
the global persona, both switches would recolour the instant a flip began, and
the outgoing one would pop bright mid-turn. The switch must keep its own face's
colours for the whole rotation, so it stays a still picture of its face.

The barbuz switch is also **mirrored** (`.face--barbuz .switch`,
`transform: scaleX(-1)`), so a flip turns it over rather than showing the same
arrangement twice — moon and sun trade sides. The glyphs and the labels are
counter-mirrored so they stay upright.

The only `html[data-persona]` rule in `src/app.css` is the `.flipper` rotation
itself. Keep it that way: nothing the switch draws should depend on the global
persona.

## The Leo nav carries four links, not seven

The Leo bar is the tight one: a name on the left and, on the right, the switch
plus the links. It carries **About · Experience · Publications · Contact** —
four landmarks, not one link per section. A nav that mirrors every `h2` is a
table of contents, and a label must not restate its own heading. The dropped
sections (Core Expertise, Community, Journey) sit beside a kept one, so they are
cheap to reach.

Four links is also what fits. With the switch's labels showing (§ the persona
switcher) seven links overflow the bar below ~1010px; four fit, and `.leo-right`
wraps the links to a second line in the ~565–740px band rather than overflowing.
Keep the links in the markup's reading order if you edit them — the wrap is CSS
only, so the order is what the wrap follows.

## Section heads: one eyebrow each

On the barbuz face every section head carries an eyebrow, so the slot is a rule
rather than a one-off. Apps is `give them a try`, Tools is `niche by design`.
Both are lowercase labels — the CSS uppercases them, per the label register in
`docs/VOICE-NOTES.md`.

The eyebrow must not restate its own `h2`. The heading is the load-bearing part
(it is the nav label and the section anchor), so when the two collide, rewrite
the eyebrow.

`.section__head` is `space-between` with baseline alignment, so the eyebrow sits
opposite the `h2`. A longer eyebrow wraps under itself at phone widths and that
is fine — it stays left-aligned under the heading with the rule below.

## The Leo CV sections: Experience, Publications, Community

Three CV-style sections, all built from `cv_ghignone.tex` in the repo root (the
author's real CV).

**Order: About · Core Expertise · Experience · Publications · Community ·
Journey · Contact.** The sequence is claim → evidence → person → invitation.
Core Expertise elaborates the hero's claim; the three `cv-list` sections run
contiguously; Journey closes the narrative. The nav mirrors this.

- **Experience** — `#experience`, after Core Expertise. Three roles. Because
  there is no link, the words carry the credibility: each entry names the domain
  and one concrete thing. The CV holds the full history.
- **Publications** — `#publications`, after Experience. Newest first. All
  four full texts are **self-hosted** under `static/papers/` (served at
  `/papers/…`), not linked to the publisher — publisher PDF URLs rot, as the
  Protomaps tileset taught us. The author is an author on all four. **Licences
  differ:** three are CC BY 4.0, and the 2023 conference paper is the author's
  own version (IEEE copyright, not CC BY), flagged by *"· author's version"* on
  that entry's meta line. Never host a publisher's typeset PDF that is not open
  access. The section head links to the author's Google Scholar profile.
- **Community** — `#community`, after Publications. FOSS4G organising (2024,
  2025, both linked) and ON Prime / CSIRO (the ForeSight project, linked).
  ForeSight lives here, not in Experience.

Each publication title carries a **`PDF` tag**, not the `↗` external-link
suffix: the files are ours, served from `/papers/`, so `↗` would say "you are
leaving the site" when you are not. The tag names the file instead. See
`docs/VOICE-NOTES.md` → Mechanics.

Experience and Community share the `cv-list` / `cv-item` / `cv-when` / `cv-body`
classes and a 6rem year rail; Publications reuses the same shape via `pub-list`.
The rail collapses to one column under 640px. **No `↗` on an entry that is not a
link** — the only `↗` in these sections are on the real external links.

## Spelling is Australian English

Decided in `docs/VOICE-NOTES.md` and applied across the prose: `-ise` / `-yse` /
`-our` / `-re`. So `optimised`, `normalise`, `analyse`, `colour`, `centre`.

Two carve-outs, and they matter when editing:

- **Identifiers keep their spelling.** CSS `color`, `backgroundColor`,
  `theme-color`, DOM APIs and JSON keys are not prose. Do not "fix" them.
- **Generated files are not hand-edited.** `brand/tokens.css` and
  `brand/tokens.js` come from `brand/tokens.json`; edit the JSON and run
  `npm run tokens`.
