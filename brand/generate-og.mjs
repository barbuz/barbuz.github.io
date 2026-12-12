/**
 * Parked. The per-app social images now live in the apps' own repos, served at
 * https://barbuz.github.io/<app>/og.png; nothing imports this and no app points
 * at its output. It is kept as the reference for the frame's numbers and as the
 * starting point if a card ever comes back. See brand/README.md.
 *
 * Generates the social images in static/og/, one pair per app:
 *
 *   <slug>.png        1200x630 card, for large embeds
 *   icons/<slug>.png  512x512 icon, for compact embeds (Discord thumbnails)
 *
 * The mark is stroked geometry and is rasterized by generate-icons.mjs; a card
 * also carries an app icon (PNG or SVG) and, for some apps, type. That is past
 * what the hand-rolled rasterizer can do, so this uses resvg.
 *
 *   npm run og                   write the images
 *   npm run og -- --check        report stale or missing images
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { markSvg } from './mark.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = join(ROOT, 'static', 'og');

const W = 1200;
const H = 630;
const BG = '#0a0e17';
const INK = '#e7eaf2';
const MUTED = '#8a94aa';
const ACCENT = '#3d7bff';

const FONTS = [
  join(HERE, 'fonts', 'Exo2-800.ttf'),
  join(HERE, 'fonts', 'JetBrainsMono-400.ttf'),
];

const APPS = [
  {
    slug: 'match-the-gatherer',
    name: 'match the gatherer',
    icon: 'match-the-gatherer.png',
    tagline: null,
  },
  { slug: 'byom', name: 'byom', icon: 'byom.svg', tagline: 'real world maps' },
  { slug: 'digitofono', name: 'digitofono', icon: 'digitofono.svg', tagline: null },
  { slug: 'the-stylus', name: 'the stylus', icon: 'the-stylus.png', tagline: 'for 3CB gurus' },
];

const ICON = 188;
const ICON_RADIUS = 42;
const MARK_HEIGHT = 132;

// The compact image: the app icon on the card ground, square, so Discord can
// show it as a thumbnail without cropping the 1200x630 card.
const SQUARE = 512;
const SQUARE_ICON = 384;
const SQUARE_RADIUS = (SQUARE_ICON * ICON_RADIUS) / ICON;

function rasterize(svg, width) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { fontFiles: FONTS, loadSystemFonts: false } })
    .render()
    .asPng();
}

/** Every icon is embedded as PNG: resvg composites raster images reliably, nested SVG less so. */
function iconDataUri(file) {
  const path = join(HERE, 'app-icons', file);
  const raw = readFileSync(path);
  const png = file.endsWith('.svg') ? rasterize(raw.toString(), 512) : raw;
  return `data:image/png;base64,${png.toString('base64')}`;
}

function mark() {
  const svg = markSvg({ nodes: true });
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
  const inner = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  const [, , vbW, vbH] = viewBox.split(/\s+/).map(Number);
  return { viewBox, inner, width: (MARK_HEIGHT * vbW) / vbH, height: MARK_HEIGHT };
}

function card(app, iconUri) {
  const { viewBox, inner, width, height } = mark();
  const hasTagline = Boolean(app.tagline);
  // Without a tagline the block sits lower, so the icon and the name stay centred.
  const top = hasTagline ? 118 : 140;
  const nameY = hasTagline ? 392 : 414;
  const taglineY = 434;
  const iconX = (W - ICON) / 2;
  const markX = W - 64 - width;
  const markY = H - 64 - height;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${ACCENT}" stop-opacity="0.13"/>
      <stop offset="62%" stop-color="${ACCENT}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="icon">
      <rect x="${iconX}" y="${top}" width="${ICON}" height="${ICON}" rx="${ICON_RADIUS}"/>
    </clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <circle cx="${W / 2}" cy="296" r="380" fill="url(#glow)"/>
  <image href="${iconUri}" x="${iconX}" y="${top}" width="${ICON}" height="${ICON}" clip-path="url(#icon)"/>
  <text x="${W / 2}" y="${nameY}" text-anchor="middle" font-family="Exo 2"
        font-weight="800" font-size="56" letter-spacing="-1.1" fill="${INK}">${app.name}</text>
  ${
    hasTagline
      ? `<text x="${W / 2}" y="${taglineY}" text-anchor="middle" font-family="JetBrains Mono"
        font-size="20" letter-spacing="2" fill="${MUTED}">${app.tagline}</text>`
      : ''
  }
  <svg x="${markX}" y="${markY}" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg>
</svg>`;
}

const check = process.argv.includes('--check');
const ICONS = join(OUT, 'icons');
if (!check) {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(ICONS, { recursive: true });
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

let stale = 0;
for (const app of APPS) {
  const iconUri = iconDataUri(app.icon);
  const images = [
    [join(OUT, `${app.slug}.png`), rasterize(card(app, iconUri), W)],
    [join(ICONS, `${app.slug}.png`), rasterize(iconImage(iconUri), SQUARE)],
  ];

  for (const [target, png] of images) {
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
}

if (check && stale) process.exit(1);
if (!check) console.log('social images are up to date.');
