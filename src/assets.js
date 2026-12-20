import { bootSet } from './store';

const base = import.meta.env.BASE_URL || './';

/* Binary files the 3D scene needs. `bytes` is the file size, used to report real loading progress.
   public/models/laptop.glb and desk.glb are not listed on purpose: the scene does not use them yet,
   and listing them would make every visitor download 557 kB for nothing. Add them here when they are placed. */
export const FILES = {
  plant: { url: 'models/plant.glb', bytes: 952140 },
  teacup: { url: 'models/teacup.glb', bytes: 318656 },
  vase: { url: 'models/vase.glb', bytes: 218464 },
  env: { url: 'hdri/apartment.exr', bytes: 100399 },
};

const total = Object.values(FILES).reduce((sum, f) => sum + f.bytes, 0);
const got = {};
let pending = null;

function report() {
  const sum = Object.values(got).reduce((a, b) => a + b, 0);
  bootSet('assets', Math.min(1, sum / total));
}

async function grab(key) {
  const { url, bytes } = FILES[key];
  try {
    const res = await fetch(base + url);
    const type = res.headers.get('content-type') || '';
    // a dev server answers a missing file with the index page, which is not a model
    if (!res.ok || type.includes('text/html')) throw new Error(`Could not load ${url}`);
    if (!res.body) {
      const buf = await res.arrayBuffer();
      got[key] = bytes;
      report();
      return buf;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      n += value.length;
      got[key] = Math.min(bytes, n);
      report();
    }
    const out = new Uint8Array(n);
    let o = 0;
    for (const c of chunks) {
      out.set(c, o);
      o += c.length;
    }
    got[key] = bytes;
    report();
    return out.buffer;
  } catch {
    // a missing file counts as done: the scene falls back to its built-in shapes
    got[key] = bytes;
    report();
    return null;
  }
}

/* Starts every download at once and resolves to { plant, teacup, vase, env } as ArrayBuffers (or null). */
export function fetchAssets() {
  if (!pending) {
    pending = Promise.all(Object.keys(FILES).map(async (k) => [k, await grab(k)])).then(Object.fromEntries);
  }
  return pending;
}
