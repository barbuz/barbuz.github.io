# barbuz.github.io — working notes

Notes for anyone, human or agent, working in this repo. The site is the source
of truth for the brand.

**Working on a different repo and applying the brand?** Read
[`docs/NEW-APP.md`](docs/NEW-APP.md) instead. This file is about the hub.

## Repos

- `barbuz/barbuz.github.io` — this repo. The personal site (SvelteKit +
  Tailwind, `adapter-static`, deployed to GitHub Pages by
  `.github/workflows/deploy.yml`). Source of truth for the brand.
- `barbuz/match-the-gatherer` — Svelte + Vite PWA (MTG daily game).
- `barbuz/firefox-data-tracker` — Firefox extension, no build step. Its icons
  come from the shared mark; its UI keeps Firefox's own palette and type and is
  deliberately not branded. It carries the credit in the manifest (`developer`,
  `homepage_url`) rather than in the UI. Listed on the hub as a tool.
- Sibling apps: `byom`, `digitofono`, `the-stylus` (working repo
  `the-stylus-staging`).

## Docs

`docs/` holds the brand notes. **None of it is served by the site**: the Pages
workflow uploads only the `build/` artifact produced by `adapter-static`, so
nothing in `docs/` reaches the public site. Do not move it into `static/`.

| File | What it is |
|---|---|
| [`docs/BRAND.md`](docs/BRAND.md) | The system, what every app takes, per-app attention, the rules |
| [`docs/NEW-APP.md`](docs/NEW-APP.md) | Turning a draft into a barbuz app: bootstrap, credits, card, checks |
| [`docs/DESIGN-NOTES.md`](docs/DESIGN-NOTES.md) | Palette, type and mark: values, measurements, how to change them |
| [`docs/VOICE-NOTES.md`](docs/VOICE-NOTES.md) | The two registers and the shared rules for all copy |
| [`docs/PAGE-NOTES.md`](docs/PAGE-NOTES.md) | How the hub's page is built, one section per component |

Start by task:

- new app or conversion → `docs/NEW-APP.md`
- tokens, type or mark values → `docs/DESIGN-NOTES.md` and `brand/README.md`
- any copy → `docs/VOICE-NOTES.md`
- editing a hub component → `docs/PAGE-NOTES.md`
- cross-app brand state → `docs/BRAND.md`

## Build and run

```bash
npm ci
npm run dev      # local dev
npm run build    # static output in build/
npm run check    # svelte-check
npm run preview  # preview the production build
npm run og       # re-render static/og/icons/data-tracker.png (the extension)

bash brand/check-icon-drift.sh   # compare the icon copies with the app repos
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

**Type does the split the palette cannot.** barbuz is Exo 2 at 800;
Leo is Instrument Serif over Instrument Sans, with `--font-display-weight: 400`
because that serif ships one weight only. JetBrains Mono is shared and is what
makes the faces read as one site. Do not add a second serif or a bold Leo
display. Reasoning and measurements: `docs/DESIGN-NOTES.md` → "Why this pairing".

The fonts load from Google Fonts with `display=swap`, so the fallback→real swap
is the whole of the CLS (0.0186 desktop, 0.0222 mobile). It passes; it is
recorded, not fixed. If you measure it, remember both faces stay in the layout
tree, so scope the measurement to one face. Details: `docs/DESIGN-NOTES.md` →
"The cost".

The active persona is the `data-persona` attribute on `<html>`, set before first
paint by the script in `src/app.html` so there is no flash. That script also sets
`html.js`, the gate for the scroll reveal.

## The page

Component detail is in [`docs/PAGE-NOTES.md`](docs/PAGE-NOTES.md). The rules
that are easy to break live here:

- **The scroll reveal is gated on `html.js`** and is a **scroll-driven check,
  not an `IntersectionObserver`**: an observer never fires when an anchor jump
  takes an element from below the viewport to above it. It listens on
  `document` with `capture: true`, because the faces are the scroll containers.
- **The mark is the `b`**, its node device ships everywhere, and any lockup is
  `arbuz` beside the mark, never `barbuz`.
- **The Journey map pins the stable Protomaps mirror**, never a dated build. If
  the basemap vanishes but the outlines and route still draw, check the tileset
  before the CSS.
- **The persona switch lives inside each face's nav**, reads its `--c-*` colours
  from `.face--*` and not from `html[data-persona]`, and the inactive face is
  `inert`.
- **Section heads carry one eyebrow that does not restate the `h2`**, and a nav
  is landmarks, not one link per section.
- **Papers in `static/papers/` are self-hosted.** Never host a publisher's
  typeset PDF that is not open access; the `PDF` tag replaces `↗` on those
  entries.
- **`/feedback/` is the one intake for every app, and the app is in the
  title.** The heading reads **feedback for** and then a chip of the app's icon
  and name, in the title's own type at about half its size, outlined in the
  accent: a border that says "this is a control" carries meaning, and the
  hairline is deliberately below 3:1. The chip opens a menu of every app plus
  **barbuz** — the hub itself, generic feedback, and the default when the URL
  names nothing — and choosing writes `?app=<slug>` back to the URL. Under it
  the reader chooses **report a bug** or **tell me something**; the prompt
  follows the mode: *what happened*, or *what do you want to tell me*. **The
  mode sits above the lede**, because the lede is the one piece of copy the mode
  rewrites: a consequence cannot be printed above the control that changes it.
  Both are linkable: `?app=<slug>` names the app and `?kind=note` opens **tell me
  something** instead of a bug report, so an app can offer "say hello" as a link
  as well as "report a bug". The default mode is left out of the URL, and
  switching either control rewrites the query with the other one kept.
  **Only a bug report carries attachments** — referrer, browser and viewport, each shown
  before sending and excludable, plus the app's log. It is a standalone page
  like `/thanks`: `noindex`, no flip shell.
- **Switching the app moves the log with it, and only with it.** A log belongs
  to the slug that wrote it: it is held with that slug, shown only while that
  app is the one being reported on, and taken out of `localStorage` as soon as
  the reader switches away, though kept in memory so switching back finds it.
  One app's log cannot ride on another's bug, and a reload cannot resurrect it.
- **`src/lib/apps.ts` is what makes the chip possible.** It holds, per slug,
  the display name, the icon (absolute `https://barbuz.github.io/<slug>/og.png`,
  the app's own art on the brand ground, so it needs no tile; the extension's is
  `/og/icons/data-tracker.png`, local because it has no site)
  and a placeholder in the app's voice — slightly silly on purpose, because the
  page is asking a person to describe a broken thing. It is **not** the hub's
  list of record; that one is in `BarbuzFace.svelte`. A slug missing here is not
  an error: the page names it as the slug itself, lists it first in the menu, and
  uses a plain placeholder, so the two lists can drift without breaking.
- **Delivery is Web3Forms.** A `POST` of JSON to `api.web3forms.com/submit`
  with the site's `ACCESS_KEY` at the top of the component, which turns the
  submission into mail. The key is public by design and belongs to one
  destination address, so it is not kekomago's. **The whole report travels in
  one `message` field** — what the reader wrote, a rule, then the attached
  detail — because split across fields the service prints them in its own
  order, which puts the log above the sentence that explains it. The `subject`
  names the app. A rejected or unreachable POST falls back to "copy the
  report", which is the only path that needs no third party. No analytics, no
  cookies, no required email — that is the point of the page, not an oversight.
- **Pictures go by mail, and the log rides along while it fits.** A `mailto:`
  link under the field composes the report for the reader's client, which is the
  only attachment UI the page has: a form POST cannot carry a file, and
  Web3Forms' uploads are a paid feature. The log goes in the body while the
  whole URL stays under 1800 characters — the ceiling older mail handlers
  assume — which covers every app's snapshot (byom's library log is a 1.1 KB
  URL, a map's diagnostic with two points 1.4 KB) and excludes a ring buffer
  (the stylus's 42 KB). Past the ceiling a mail URL would be truncated, which
  drops the log without saying anything, so the platform decides how to keep
  it. A desktop mail client can only be handed a body: the log is downloaded on
  the mail click and the draft's bracketed line says to attach it. A phone has
  a share sheet that carries the file itself, so the link reads **share it** and
  nothing downloads — a download started on the same tap as a `mailto:` lands
  only when the reader comes back from the mail app, which reads as a log that
  never arrived. The phone is `hover: none` and `pointer: coarse` *and*
  `navigator.canShare` with the file. A phone with nothing to hand the file to —
  Firefox for Android has no Web Share, and Chrome for Android answers
  `canShare` with a yes and then refuses the file with `NotAllowedError` — saves
  the log and opens the draft 700 ms later, in the same tap. There is no
  download-finished event, so that wait is a guess at how long the browser needs
  to take the file; the hint says what happened, and the link stays a plain mail
  link, so a second tap opens the draft with no second download. It is a route
  for one job, not a second delivery path.
- **An app attaches its log through `localStorage`.** The apps share
  `barbuz.github.io`, so an app writes `barbuz_feedback_attachment`
  (`{app, at, version, label, text}`) on an explicit "send feedback" click and
  links to `/feedback/?app=<slug>` (`&kind=note` for an invitation rather than a
  report); the page reads it, frames it, and lets the reader read it, download
  it as a `.txt` (the name is the link), or untick it out of the report. There
  is no separate "remove": unticking is the only decision the reader has to
  make, and sending clears the key either way. A log that names its app is read
  whatever the URL says; one that does not is trusted only when `?app=` named an
  app, so it cannot follow a reader to a report about something else. The key is
  cleared once the report is sent. Contract and the-stylus example:
  `docs/NEW-APP.md` → "Handing over a log".

## The mark

The mark is the letter `b`, the one letter that touches all four corners of the
primitive. The primitive is a **graph on four points**: P1 the ascender tip
(reached by `b` only), P4 the right angle, P3 the shoulder, P2 the foot. Every
stroke in the system ends on one of those four, so containment is node-set
containment and it is exact. Of the four edges, three are axis-aligned and stay
straight; **only the diagonal `D` bends**.

`brand/mark.mjs` is the source of truth. `nodePoints()` returns the four points;
the check is that `nodePoints(letterStrokes(c))` is the same three points for
`c` in `a r u z`.

The `z` is the one letter with a stroke outside the `b`'s vocabulary: a **foot**
at the baseline, without which `H + D` reads as a `7`. It is drawn in the
**accent**, so it reads as the mark's stroke rather than a third edge, and
`nodePoints()` skips accent strokes. `splitAccent()` returns the two runs;
`lockupSvg()` draws the foot **behind** the word ink, because painting it last
would read as crossing the letter.

The **node device** (a knockout hole plus a ring at each corner) ships with the
mark: `markSvg()`, `tileSvg()`, `lockupSvg()` and the icon set all draw it. The
knockout is a **mask**, not a disc of ground colour, so the hole is real on a
transparent background. In the rasterizer it is an erasing disc, except on the
opaque tiles and the card, where painting the ground keeps the icon opaque. Pass
`{ nodes: false }` for the bare stroke. **No size opts out**, not even 16px.

Page-side detail (the `Wordmark` component, the 28px default and
`brand/mark.d.mts`) is in `docs/PAGE-NOTES.md` → "The mark on the page".
Reasoning and the full argument: `docs/DESIGN-NOTES.md` → "The mark".

## The app icons

Each hosted app serves its own square from its own repo:
`https://barbuz.github.io/<slug>/og.png`, 512×512, the app's icon at 384px on the
night ground. The icon is the app's, **the frame is the hub's**, and
`brand/generate-og.mjs` is the reference for its numbers. `/feedback/` draws a
hosted app's square in its heading chip at 48px and in the app menu at 24px, by
**absolute URL** — the same request as a path in production, and one that still
resolves in a local build, where the app's deployment is the only copy. A square
keeps Discord's default thumbnail from cropping.

**The hub serves exactly one square**: `static/og/icons/data-tracker.png`, for
the Firefox extension, which has no site of its own to render one.

**The per-app 1200×630 cards are gone.** Nothing embedded one: the apps point at
a square, and the hub's own card is `static/og.png`, a different image from a
different generator (`generate-icons.mjs`). Do not bring the cards back without a
page that uses one.

That one is rendered by `brand/generate-og.mjs` (`npm run og`); CI runs
`npm run og:check` and fails if it is stale. **Edit the template, never the
PNG.** Icons are pins in `brand/app-icons/`: the reference art for the frame, and
what a daily workflow compares with the app repos (`brand/check-icon-drift.sh`,
which is also what you run by hand). When it fires, copy the new file into
`brand/app-icons/` and let the app re-render its own square. Adding or changing
an icon is a cross-repo job: the image is the app's, the frame is this repo's.
Steps and the tile question: [`brand/README.md`](brand/README.md) → "The app
icons".

**No `og:site_name` on an app page.** The apps are their own identities. The
credits line is the only brand they share; naming the site claims more than a
credit does. The hub does not set it either: its `og:title` is the identity.

## The element kit

`brand/elements.mjs` is a reusable element library, **frozen at nine elements
and marked experimental**: nothing imports it and no app consumes it. Do not
polish or extend it on spec; grow it from a real screen that needs an icon. The
core set names a UI verb (`chevron`, `play`, `caret`, `arrow`, `check`, `cross`,
`dot`, `ring`, `progress`); the parked shapes are not kept.

`npm run elements:check` asserts the rules and the emitted geometry. It is not a
CI gate: run it by hand when the module is touched. Rationale and the two
invariants: `docs/DESIGN-NOTES.md` → "The element kit".

## Paths: one `M` per run

`strokedPath()` in `mark.mjs` turns a list of strokes into an SVG `d`. A stroke
carries only its two endpoints, so each contributes a bare `L`/`Q` that assumes
the pen already sits on its start, true only while the strokes form **one
continuous line**. One letter is; a **word is not**, and neither is an element
like `arrow` or `cross`. Drawn without a fresh `M`, the pen travels straight
across the gap and the shape fuses.

`strokedPath()` starts a subpath wherever the pen jumps, and both `mark.mjs` and
`elements.mjs` share it. `npm run mark:check` and rule 4 of `elements:check`
assert one `M` per run, so a future multi-run shape cannot regress silently.

## Basemap tiles

The Journey map reads a Protomaps vector tileset over PMTiles. Use the stable
mirror:

```
pmtiles://https://data.source.coop/protomaps/openstreetmap/v4.pmtiles
```

**Never pin a dated Protomaps build**; older dates 404. The style's
`source-layer` names must match the tileset schema. The load order, the reveal
choreography and the vendored country outlines are in
[`docs/PAGE-NOTES.md`](docs/PAGE-NOTES.md) → "The Journey map".

## Conventions

- The persona is resolved from the URL query (`?leo`), not the route.
- Cross-face links are `?leo` / `?barbuz` with `preventDefault` and
  `setPersona(...)`, so they flip without a reload. **They carry no `↗`**: a
  flip stays on the site, and the arrow means leaving it. Both faces put their
  cross-face link **at the foot of the page**, so the pair is symmetric by
  position: barbuz's closes its About (its last section), Leo's sits in a
  headless `.section--aside` above Contact. The tip jar is the **second
  paragraph of About**, not a section of its own, and a one-line link to
  `/feedback/` is the third: About has to stay the last section so the
  cross-face link keeps closing the page, and the maker face gets a route
  without a Contact button.
- **A flip drops the URL hash.** `setPersona` writes `/?leo` / `/` with no
  `#anchor`: a flip is not a jump to a section, and the anchor belongs to the
  face being left, so it must not survive the turn.
- The two footers share one shape: name · `github.com/barbuz` · year.
- **The apps share a credits line, not a layout.** Every app with a page carries
  the lockup credit ("made by" followed by the lockup) linking to the hub; where
  it sits is the app's own call. Each app keeps its own chrome and identity. The
  Firefox extension is the exception: no line in the UI, because a line there
  proves nothing a fork could not copy; its `developer` and `homepage_url`
  manifest fields carry the credit instead.
- **A bug link carries a log, and one log belongs to one screen.** Every app
  with a page carries a **Report a bug** that writes its log and then links to
  `/feedback/?app=<slug>`; the label says what the log is. An app with a second
  place a fault appears gets a second bug link with a log written for that
  screen — `byom`'s map menu carries the map's log (transform, points, the fix,
  the view) and its map list's footer carries the library log (every map, the
  section counts, storage) — because a report from the list cannot describe a
  transform it never had. A notes link (`&kind=note`) is the optional one and
  carries nothing: `byom`'s guide and `match the gatherer`'s info overlay have
  one, and `the-stylus` does not, because a session can fail while signing in,
  while the pod list loads or inside a deck, so both of its links are bug
  reports. Detail: `docs/NEW-APP.md` → "Where the link goes".
- State lives in `src/lib/persona.svelte.ts` (`$state` runes), shared by the
  toggle and the flip shell.
- `JourneyMap.svelte` is imported in the browser only: MapLibre touches
  `window` at import time.

## Pull requests

Open pull requests; never merge them. Merging is the owner's call, even when
the checks are green and the branch is mergeable.

## Spelling

Australian English: `-ise` / `-yse` / `-our` / `-re`. Identifiers keep their
spelling (CSS `color`, DOM APIs, JSON keys) and generated files are not
hand-edited. The decisions and the carve-outs are in
[`docs/VOICE-NOTES.md`](docs/VOICE-NOTES.md) → "Spelling".
