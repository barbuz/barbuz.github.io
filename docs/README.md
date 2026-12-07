# Docs

Working notes for the barbuz brand. **None of this is served by the website.**

The site is built by `@sveltejs/adapter-static` into `build/`, and the GitHub
Pages workflow (`.github/workflows/deploy.yml`) uploads only `./build` as the
artifact. This `docs/` folder is never part of that artifact, so nothing here
reaches the public site. It is deliberately *not* the `docs/` that GitHub Pages
can publish from — that build source is "GitHub Actions", not "branch folder".

| File | What it is |
|---|---|
| [BRAND.md](./BRAND.md) | The current state: what each app takes from the brand, what needs particular care in each one, and the rules for changes. |
| [DESIGN-NOTES.md](./DESIGN-NOTES.md) | Palette, type and mark: the values, the measurements behind them, and how to change them safely. |
| [VOICE-NOTES.md](./VOICE-NOTES.md) | The two registers — barbuz (short, dry, maker) and Leo (longer, friendly, engineer) — and the shared rules both obey. |

The tokens themselves are in [`brand/`](../brand/) — see
[`brand/README.md`](../brand/README.md). That folder is also not served.
