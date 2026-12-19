# Docs

Working notes for the barbuz brand. **None of this is served by the website.**

The site is built by `@sveltejs/adapter-static` into `build/`, and the GitHub
Pages workflow (`.github/workflows/deploy.yml`) uploads only `./build` as the
artifact. This `docs/` folder is never part of that artifact, so nothing here
reaches the public site. It is deliberately *not* the `docs/` that GitHub Pages
can publish from — that build source is "GitHub Actions", not "branch folder".

| File | What it is |
|---|---|
| [BRAND.md](./BRAND.md) | The system, what every app takes, what needs particular care in each one, and the rules for changes. |
| [NEW-APP.md](./NEW-APP.md) | Turning a draft into a barbuz app: the reading path, bootstrap snippets, credits line, social image, and the checks before calling it done. |
| [DESIGN-NOTES.md](./DESIGN-NOTES.md) | Palette, type and mark: the values, the measurements behind them, and how to change them safely. |
| [VOICE-NOTES.md](./VOICE-NOTES.md) | The two registers — barbuz (short, dry, maker) and Leo (longer, friendly, engineer) — and the shared rules both obey. |
| [PAGE-NOTES.md](./PAGE-NOTES.md) | How the hub's page is built, one section per component, with the reasons behind the shapes that are easy to break. |

If you are applying the brand to a different repo, start with
[NEW-APP.md](./NEW-APP.md); it is written to stand alone.

The tokens themselves are in [`brand/`](../brand/) — see
[`brand/README.md`](../brand/README.md). That folder is also not served.
