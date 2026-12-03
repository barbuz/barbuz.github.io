# App icons for the social cards

These are **copies** of each app's own icon, not new artwork. `brand/generate-og.mjs`
reads them to build `static/og/<slug>.png`; the apps themselves still serve their
own copies from their own repos.

| File | Copied from |
|---|---|
| `match-the-gatherer.png` | `match-the-gatherer/public/icons/icon-512.png` |
| `byom.svg` | `byom/public/icon-512.svg` |
| `digitofono.svg` | `digitofono/public/favicon.svg` |
| `the-stylus.png` | `the-stylus/favicons/android-chrome-512x512.png` |

If an app changes its icon, copy the new file here and run `npm run og`.

**Licensing note:** `the-stylus.png` is Magic: The Gathering card art, which the
app already serves publicly as its icon. It is copied here for the same purpose,
but it is not ours to license — if the stylus card ever needs to be clean, that
icon is the one to replace.

Three of the four icons already sit on the card's ground: `match-the-gatherer.png`
has a `#0a0e17` background (exactly the card ground), `digitofono.svg` has
`#0b0d12`, and `the-stylus.png` is transparent. Only `byom.svg` carries a visible
tile — a solid `#1d4ed8` square — and it is kept, because that tile is the app's
identity rather than a container.
