# App icons

These are **copies** of each app's own icon, not new artwork. Each app renders
its own `og.png` on the hub's frame (`brand/generate-og.mjs` is the reference),
and the copies here are that frame's reference art and the pins a daily workflow
compares with the app repos. `brand/generate-og.mjs` reads `data-tracker.png` to
build `static/og/icons/data-tracker.png`, the one square the hub serves, because
the extension has no site of its own.

| File | Copied from |
|---|---|
| `match-the-gatherer.png` | `match-the-gatherer/public/icons/icon-512.png` |
| `muaps.svg` | `muaps/public/favicon.svg` |
| `digitofono.svg` | `digitofono/public/favicon.svg` |
| `the-stylus.png` | `the-stylus/favicons/android-chrome-512x512.png` |
| `data-tracker.png` | `firefox-data-tracker/src/icons/icon-128.png` |

If an app changes its icon, copy the new file here, and the app re-renders its
own `og.png`. A daily workflow compares these copies with the sources and opens
an issue when one drifts; `bash brand/check-icon-drift.sh` runs the same
comparison by hand.

**Licensing note:** `the-stylus.png` is Magic: The Gathering card art, and the app
is unofficial fan content. Wizards' Fan Content Policy permits exactly that —
it answers "Can I create a fan page about your games? And use Wizards' art?" with
yes — provided the content stays free to access and uses none of their logos or
trademarks as its own branding. The one obligation the policy adds is a
disclaimer, and that belongs on the app's own page rather than in this repo.

Four of the five sit on the ground or close to it: `match-the-gatherer.png` and
`muaps.svg` are `#0a0e17` (exactly the card ground), `digitofono.svg` is
`#0b0d12`, and `the-stylus.png` is transparent. `data-tracker.png` carries a
`#1c1b22` tile and keeps it — the extension is a Firefox add-on and its tile is
its own furniture, with the mark in the accent.

`data-tracker.png` is 128px, the largest the extension ships. The square is
384px of drawing, so it is upscaled; the art is flat, so it holds, but a larger
source would be better if the extension ever has one.
