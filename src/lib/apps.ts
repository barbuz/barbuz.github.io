/**
 * The apps `/feedback/` can name, keyed by the slug an app passes as `?app=`.
 * `BarbuzFace.svelte` keeps the hub's own list, which carries the card copy and
 * the links; this one carries only what the intake needs to show an app's face
 * and speak in its voice. A slug missing here is not an error — the page falls
 * back to the boxed slug — so the two lists can drift without breaking.
 */
export type AppInfo = {
  name: string;
  /** The app's square, 512×512: its own art on the brand ground, so it sits on
      the page with no tile of its own. A hosted app serves it from its own
      deployment; the extension has no site, so its copy lives in this repo. */
  icon: string;
  placeholder: string;
};

export const APPS: Record<string, AppInfo> = {
  byom: {
    name: 'byom',
    icon: '/byom/og.png',
    placeholder: 'my pin landed in the sea, roughly where a lighthouse is not'
  },
  digitofono: {
    name: 'digitofono',
    icon: '/digitofono/og.png',
    placeholder: 'it only plays sad notes since I dropped my phone in the bath'
  },
  'match-the-gatherer': {
    name: 'match the gatherer',
    icon: '/match-the-gatherer/og.png',
    placeholder: 'I asked for a hint twice and the app mocked me'
  },
  'the-stylus': {
    name: 'the stylus',
    icon: '/the-stylus/og.png',
    placeholder: 'all the cards have turned into Thallids'
  },
  'data-tracker': {
    name: 'data tracker',
    icon: '/og/icons/data-tracker.png',
    placeholder: 'I\'m pretty sure I haven\'t visited "that" site'
  }
};
