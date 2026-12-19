/**
 * Renders the one app square the hub still serves:
 *
 *   static/og/icons/data-tracker.png  512x512, the extension's icon on the
 *                                     brand ground
 *
 * The four hosted apps serve their own square at
 * `https://barbuz.github.io/<slug>/og.png`, rendered in their own repos, because
 * the icon is the only input and it changes there. The extension has no site of
 * its own, so its square lives here and `/feedback/` draws it at 24px beside the
 * name. The frame is the same one the apps carry: this file is the reference for
 * its numbers.
 *
 * The hub's own card (`static/og.png`) is a different image from a different
 * generator: `generate-icons.mjs`.
 *
 * An app icon is somebody else's raster or vector art, not a stroke, so it goes
 * through resvg rather than the hand-rolled rasterizer.
 *
 *   npm run og          write the image
 *   npm run og:check    fail if the committed image is stale
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = join(ROOT, 'static', 'og', 'icons');

const BG = '#0a0e17';

const APPS = [{ slug: 'data-tracker', icon: 'data-tracker.png' }];

const SQUARE = 512;
const SQUARE_ICON = 384;
// The corner radius as a share of the icon's side, so a tile in the artwork
// sits inside the clip rather than on it.
const SQUARE_RADIUS = (SQUARE_ICON * 42) / 188;

function rasterize(svg, width) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}

/** Every icon is embedded as PNG: resvg composites raster images reliably, nested SVG less so. */
function iconDataUri(file) {
  const raw = readFileSync(join(HERE, 'app-icons', file));
  const png = file.endsWith('.svg') ? rasterize(raw.toString(), 512) : raw;
  return `data:image/png;base64,${png.toString('base64')}`;
}

function iconImage(iconUri) {
  const inset = (SQUARE - SQUARE_ICON) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SQUARE}" height="${SQUARE}" viewBox="0 0 ${SQUARE} ${SQUARE}">
  <defs>
    <clipPath id="icon">
      <rect x="${inset}" y="${inset}" width="${SQUARE_ICON}" height="${SQUARE_ICON}" rx="${SQUARE_RADIUS}"/>
    </clipPath>
  </defs>
  <rect width="${SQUARE}" height="${SQUARE}" fill="${BG}"/>
  <image href="${iconUri}" x="${inset}" y="${inset}" width="${SQUARE_ICON}" height="${SQUARE_ICON}" clip-path="url(#icon)"/>
</svg>`;
}

const check = process.argv.includes('--check');
if (!check) mkdirSync(OUT, { recursive: true });

let stale = 0;
for (const app of APPS) {
  const png = rasterize(iconImage(iconDataUri(app.icon)), SQUARE);
  const target = join(OUT, `${app.slug}.png`);

  let current = null;
  try {
    current = readFileSync(target);
  } catch {}
  if (current && current.equals(png)) continue;
  if (check) {
    console.error(`${target.slice(ROOT.length + 1)} is stale — run \`npm run og\``);
    stale++;
  } else {
    writeFileSync(target, png);
    console.log(`wrote ${target.slice(ROOT.length + 1)}  (${png.length} bytes)`);
  }
}

if (check && stale) process.exit(1);
if (!check) console.log('app icons are up to date.');
