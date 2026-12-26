// Everything the 3D scene needs. Browsers keep these files for a year without asking again (next.config.mjs),
// so after changing any of them give the folder a new number, here and in public/3d.
export const FOLDER = '/3d/canal-1/';
export const DRACO = '/3d/draco/';

const FILES = [
  ...['boat.glb', 'palms.glb', 'bank.webp', 'shore.webp', 'ripples.webp', 'weave.webp', 'weave-bumps.webp', 'hull.webp', 'hull-bumps.webp', 'teak.webp', 'teak-bumps.webp', 'bark.webp'].map((name) => FOLDER + name),
  ...['draco_wasm_wrapper.js', 'draco_decoder.wasm'].map((name) => DRACO + name),
];

/** Puts the scene's files in the browser's cache, behind everything else the page is doing. */
export function fetchAhead() {
  import('./scene').catch(() => {});
  for (const file of FILES) fetch(file, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {});
}
