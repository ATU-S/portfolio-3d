const reduce =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

/* Shared, non-reactive state read every frame by the 3D scene. */
export const store = {
  p: 0, // raw scroll progress, 0..1
  f: 0, // damped section position, 0..n-1
  n: 1,
  active: 0,
  night: 0, // 0 day, 1 lamp-lit evening (contact section)
  reduce,
  tipEl: null,
  onActive: null,
  nextMood: null,
};

export function jumpTo(idx, n, smooth = true) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const top = n > 1 ? (idx / (n - 1)) * max : 0;
  window.scrollTo({ top, behavior: smooth && !store.reduce ? 'smooth' : 'auto' });
}
