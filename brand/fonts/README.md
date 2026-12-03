# Fonts for the social cards

The site loads its type from Google Fonts at runtime. The social cards cannot:
they are rasterized in Node by `brand/generate-og.mjs`, and resvg needs font
files on disk. These two are the only weights the cards use.

| File | Family | Weight | Source |
|---|---|---|---|
| `BricolageGrotesque-800.ttf` | Bricolage Grotesque | 800 | Google Fonts |
| `JetBrainsMono-400.ttf` | JetBrains Mono | 400 | Google Fonts |

Both are licensed under the SIL Open Font License 1.1; the licence texts sit
beside them as `OFL-BricolageGrotesque.txt` and `OFL-JetBrainsMono.txt`.

These are **static instances** of the requested weights, not the variable fonts:
resvg does not instance variable axes, so the card would render at the default
weight if it were given the variable file.

Only the social card uses these. Nothing in `src/` imports them, and they are not
served to the browser.
