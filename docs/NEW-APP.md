# Turning a draft into a barbuz app

Read this when applying the brand to a new app, or converting a first draft into
one. It is self-contained: the snippets are the ones the shipped apps use, and
the cross-repo steps are named as such. You do not need the hub's working notes
to follow it.

Canonical copy:
<https://github.com/barbuz/barbuz.github.io/blob/main/docs/NEW-APP.md>.

## What "a barbuz app" means

An app is branded when it takes all of these:

- **The palette**, as a vendored copy of the tokens (or a recorded opt-out, as
  `the stylus` has).
- **The type stack** for the face or faces it shows, or a recorded decision to
  opt out.
- **Day/night**, resolved before first paint and persisted when chosen (or a
  recorded fixed theme).
- **The voice** from [`VOICE-NOTES.md`](./VOICE-NOTES.md).
- **The credits line**: "made by" followed by the lockup, linking to the hub.
- **A social card**, served from the app's own repo at `<app>/og.png`.
- **An MIT licence**: a `LICENSE` file (copy one from an existing app: the
  standard text, © 2026 Leo Ghignone) and a `"license": "MIT"` field in
  `package.json`. Add a `NOTICE` excluding the app's icons, the barbuz mark and
  the vendored tokens. The hub's code is MIT; its content and brand assets are
  not.

It is **not**:

- The hub's layout or section order. The brand is colour, type, voice and
  motion; each app keeps its own chrome and identity.
- The shared `b` as the app icon. Every app brings its own icon; the mark is the
  hub's identity.
- A shared top bar or footer. The credits line is the only shared element.

Pick one face as the app's default. `byom` is Leo by default; `digitofono` and
`match the gatherer` are barbuz. The other face is one toggle away, and both
palettes ship in the vendored tokens.

## Read first

| File | What to take from it |
|---|---|
| [`BRAND.md`](./BRAND.md) | What every app takes, the per-app attention table, the rules that are easy to break |
| [`../brand/README.md`](../brand/README.md) | The token files, how to consume them, the chrome tokens, the icon and OG generators |
| [`../brand/tokens.css`](../brand/tokens.css) | The actual values and the `.face--*` blocks you are copying |
| [`VOICE-NOTES.md`](./VOICE-NOTES.md) | Every rule for the copy |
| [`DESIGN-NOTES.md`](./DESIGN-NOTES.md) | Accent and background contrast tables, the type pairing, the cost of the font swap |

## 1. Vendor the tokens

Copy `brand/tokens.css` into the app at `src/brand/tokens.css` (and
`brand/tokens.js` beside it if the app needs values in script: a canvas
renderer, a map style, the `theme-color` meta).

Put this header on the copy, before the generated-file banner:

```css
/* Vendored from barbuz.github.io — brand/tokens.css. Do not edit here.
   Source of truth: https://github.com/barbuz/barbuz.github.io/blob/main/brand/tokens.json
   Regenerate there with `npm run tokens`, then copy. */
```

Import it once at the app's entry, after any framework CSS:

```css
@import "./brand/tokens.css";
```

The tokens emit two blocks, `.face--barbuz` and `.face--leo`. Whichever class is
on `<html>` selects the palette, the shadows, the fonts and the display weight.
Everything below reads `var(--bg)`, `var(--text)`, `var(--accent)` and so on; do
not hard-code a hex.

**Never edit the vendored copy.** Change `brand/tokens.json` in the hub, run
`npm run tokens`, and copy the result. The app copy is a snapshot, not a fork.

## 2. Load the fonts

The tokens name the families; the app loads them. Use Google Fonts with
`display=swap`, with preconnects first:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Exo+2:wght@100..900&family=Instrument+Serif:ital@0;1&family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
  rel="stylesheet"
/>
```

Include only the families the app can show: a barbuz-only app needs Exo 2
and JetBrains Mono; a Leo-only app needs Instrument Serif, Instrument Sans and
JetBrains Mono; an app with a day/night switch needs both.

`brand/fonts/` in the hub holds **static instances for the OG rasterizer only**.
Do not ship them.

## 3. Resolve day/night before first paint

Set the default face on `<html>` so the page is sensible before the script runs
and with JS off:

```html
<html lang="en" class="face--barbuz">
```

Then resolve the stored choice or the OS preference in an inline `<head>`
script, before the first paint. This is the pattern the three shared-palette
apps use (`byom`, `digitofono`, `match the gatherer`):

```html
<script>
  (function () {
    var stored = null;
    try { stored = localStorage.getItem('yourapp:theme'); } catch (e) { /* storage blocked */ }
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored === 'dark' || (stored !== 'light' && prefersDark) ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.remove('face--barbuz', 'face--leo');
    document.documentElement.classList.add(theme === 'dark' ? 'face--barbuz' : 'face--leo');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a0e17' : '#faf8f3');
  })();
</script>
```

Use a namespaced storage key: `byom:theme`, `digitofono:theme`, `mtg:theme`.

Then keep a small store for the toggle and for system changes. A manual choice
wins; the OS is only the default:

```js
const THEME_KEY = 'yourapp:theme';
const FACE = { dark: 'face--barbuz', light: 'face--leo' };
const GROUND = { dark: '#0a0e17', light: '#faf8f3' };

export function resolveTheme(stored, prefersDark) {
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.remove(FACE.dark, FACE.light);
  root.classList.add(FACE[theme]);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', GROUND[theme]);
}

function readTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
}

export function setTheme(theme) {
  applyTheme(theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
}

export function watchSystemTheme() {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener?.('change', (event) => {
    if (readTheme()) return;
    applyTheme(event.matches ? 'dark' : 'light');
  });
}
```

On init, call `applyTheme(resolveTheme(readTheme(), matchMedia('(prefers-color-scheme: dark)').matches))`
and then `watchSystemTheme()`. The inline script has already painted the
correct face; this re-applies after hydration and starts listening.

The toggle must have real switch semantics: `role="switch"`, `aria-checked`, and
an `aria-label` naming the destination (`Switch to dark` / `Switch to light`).

**These face classes are about day/night.** The hub's `data-persona` on `<html>`
is a different mechanism (it switches editorial content, not just colour). Do
not mix them.

Set the manifest's `theme_color` and `background_color` to the default face's
ground as well.

## 4. Chrome tokens (only if needed)

If part of the app is chrome that must keep its face's colours while the page
changes, use the `--c-*` tokens (`--c-text`, `--c-line`, `--c-accent`,
`--c-accent-ink`, `--c-surface`). They are emitted per face alongside the
palette. Most apps do not need them.

## 5. The credits line

Every app with a page carries this, wherever its own layout puts it:

```html
<a href="https://barbuz.github.io" aria-label="made by barbuz">
  <span>made by</span>
  <span class="credit-lockup" aria-hidden="true"><!-- lockupSvg() --></span>
</a>
```

The wordmark is the **lockup**, not the standalone mark plus text: the mark is
the first `b`, so drawing both would give two. Generate it from
`lockupSvg({ ink: 'currentColor', accent: 'var(--accent, #3d7bff)' })` in
`brand/mark.mjs`, and inline the SVG. Inlining is what lets the word take the
page's text colour and the accent take the face's accent. The `#3d7bff`
fallback is the barbuz night accent: it keeps a standalone copy of the SVG
previewable where no `--accent` is defined, and the app's theme still overrides
it. Keep the anchor's
`aria-label` and mark the SVG `aria-hidden="true"`; the lockup is the visible
form of the name, not a second accessible name.

Baseline-align it with the surrounding credit text:

```css
.credit-line { display: flex; align-items: baseline; }
.credit-lockup { display: inline-flex; align-items: center; color: var(--text); }
.credit-lockup svg {
  display: block;
  width: auto;
  height: 20px;
  /* The stroke overshoots the viewBox bottom; lift the visible ink onto the
     text baseline. */
  transform: translateY(calc(20px * 0.0686));
}
```

In Svelte, an SVG inserted with `{@html}` does not get the component's scope
class; write the size rule as `.credit-lockup :global(svg)`.

The source link and the tip link usually sit beside it, separated by `·`:

```html
<a href="https://github.com/barbuz/yourapp">source <span aria-hidden="true">↗</span></a>
<span aria-hidden="true">·</span>
<a href="https://donate.stripe.com/9B6eVd1madcF8Dt8yp1gs00">leave a tip <span aria-hidden="true">↗</span></a>
```

- The lockup is generated, not a copied asset. `lockupSvg()` in
  `brand/mark.mjs` is the source; pass `ink: 'currentColor'` and
  `accent: 'var(--accent, #3d7bff)'` so it follows the face. The standalone
  `barbuz-mark.svg` remains the icon/mark asset (favicons, app icons, the
  manifest); it is not the credit.
- Style the line in the mono font, muted, small. Where it sits is the app's call.
- The lockup is inline, so there is no base URL to resolve. The hub link is
  absolute.
- An extension with no page uses its manifest instead: `developer`
  (`{ name: "barbuz", url: "https://barbuz.github.io" }`) and `homepage_url`.
  `about:addons` and the store listing show both.

## 6. Head metadata and the social card

```html
<meta property="og:type" content="website" />
<meta property="og:title" content="yourapp" />
<meta property="og:description" content="One sentence that says what it is." />
<meta property="og:url" content="https://barbuz.github.io/yourapp/" />
<meta property="og:image" content="https://barbuz.github.io/yourapp/og.png" />
<meta property="og:image:width" content="512" />
<meta property="og:image:height" content="512" />
<meta property="og:image:alt" content="The yourapp app icon." />
<meta name="twitter:card" content="summary" />
```

This is what every current app ships. Discord's default layout is the small
thumbnail; a square image keeps it a clean icon. `twitter:card` set to `summary`
is not one of Discord's layout values, so it leaves that default alone; it is
there for X, which uses it to choose its own small card. The choice is per page,
not per platform: one page cannot be a large card on X and a thumbnail on
Discord.

**The image lives in the app's repo.** Its only input is the app's icon, and the
icon changes there, so an icon change and its preview are one commit. Render the
icon at 384px on a 512×512 `#0a0e17` canvas, centred with a 64px inset and an
~86px corner radius, then commit it where the build serves the site root:

- a Vite app: `public/og.png`, which lands at `dist/og.png`
- no build step: `og.png` beside `index.html`

Point `og:image` at `https://barbuz.github.io/<app>/og.png` and keep
`og:image:width` and `og:image:height` at 512. `brand/generate-og.mjs` in the hub
renders exactly this frame and is the reference if you want to match it pixel
for pixel; it is parked, so do not add its output back to the hub.

If the image is replaced later, bump a `?v=` on the tag in the same commit.
Scrapers cache by URL, and the app repo is now the one place that can be fixed.

**No `og:site_name`.** The app is its own identity, not a page of the barbuz
site. The credits line is the only brand it shares.

Finally, list the app on the hub: add a row to the `apps` or `tools` array in
`src/lib/BarbuzFace.svelte` (`tag`, `name`, `href`, `repo`, `body`). The tag is a
lowercase label naming what the app is, not its technology.

## Do not

- Copy the hub's layout, sections or nav. Use the brand, not the page.
- Put the `b` on the app's icon or UI. The app has its own icon.
- Add a second serif, or a bold Leo display. Instrument Serif ships one weight.
- Set `og:site_name`.
- Use `↗` on a link that stays inside the app.
- Title Case an app name in prose: it is `byom`, `digitofono`,
  `match the gatherer`, `the stylus`.
- Hand-edit the vendored tokens or the generated OG PNG.

## Check before calling it done

- Hard-reload with the OS in dark, then in light: the correct face paints with
  **no flash**.
- Choose the other theme, reload: the choice persists. With no stored choice,
  changing the OS preference changes the app; with one, the stored choice wins.
- Every text pair clears WCAG AA on the app's actual backgrounds (not just the
  token table): body text ≥ 4.5:1, large text and UI borders ≥ 3:1.
- With `prefers-reduced-motion`, nothing animates and nothing is hidden.
- The theme toggle is keyboard reachable, announces as a switch, and shows a
  focus ring.
- The credits link reaches the hub; the icon has no accessible text of its own.
- `og:image` is absolute and the chosen image exists (card or square icon);
  `og:site_name` is absent.
- `LICENSE` exists, `package.json` declares MIT, the README points at it, and
  `NOTICE` lists the brand assets the licence excludes.
- App names are lowercase in prose and tags.
- `npm run build` and the app's tests pass.
- Check the narrow widths the app supports: the toggle and the credits line
  wrap, they do not overflow.

## Reference implementations

| App | Use it for |
|---|---|
| [`barbuz/byom`](https://github.com/barbuz/byom) | The fullest port: tokens, both faces, fonts pinned to one face in both themes, canvas colours deliberately outside the theme |
| [`barbuz/match-the-gatherer`](https://github.com/barbuz/match-the-gatherer) | Full stack with a dark default and both type families |
| [`barbuz/digitofono`](https://github.com/barbuz/digitofono) | A dark-default app that keeps an expressive UI on the shared tokens |
| [`barbuz/the-stylus-staging`](https://github.com/barbuz/the-stylus-staging) | The deliberate opt-out: own palette and system font, no tokens, credit line only. Production follows the monthly merge |
| [`barbuz/firefox-data-tracker`](https://github.com/barbuz/firefox-data-tracker) | An extension: no branded UI, credit in the manifest |

## Not a Svelte app?

The pieces are portable. The tokens are CSS custom properties plus an ESM
object; the pre-paint script is plain JavaScript in the HTML template; the
credits line is one anchor. Only the component structure and the store are
framework-shaped, and any state container will do.
