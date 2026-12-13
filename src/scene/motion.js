/* Small motion toolkit: easings, critically damped follow, and an underdamped spring. */

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (x) => x * x * (3 - 2 * x);
export const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const smoothstep = (a, b, x) => smooth(clamp((x - a) / (b - a)));
export const easeOutCubic = (x) => 1 - (1 - x) ** 3;
export const easeOutQuart = (x) => 1 - (1 - x) ** 4;
export const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/* Critically damped follow with velocity (no overshoot, soft start and stop).
   `st` is a { v } object that holds the velocity between frames. */
export function smoothDamp(cur, target, st, smoothTime, dt) {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (st.v + omega * change) * dt;
  st.v = (st.v - omega * temp) * e;
  let out = target + (change + temp) * e;
  if (target - cur > 0 === out > target) {
    out = target;
    st.v = dt > 0 ? (out - target) / dt : 0;
  }
  return out;
}

/* Underdamped spring: overshoots and settles. Sub-stepped so it stays stable on slow frames. */
export class Spring {
  constructor(k = 120, c = 10, x = 0) {
    this.k = k;
    this.c = c;
    this.x = x;
    this.v = 0;
    this.t = x;
  }

  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i += 1) {
      this.v += (this.k * (this.t - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }

  kick(v) {
    this.v += v;
  }
}

/* Slow organic wobble in roughly -1..1, never repeats exactly. */
export const sway = (t, s = 0) =>
  0.6 * Math.sin(t * 0.7 + s) + 0.3 * Math.sin(t * 1.73 + s * 2.3 + 1.3) + 0.1 * Math.sin(t * 3.1 + s * 0.7 + 4.1);
