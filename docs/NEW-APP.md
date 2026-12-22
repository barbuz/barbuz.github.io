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
  `The Stylus` has).
- **The type stack** for the face or faces it shows, or a recorded decision to
  opt out.
- **Day/night**, resolved before first paint and persisted when chosen (or a
  recorded fixed theme).
- **The voice** from [`VOICE-NOTES.md`](./VOICE-NOTES.md).
- **The credits line**: "made by" followed by the lockup, linking to the hub.
- **A square social image**, served by the app itself at `/og.png`.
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

Pick one face as the app's default. `Muaps` is Leo by default; `digitofono` and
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

## 3. Resolve day/night before first paint

Set the default face on `<html>` so the page is sensible before the script runs
and with JS off:

```html
<html lang="en" class="face--barbuz">
```

Then resolve the stored choice or the OS preference in an inline `<head>`
script, before the first paint. This is the pattern the three shared-palette
apps use (`Muaps`, `digitofono`, `match the gatherer`):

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

Use a namespaced storage key: `muaps:theme`, `digitofono:theme`, `mtg:theme`.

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

## 6. Head metadata and the social image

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

The image lives in the app's repo, because the icon is its only input and it
changes there; the frame is the hub's. `/feedback/` draws the app's
`/<slug>/og.png` beside its name — by absolute URL, so a local hub build shows
it too — and the app is deployed whenever that page can be reached, since the
link into it lives in the app. Discord's default layout is
the small thumbnail, and a square keeps it a clean icon. `twitter:card` set to
`summary` is not one of Discord's layout values, so it leaves that default
alone; it is there for X, which uses it to choose its own small card.

**No `og:site_name`.** The app is its own identity, not a page of the barbuz
site. The credits line is the only brand it shares.

The square is rendered **in the app's repo**, from the frame in
`brand/generate-og.mjs` (icon at 384px, 64px inset, 0.223 corner ratio, ground
`#0a0e17`; the script is small and worth copying):

1. Render `og.png` at the app's `public/` root and commit it.
2. Point the app's `og:image` at `https://barbuz.github.io/<slug>/og.png`.
3. Copy the app's icon into `barbuz/barbuz.github.io` at
   `brand/app-icons/<slug>.png` or `<slug>.svg`, and record its source in
   `brand/app-icons/README.md`. That copy is the reference art for the frame.

Step 3 is a manual copy, so a daily workflow watches the app repos instead: it
compares each copy with its source and opens an issue when one drifts. When that
issue arrives, copy the new file and have the app re-render its square.

Finally, list the app on the hub: add a row to the `apps` or `tools` array in
`src/lib/BarbuzFace.svelte` (`tag`, `name`, `href`, `repo`, `body`). The tag is a
lowercase label naming what the app is, not its technology.

Then teach `/feedback/` its face: add an entry to `src/lib/apps.ts` with the
display name, the icon (absolute `https://barbuz.github.io/<slug>/og.png`, the
square the app serves; the extension uses `/og/icons/data-tracker.png`, the one
the hub renders) and a
placeholder in the app's voice. Write the placeholder as the
first line of a real report and let it be slightly silly — it is the only
example the reader gets, and a dry one gets a dry report. That entry is also
what the page's title shows: the heading is **feedback for** and then the app's
icon and name, so a missing slug reads as the slug itself, with a plain
placeholder, and the reader can still pick the app from the menu.

## 7. Handing over a log

Every app already knows more than the reader will type: the version, which
deployment, the error at the end of the log. `/feedback/` takes it, if the app
leaves it in `localStorage` under one key before linking across. The apps share
`barbuz.github.io`, so the origin matches and the key survives the hop.

```js
// on the click that means "send feedback", not on every page load: the page
// only reads the key when someone has just asked it to carry a report.
const attachment = {
  app: 'the-stylus',        // must match ?app= below, or the page drops it
  at: Date.now(),           // the page ignores anything older than 2 hours
  version: APP_VERSION,     // optional, shown beside the name
  label: 'diagnostic log',  // what it is, in the app's own words
  text: buildDiagnosticLog() // the string the app already formats and redacts
};
localStorage.setItem('barbuz_feedback_attachment', JSON.stringify(attachment));
location.href = 'https://barbuz.github.io/feedback/?app=the-stylus';
```

`&kind=note` opens the page asking for something rather than reporting a bug, so
an app that offers "say hello" can link there instead of to its bug link.

The page reads it once on mount, shows the label, size and age, offers a
preview, and lets the reader untick it before sending. The label is also a
download: clicking it saves the log as `<app>-<label>-<date>.txt`, so a report
can carry the file instead of the text. It sends the
text as part of the report and clears the key on success, so the next report
does not carry a stale log. The reader can switch the report to another app
from the title, and the log goes with the app that wrote it: the page drops it
from storage the moment it is no longer that app's report.

The log only appears in a **bug report**. The page asks which kind first
(*report a bug* / *tell me something*), and only a bug carries the browser
details and the log; a note sends what the reader typed and nothing else. So
the log is the reason to say "bug", not a passenger on every message.

Rules for the app side:

- **Redact at capture, not here.** The page sends what it is given; a token in
  the log is a token in the inbox.
- **Only write the key on an explicit click.** Writing it on every page load
  turns the feedback page into a silent log collector.
- **Cap it, in characters.** A line count is not a bound: the-stylus measured 42 KB
  for a quiet session of 500 entries, 139 KB with an error every eighth line, and
  636 KB when an error loop filled the buffer with stacks. So it bounds its buffer
  at 500 entries **and** 128 KiB of text, dropping the oldest, and the formatted
  log lands under about 140 KB. The page carries 256 KB and cuts anything longer,
  keeping the head and the newest entries.
- **`app` must match the `?app=` slug**, otherwise the page assumes it belongs
  to a different report and ignores it.

the-stylus is the reference for a log: `js/domain/diagnosticLog.js` formats and
redacts, `js/utils/log.js` keeps the ring buffer, and `js/domain/feedback.js`
writes the handoff on the click that replaced its Log download.

### Where the link goes, and one log per screen

Put the link where the fault is seen: the person reporting has that screen's
state in front of them, and that state is what the log should carry. An app with
two screens where things go wrong gets two bug links, each with its own
formatter and its own label.

| App | Where the link is | Label | What the log carries |
|---|---|---|---|
| `Muaps` | the map's menu | `diagnostic log` | the debug screen: transform, points, the fix, the view |
| `Muaps` | the map list's footer | `library log` | every map with its footprint, the section counts, storage |
| `the-stylus` | the analysis screen and the footer | `diagnostic log` | the redacted ring buffer |
| `match the gatherer` | the footer | `game state` | the day, the guesses, the phase |

- **One log per screen, not one log for the app.** A report from the map list
  cannot describe a transform that was never open, and a report from a map
  cannot say how many maps the list drew. `Muaps` writes two formatters for this
  reason — `formatDiagnosticLog` for a map, `formatLibraryLog` for the list —
  and names each in the label. The page prints the label as it arrives, so a new
  name needs no change on the hub.
- **A second bug link is allowed; a notes link is optional.** `&kind=note` is
  for an app that wants to invite a message where a bug link would be wrong, and
  it carries nothing. `the-stylus` has no notes link: a session can fail while
  signing in, while the pod list loads, or inside a deck, and every one of those
  reports is better with the log in it, so both of its buttons are bug reports.
  `Muaps` and `match the gatherer` keep one notes link each, at the end of a
  guide, where the reader is being told what the app does rather than using it.

**An app that keeps no log still has something to say.** The attachment is a
snapshot of whatever the page cannot see, labelled in the app's own words:
`digitofono` sends its settings and build stamp (`src/lib/feedback.ts`),
`match the gatherer` its day, guesses and phase (`src/lib/feedback.js`), and
neither invents a ring buffer to fill the field. Two rules come with that:

- **Do not send what the app promised not to.** `data tracker` has a detailed
  log, and it is the user's browsing history, so its dashboard links to the form
  and hands over nothing. Its page also cannot reach the key: an extension runs
  on `moz-extension://`, not on `barbuz.github.io`.
- **Leave the answer out while it is still the answer.** `match the gatherer`
  names the target only once the game has ended; the page shows the text before
  it is sent, so a mid-game report would otherwise be a peek.

## Do not

- Copy the hub's layout, sections or nav. Use the brand, not the page.
- Put the `b` on the app's icon or UI. The app has its own icon.
- Add a second serif, or a bold Leo display. Instrument Serif ships one weight.
- Set `og:site_name`.
- Use `↗` on a link that stays inside the app.
- Change an app name's own capitalization: `Muaps` and `The Stylus` are
  capitalised; `digitofono` and `match the gatherer` are lowercase. Only
  `barbuz` is lowercase in every situation.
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
- App names use their own casing in prose and tags; only `barbuz` is always
  lowercase.
- `npm run build` and the app's tests pass.
- Check the narrow widths the app supports: the toggle and the credits line
  wrap, they do not overflow.

## Reference implementations

| App | Use it for |
|---|---|
| [`barbuz/muaps`](https://github.com/barbuz/muaps) | The fullest port: tokens, both faces, fonts pinned to one face in both themes, canvas colours deliberately outside the theme |
| [`barbuz/match-the-gatherer`](https://github.com/barbuz/match-the-gatherer) | Full stack with a dark default and both type families |
| [`barbuz/digitofono`](https://github.com/barbuz/digitofono) | A dark-default app that keeps an expressive UI on the shared tokens |
| [`barbuz/the-stylus-staging`](https://github.com/barbuz/the-stylus-staging) | The deliberate opt-out: own palette and system font, no tokens, credit line only. Production follows the monthly merge |
| [`barbuz/firefox-data-tracker`](https://github.com/barbuz/firefox-data-tracker) | An extension: no branded UI, credit in the manifest |

## Not a Svelte app?

The pieces are portable. The tokens are CSS custom properties plus an ESM
object; the pre-paint script is plain JavaScript in the HTML template; the
credits line is one anchor. Only the component structure and the store are
framework-shaped, and any state container will do.
