# The brand

What the identity is, what each app takes from it, and what needs particular
care in each one. This is the current state and the rules for changing it.

The palette and type reasoning is in [DESIGN-NOTES.md](./DESIGN-NOTES.md). The
wording is in [VOICE-NOTES.md](./VOICE-NOTES.md). The tokens and assets are in
[`brand/`](../brand/) — see [`brand/README.md`](../brand/README.md).

Turning a draft into an app: [NEW-APP.md](./NEW-APP.md) is the build guide, with
the bootstrap snippets and the checks.

## The system

Two personas, one accent hue.

| | barbuz | Leo |
|---|---|---|
| Ground | night `#0A0E17` | day `#FAF8F3` |
| Temperature | cool | warm |
| Accent | `#3D7BFF` | `#1D4ED8` |
| Type | Exo 2 800 | Instrument Serif over Instrument Sans |
| Where | `/` (default) | `?leo` |

Shared: JetBrains Mono, the four-point mark, Australian English.

The rules a new colour or component has to survive:

- **Night is cool, day is warm. Blue is the one colour that crosses both.**
- All text pairs meet WCAG AA. Hairline borders sit below 3:1 on purpose and
  must switch to the accent if they ever carry meaning.
- **One serif, one weight.** Instrument Serif ships 400 only, so Leo's display
  weight is 400 and the serif stays a display face. Do not add a second serif
  or a bold Leo display.
- **Mono is the thread.** JetBrains Mono is the same on both faces and is what
  makes them read as one site.

## Where the brand lives

| File | What it is |
|---|---|
| `brand/tokens.json` | The source of truth for colour, type, motion, radius and space. Edit only this. |
| `brand/tokens.css`, `brand/tokens.js` | Generated. Never hand-edit. |
| `brand/mark.mjs` | The mark's geometry and the SVG builders. |
| `brand/generate-icons.mjs` | Rasterizes the mark into the favicon and icon set. |
| `brand/generate-og.mjs` | Renders the social-card template: the compact 512 square and a 1200×630 card. **Parked** — no app points at its output; it is kept as the reference for the frame's numbers. |
| `brand/app-icons/` | Copies of each app's own icon, the parked generator's inputs. |
| `static/papers/` | The Leo face's publications, self-hosted. |

```bash
npm run tokens          # regenerate tokens.css + tokens.js
npm run tokens:check    # CI: fail on drift
npm run icons           # regenerate the favicon and icon set
npm run icons:check     # CI: fail on drift
npm run mark:check      # CI: fail if a mark path draws across a gap
npm run og              # render the parked social-card template (hand-run)
```

## What every app takes

- The palette, as a **vendored copy** of `tokens.css` / `tokens.js` with a
  header naming the source. Not an npm package.
- The type stack, unless the app deliberately opts out.
- Day/night, resolved from a stored choice or the OS preference before first
  paint, and persisted when chosen manually.
- The voice from `docs/VOICE-NOTES.md`, written in the app's own register.
- The **credits line**: "made by" followed by the lockup, linking to the hub.
  Placement is the app's own call.
- A social image **served from the app's own repo** at `<app>/og.png`: 512×512,
  the app's icon at 384px on the `#0a0e17` ground, 64px inset, ~86px radius. The
  frame is shared; the image is the app's.
- An **MIT licence**: a `LICENSE` file and a `"license": "MIT"` field. The apps
  are MIT; the hub's code is MIT too, but its content and brand assets are
  excluded in `NOTICE`.

**Not shared:** layout, chrome, and icons. Each app keeps its own icon — the
shared `b` is the hub identity, not an app mark.

## Per-app attention

| App | What it takes | Particular attention |
|---|---|---|
| `match-the-gatherer` | Tokens, type, day/night, credit, OG card | The reference port: full stack, nothing special. |
| `byom` | Tokens, type, day/night, credit, OG card | Its icon is a solid `#1d4ed8` square. Keep it — that tile is the app's identity, not a container. The OG card carries a tagline. |
| `digitofono` | Tokens, type, day/night, credit, OG card | Keeps its expressive UI. The OG card is name-only. |
| `the-stylus` | Voice, credit, footer links | Deliberately light-touch: keeps its own sky-blue palette and system font, and does not take the tokens. The only shared elements are the credits line and its mark. The OG card carries a tagline. Its art is permitted fan content — see `brand/app-icons/README.md` for the licence note. Brand work is merged to staging (`the-stylus-staging`); production follows the monthly merge. |
| `firefox-data-tracker` | Icons from the shared mark, manifest credit | Not branded UI: Firefox's own palette and type, dark only, no credits line. The credit is in the manifest — `developer` (name + hub URL) and `homepage_url` — which `about:addons` and the AMO listing show. |
| this hub | Everything | Source of truth. Hosts the tokens, mark, OG cards and papers. |

## Rules that are easy to break

- **A credits line, not a shared layout.** Every app with a page carries the
  lockup credit — "made by" followed by the lockup — linking to the hub. Where
  it sits is the app's call; each app keeps its own chrome and identity. An
  extension has no page to put a line on, so it uses its manifest instead.
- **No `og:site_name` on an app page.** The apps are their own identities. The
  credits line is the only brand they share; naming the site claims more than a
  credit does. The hub does not set it either — its `og:title` is the identity.
- **Tokens are vendored, not packaged.** Revisit only if drift becomes a
  problem.
- **Never host a publisher's typeset PDF that is not open access.** The papers
  in `static/papers/` are the author's own versions or CC BY. Publisher URLs
  rot, which is why the copies live here.
- **Pin the basemap to the stable mirror**, never a dated Protomaps build.
  Details in [`PAGE-NOTES.md`](./PAGE-NOTES.md) → "The Journey map".
- **Content before layout.** Settle the words, then build around them. Do not
  finalise a layout against placeholder text.
- **Labels do not restate their heading.** An eyebrow, nav label or tag must
  add something; if it repeats the `h2`, rewrite the label. A nav carries
  landmarks, not one link per section.
- **Australian English**, except identifiers and generated files.

## Adding an app

The full brief is [NEW-APP.md](./NEW-APP.md): reading path, bootstrap snippets,
credits line, the cross-repo card steps and the acceptance checks. The short
version:

1. Copy the tokens in as a vendored file with a source header.
2. Apply the type stack, or record why the app opts out.
3. Write the copy in the app's register, following `VOICE-NOTES.md`.
4. Add day/night, resolved before first paint.
5. Add the credits line and a link back to the hub.
6. Copy the app's icon into `brand/app-icons/` and run `npm run og`.
7. Declare the card with an absolute `og:image` and **no** `og:site_name`.
8. Re-check contrast against that app's actual backgrounds.
9. Link the app from the hub's `apps` / `tools` arrays in
   `src/lib/BarbuzFace.svelte`.

Do not copy the hub's layout. The brand is colour, type, voice and motion — not
section order.
