# App icons for the social cards

These are **copies** of each app's own icon, not new artwork. `brand/generate-og.mjs`
reads them to render the card template; the apps serve their own icons, and their
own `og.png`, from their own repos.

The generator is **parked**: nothing ships its output and it is not a CI gate. The
copies are kept so it still runs if a card comes back.

| File | Copied from |
|---|---|
| `match-the-gatherer.png` | `match-the-gatherer/public/icons/icon-512.png` |
| `byom.svg` | `byom/public/icon-512.svg` |
| `digitofono.svg` | `digitofono/public/favicon.svg` |
| `the-stylus.png` | `the-stylus/favicons/android-chrome-512x512.png` |

If an app changes its icon, its own `og.png` is the file that has to change. Copy
the new icon here too if you want the parked generator to stay current.

**Licensing note:** `the-stylus.png` is Magic: The Gathering card art, and the app
is unofficial fan content. Wizards' Fan Content Policy permits exactly that —
it answers "Can I create a fan page about your games? And use Wizards' art?" with
yes — provided the content stays free to access and uses none of their logos or
trademarks as its own branding. The one obligation the policy adds is a
disclaimer, and that belongs on the app's own page rather than in this repo.

Three of the four icons already sit on the card's ground: `match-the-gatherer.png`
has a `#0a0e17` background (exactly the card ground), `digitofono.svg` has
`#0b0d12`, and `the-stylus.png` is transparent. Only `byom.svg` carries a visible
tile — a solid `#1d4ed8` square — and it is kept, because that tile is the app's
identity rather than a container.
