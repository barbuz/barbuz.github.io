# Brand plan

How the barbuz visual identity grows from the one page that has it into every
thing the name touches.

The design decisions themselves live in [DESIGN-NOTES.md](./DESIGN-NOTES.md).
This file is the *plan*: what to build, in what order, and what is still open.

---

## The goal

Four apps and a personal page that look like they came from one person, without
looking identical. Same colour system, same type system, same voice — each app
still free to be its own thing.

Today only the personal page has a system. `byom`, `digitofono`,
`match-the-gatherer` and `the stylus` each invented their own.

## The principles

1. **Content before layout.** Fix what the page says, then build the layout
   around it. Not the other way round. This is why the copy pass runs before
   any app work: a layout designed around placeholder text has to be rebuilt
   once the real words land.
2. **Cool at night, warm by day. Blue is the one colour that crosses both.**
3. **Mono type is the shared thread.** Bricolage/Instrument Serif set the mood
   per face; JetBrains Mono is constant, which is what makes the two faces read
   as one site.

Anything added to the brand has to survive rules 2 and 3. That is the test.

## The split

Phases 0–3 happen **on the page only** (`barbuz.github.io`). The page is the
place the system is designed and proven. Phases 4–5 are the first work that
touches **other repos**, and they start only once the page is settled.

---

## Phase 0 — foundation ✅ done

The page is built and the system exists as CSS custom properties.

- Token-based palette for both personas (`src/app.css`).
- Persona resolved before first paint; `?leo` deep link.
- The journey map retuned to the two-tone accent pair.
- Notes committed under `docs/`.

**Output:** `barbuz.github.io` is the source of truth for the palette.

## Phase 1 — lift the tokens out of the page ✅ done *(page)*

The palette used to live in `src/app.css`. It is now its own thing, so the apps
can use it.

- `brand/tokens.json` is the source of truth: colour per persona (including the
  semantic success / warning / danger and the `accent-soft` wash), type, motion,
  radius and space.
- `brand/tokens.css` and `brand/tokens.js` are generated from it and committed,
  so the site builds without running the generator.
- `src/app.css` imports the generated CSS instead of defining the palette.
- `npm run tokens` regenerates; `npm run tokens:check` fails CI if the JSON was
  edited without regenerating.
- The semantic colours and `accent-soft` were designed here, measured against
  both backgrounds. See DESIGN-NOTES for the values and the contrast tables.

**Output:** the tokens are shareable. `docs/DESIGN-NOTES.md` records the
reasoning; `brand/README.md` records how to consume them.

**Settled in Phase 4:** the apps consume vendored copies for now, each with a
header naming the source. Revisit only if drift becomes a problem. See open
decision 1.

## Phase 2 — the mark *(page)* ✅ done

The mark is the letter `b`, cut from one primitive. Every letter of `barbuz` is
a subset of the `b`'s four strokes `{S, V, H, D}` — `a = VHD`, `r = VH`,
`u = VD`, `z = HD` — so the wordmark and the mark are the same shape, not two
assets to keep in sync.

- ✅ Direction settled: **mark + wordmark**, and they are the same letterform.
- ✅ Constraints met: holds at 16px, one colour, both backgrounds, stroked with
  round caps.
- ✅ `static/favicon.svg` and the app-icon set generated from `brand/mark.mjs`.

The reasoning — the `z` containment trade-off, why the `u` needs outward
curvature, the `k` convention — is in
[`docs/DESIGN-NOTES.md`](DESIGN-NOTES.md#the-mark).

**Why before the copy pass:** the mark is fixed content. If it arrives late, the
hero and the nav get laid out around a placeholder and then rebuilt — the exact
problem rule 1 exists to prevent.

## Phase 3 — voice and copy *(page)*

Settle what the page says. This runs before any app work so the layout is built
around real words.

- **Voice.** ✅ Written down in [`docs/VOICE-NOTES.md`](./VOICE-NOTES.md). The
  registers are barbuz (maker: short, direct, pragmatic, dry, lowercase labels)
  and Leo (engineer: colloquial and professional, longer sentences, Title Case
  headings). The guide also settles the shared mechanics, including **Australian
  spelling**. The apps inherit this in Phase 4.
- **Copy pass.** Two files, one per face: `docs/COPY-NOTES-BARBUZ.md` and
  `docs/COPY-NOTES-LEO.md`. Settle each pair, apply it to the page, then delete
  the file once it is fully folded in.

The barbuz face is done first because it is the default landing at `/`, so it is
what most visitors read.

**Output:** the page's content is fixed, and the layout can be finalised.

---

*Everything below touches other repos. Nothing here starts until the page is
settled.*

## Phase 4 — apply it to the apps ✅ done

Order was deliberate: start with the app closest to the page, so the first port
proves the system rather than fighting it.

1. **`match-the-gatherer`** — Svelte + Vite, already a PWA. The proof.
2. **`byom`** — the map app. Same accent pair as the journey map.
3. **`digitofono`** — an instrument, kept expressive.
4. **`the stylus`** — deliberately light-touch; see the note below.

Per app, the checklist was:

- [x] palette tokens from the shared source, both light and dark — match, byom
      and digitofono; the stylus kept its own
- [x] type stack: display / body / mono — match, byom and digitofono; the stylus
      kept its system font
- [x] favicon and app icon from the shared mark — **changed in practice**: each
      app has its own mark; the shared `b` is the hub identity, not an app mark
- [x] footer credit linking back to `barbuz.github.io`
- [x] voice: copy written in the app's register, not pasted from the page
- [x] contrast re-checked against that app's actual backgrounds

**Do not** copy the page's layout. The brand is colour, type, voice and motion —
not section order.

**Outcome.** All four brand passes merged: `match-the-gatherer` #51, `byom` #62,
`digitofono` #5, and `the stylus` #29. The stylus merged into **staging**;
production promotion remains its normal separate release flow, so the stylus is
done from the brand side. The app marks are app-specific (match's card, byom's
map, digitofono's glowing dot, the stylus's stylus); the shared `b` was not
forced onto them.

**The stylus was deliberately scaled back.** It kept its own sky-blue palette
and system font; the pass was voice, the barbuz credit and the footer links. It
did not adopt `brand/tokens.css` or the shared mark.

### Day/night follow-up

Night and day are now part of every app. `match-the-gatherer` and `the stylus`
already had a toggle; `byom` and `digitofono` now use the shared
`face--barbuz` / `face--leo` palettes with their own type locked, so the theme
changes colour rather than the app's voice. Both resolve from a stored choice or
the OS preference before first paint, and persist a manual choice.

`byom` and `digitofono` landed in
[barbuz/byom#64](https://github.com/barbuz/byom/pull/64) and
[barbuz/digitofono#6](https://github.com/barbuz/digitofono/pull/6), both merged
on 2026-11-26. Phase 4 has no open follow-ups.

## Phase 5 — join the apps up ✅

The last step, and a deliberately thin one: the apps already share colour, type
and voice, and they are each allowed to look like themselves.

- ~~A consistent top-bar or footer pattern across the apps~~ — **dropped.** Each
  app keeps its own chrome and its own identity. What is shared is the **credits
  line**: "made by barbuz", linking to the hub. Same words, same destination,
  wherever the app chooses to put it. Nothing about placement is prescribed.
- Cross-links: each app's page on the hub, and the hub linked from each app.
  ✅ done from both ends. The four web apps carry the credit in their own chrome;
  the Firefox extension carries it in its manifest instead (decision 5).
- One shared social/OG image template. ✅ merged 2026-12-07. The cards are
  generated from one template and served from the hub: `brand/generate-og.mjs` →
  `static/og/<slug>.png`, night ground, the app's own icon, its name, its
  tagline only where the name does not say what the app is (`byom`,
  `the stylus`), and the lockup in the corner as the credit. Each app declares
  it with an absolute `og:image` and **no `og:site_name`**:
  [byom#74](https://github.com/barbuz/byom/pull/74),
  [digitofono#8](https://github.com/barbuz/digitofono/pull/8),
  [match-the-gatherer#62](https://github.com/barbuz/match-the-gatherer/pull/62),
  [the-stylus#35](https://github.com/barbuz/the-stylus/pull/35).

**The credits line is for apps with a page.** An extension has no page of its own
to put one on, and a visible line is the weakest form of provenance — a fork can
copy it. Its equivalent is `developer` (name + hub URL) and `homepage_url` in the
manifest, which `about:addons` and the AMO listing display next to the signature
rather than beside it.

---

## Open decisions

| # | Decision | Blocks |
|---|---|---|
| 1 | ~~npm package vs vendored `tokens.css` for the apps~~ — **settled for now**: manual vendored copies, with a header naming the source; revisit only if drift becomes a problem | done |
| 2 | ~~logo direction~~ — **settled**: the mark is the `b`, and the wordmark is built from the same strokes | done |
| 3 | ~~does any app need a dark mode of its own, or is barbuz-night the only dark?~~ — **settled**: yes. All four apps have day/night; byom and digitofono use the shared faces with their own type locked | done |
| 4 | the draft's three fake "Featured Projects" — **resolved**: replaced on the Leo face by an **Experience** list built from the author's CV, plus new **Community** and **Publications** sections. See `COPY-NOTES-LEO.md` § 10a–10c. | Phase 3 (Leo) — done |
| 5 | **is the Firefox data tracker in brand scope?** — **settled: metadata, not chrome.** It keeps its own UI, its Firefox-native palette and its dark-only theme; it gets no credits line. The credit goes in the manifest instead: `developer` (barbuz → hub) and `homepage_url` (the source), which is what `about:addons` and AMO show. See [barbuz/firefox-data-tracker#6](https://github.com/barbuz/firefox-data-tracker/pull/6) | done |

## Order of work

Tokens, then the mark, then the copy pass — all on the page. Only then the apps.

Phases 1–5 are done. Phase 5 merged on 2026-12-07: the four apps declare their
cards, and the hub holds the generator, the cards and the two rules the work
produced (an app page carries no `og:site_name`; the stylus art is permitted fan
content, not a liability).

Two things sit outside the phases and are still open. The **fan content
disclaimer** is in staging only ([the-stylus-staging#31](https://github.com/barbuz/the-stylus-staging/pull/31)),
so `the-stylus` needs the same line on promotion or it disappears. And every app
URL has already been scraped by Facebook and LinkedIn with no image, so the
first unfurl after this merge may still show a blank card until each URL is
re-scraped by hand.
