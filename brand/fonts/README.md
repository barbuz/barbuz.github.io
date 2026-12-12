# Fonts for the social cards

The site loads its type from Google Fonts at runtime. The social cards cannot:
they are rasterized in Node by `brand/generate-og.mjs`, and resvg needs font
files on disk. These two are the only weights the cards use.

| File | Family | Weight | Source |
|---|---|---|---|
| `Exo2-800.ttf` | Exo 2 | 800 | Google Fonts |
| `JetBrainsMono-400.ttf` | JetBrains Mono | 400 | Google Fonts |

Both are licensed under the SIL Open Font License 1.1; the licence texts sit
beside them as `OFL-Exo2.txt` and `OFL-JetBrainsMono.txt`.

These are **static instances** of the requested weights, not the variable fonts:
resvg does not instance variable axes, so the card would render at the default
weight if it were given the variable file.

Only the social-card generator uses these. Nothing in `src/` imports them, and
they are not served to the browser. The generator is parked, so nothing consumes
them today; they are kept so it still runs if a card comes back.
