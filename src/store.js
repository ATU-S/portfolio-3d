const reduce =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

// ?still skips the opening sequence, so a page can be captured or tested at a fixed moment
const still = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('still');

/* Shared, non-reactive state read every frame by the 3D scene. */
export const store = {
  p: 0, // raw scroll progress, 0..1
  f: 0, // smoothed section position, 0..n-1
  vel: 0, // how fast f is moving, sections per second
  n: 1,
  order: [], // stop names in scroll order, index matches store.f
  active: 0,
  stop: 'hero', // id of the stop the camera is on
  arrivedAt: 0, // scene time when the camera last settled on a new stop
  night: still || reduce ? 0 : 1, // 0 day, 1 lamp-lit evening. The first visit opens in the dark, the lamp clicks on, then the day comes up
  entered: true, // loading screen removed; render immediately
  introDone: still,
  skipIntro: still,
  arrivedStop: null,
  focusPoint: null,
  reduce,
  tipEl: null,
  rootEl: null,
  onActive: null,
  nextMood: null,
};

if (still) window.__store = store;

export function jumpTo(idx, n, smooth = true) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const top = n > 1 ? (idx / (n - 1)) * max : 0;
  window.scrollTo({ top, behavior: smooth && !store.reduce ? 'smooth' : 'auto' });
}

/* Loading progress. Each part is 0..1; the loading screen reads the weighted total. */
const WEIGHTS = { fonts: 0.06, data: 0.1, chunk: 0.2, assets: 0.34, scene: 0.3 };

export const boot = {
  parts: { fonts: 0, data: 0, chunk: 0, assets: 0, scene: 0 },
  done: true,
};

export function bootSet(key, v = 1) {
  boot.parts[key] = Math.max(boot.parts[key], v);
}

export function bootTotal() {
  let t = 0;
  for (const k in WEIGHTS) t += WEIGHTS[k] * boot.parts[k];
  return t;
}
