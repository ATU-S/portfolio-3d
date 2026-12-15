import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* Palette. The neutrals, tints and cobalt are the same hex values as the CSS tokens in
   styles.css and DESIGN.md, so a label and the object it points at match. Change them together. */
export const C = {
  mist: '#ECE9E3',
  birch: '#DDBE94',
  birchDark: '#C4A079',
  ink: '#1C2340',
  ink2: '#4A5273',
  paper: '#FBFAF7',
  mint: '#AFD8BF',
  butter: '#F2D27C',
  coral: '#D9775B',
  lilac: '#BDB1DA',
  sky: '#A3C8E8',
  leaf: '#78B079',
  silver: '#C9CDD3',
  cobalt: '#2F4FD6',
};

export const FONT_D = '"Bricolage Grotesque Variable", ui-sans-serif, system-ui, sans-serif';
export const FONT_B = '"Hanken Grotesk Variable", ui-sans-serif, system-ui, sans-serif';

/* ---------------------------------------------------------------- materials */

/* Physically based material. `coat` adds a clear lacquer layer (glazed ceramic, glossy plastic). */
export function Mat({ c, rough = 0.7, metal = 0, coat = 0, coatRough = 0.25, ...p }) {
  if (coat > 0) {
    return (
      <meshPhysicalMaterial
        color={c}
        roughness={rough}
        metalness={metal}
        clearcoat={coat}
        clearcoatRoughness={coatRough}
        {...p}
      />
    );
  }
  return <meshStandardMaterial color={c} roughness={rough} metalness={metal} {...p} />;
}

function useRoundedBox(w, h, d) {
  const geo = useMemo(() => {
    const radius = Math.min(0.022, 0.45 * Math.min(w, h, d));
    return new RoundedBoxGeometry(w, h, d, 3, radius);
  }, [w, h, d]);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/* A box whose edges are slightly rounded so they catch the light. */
export function Box({ s, c, rough, metal, coat, children, ...p }) {
  const geo = useRoundedBox(s[0], s[1], s[2]);
  return (
    <mesh geometry={geo} castShadow receiveShadow {...p}>
      <Mat c={c} rough={rough} metal={metal} coat={coat} />
      {children}
    </mesh>
  );
}

export function Cyl({ r = 0.1, rt, h = 0.2, c, seg = 12, open = false, double = false, rough, metal, coat, ...p }) {
  const n = Math.max(24, seg * 2);
  return (
    <mesh castShadow receiveShadow {...p}>
      <cylinderGeometry args={[rt ?? r, r, h, n, 1, open]} />
      <Mat c={c} rough={rough} metal={metal} coat={coat} side={double ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  );
}

export function Ball({ r = 0.1, c, seg, rough, metal, coat, ...p }) {
  const [a, b] = Array.isArray(seg) ? seg : [32, 20];
  return (
    <mesh castShadow receiveShadow {...p}>
      <sphereGeometry args={[r, a, b]} />
      <Mat c={c} rough={rough} metal={metal} coat={coat} />
    </mesh>
  );
}

export function roundedRect(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  const s = new THREE.Shape();
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/* Rounded-corner box with softly bevelled edges. Outer size is exactly w x h x d, so a
   screen or label plane placed at z = d / 2 + 0.001 sits right on the face. */
export function RBox({ s: [w, h, d], r = 0.05, c, rough, metal, coat, shadow = true, children, ...p }) {
  const geo = useMemo(() => {
    const bt = Math.min(0.012, d * 0.28);
    const bs = Math.min(0.012, Math.min(w, h) * 0.2, r * 0.9);
    const g = new THREE.ExtrudeGeometry(roundedRect(w - 2 * bs, h - 2 * bs, Math.max(0.002, r - bs)), {
      depth: Math.max(0.001, d - 2 * bt),
      bevelEnabled: true,
      bevelThickness: bt,
      bevelSize: bs,
      bevelOffset: 0,
      bevelSegments: 3,
      curveSegments: 8,
    });
    g.translate(0, 0, -Math.max(0.001, d - 2 * bt) / 2);
    return g;
  }, [w, h, d, r]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group {...p}>
      <mesh geometry={geo} castShadow={shadow} receiveShadow>
        <Mat c={c} rough={rough} metal={metal} coat={coat} />
      </mesh>
      {children}
    </group>
  );
}

/* Flat rounded slab lying on the desk: s = [width (x), depth (z), thickness (y)]. */
export function Slab(props) {
  return <RBox {...props} rotation={[-Math.PI / 2, 0, 0]} />;
}

/* An emissive screen with a glossy glass sheen. */
export function Screen({ map, w, h, glow = 1, matRef, ...p }) {
  return (
    <mesh {...p}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial
        ref={matRef}
        color="#05060c"
        emissive="#ffffff"
        emissiveMap={map}
        emissiveIntensity={glow}
        roughness={0.16}
        metalness={0}
      />
    </mesh>
  );
}

/* ----------------------------------------------------------- procedural maps */

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, paint, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const cache = {};

/* Birch grain, running along x. */
export function woodTex() {
  if (cache.wood) return cache.wood;
  cache.wood = canvasTex(1024, 512, (g, w, h) => {
    const rand = rng(7);
    g.fillStyle = '#E1CBA9';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i += 1) {
      const y = rand() * h;
      const bh = 24 + rand() * 70;
      const gr = g.createLinearGradient(0, y, 0, y + bh);
      gr.addColorStop(0, 'rgba(188,138,88,0)');
      gr.addColorStop(0.5, `rgba(188,138,88,${0.07 + rand() * 0.09})`);
      gr.addColorStop(1, 'rgba(188,138,88,0)');
      g.fillStyle = gr;
      g.fillRect(0, y, w, bh);
    }
    for (let i = 0; i < 260; i += 1) {
      const y = rand() * h;
      const a = 0.04 + rand() * 0.11;
      g.strokeStyle = rand() < 0.7 ? `rgba(160,110,64,${a})` : `rgba(255,243,226,${a * 1.3})`;
      g.lineWidth = 0.6 + rand() * 1.8;
      g.beginPath();
      let x = -10;
      const amp = 1 + rand() * 3;
      const ph = rand() * 6;
      g.moveTo(x, y);
      while (x < w + 10) {
        x += 40 + rand() * 60;
        g.lineTo(x, y + Math.sin(x * 0.01 + ph) * amp);
      }
      g.stroke();
    }
    for (let i = 0; i < 40; i += 1) {
      g.fillStyle = `rgba(150,100,58,${0.05 + rand() * 0.08})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 1);
    }
  });
  return cache.wood;
}

/* Cork with dark and light flecks. Used as colour and as bump. */
export function corkTex() {
  if (cache.cork) return cache.cork;
  cache.cork = canvasTex(512, 340, (g, w, h) => {
    const rand = rng(11);
    g.fillStyle = '#CDA06B';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i += 1) {
      const dark = rand() < 0.55;
      g.fillStyle = dark ? `rgba(122,80,40,${0.25 + rand() * 0.35})` : `rgba(240,208,152,${0.25 + rand() * 0.35})`;
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 0.8 + rand() * 3.4, 0.7 + rand() * 2.6, rand() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
  return cache.cork;
}

/* Fine plaster grain for the wall bump. */
export function plasterTex() {
  if (cache.plaster) return cache.plaster;
  cache.plaster = canvasTex(
    256,
    256,
    (g, w, h) => {
      const rand = rng(23);
      const small = document.createElement('canvas');
      small.width = 96;
      small.height = 96;
      const sg = small.getContext('2d');
      const img = sg.createImageData(96, 96);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 120 + rand() * 90;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      sg.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(small, 0, 0, w, h);
    },
    { srgb: false, repeat: [14, 6] }
  );
  return cache.plaster;
}

/* A window seen as light: bright panes between darker frames, soft at the edges. A spotlight projects
   it, so sunlight falls on the wall and the desk the way it does through a real window. */
export function windowTex() {
  if (cache.win) return cache.win;
  const n = 96;
  const small = document.createElement('canvas');
  small.width = n;
  small.height = n;
  const g = small.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, n, n);
  const x0 = 20;
  const y0 = 12;
  const w = 56;
  const h = 70;
  const bar = 2.4;
  g.fillStyle = '#fff';
  g.fillRect(x0, y0, w, h);
  g.fillStyle = '#000';
  g.fillRect(x0 + w / 2 - bar / 2, y0, bar, h);
  g.fillRect(x0, y0 + h / 3 - bar / 2, w, bar);
  g.fillRect(x0, y0 + (2 * h) / 3 - bar / 2, w, bar);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.win = t;
  return t;
}

/* Soft round shadow used under objects. */
export function blobTex() {
  if (cache.blob) return cache.blob;
  cache.blob = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(38,30,26,0.6)');
    gr.addColorStop(0.55, 'rgba(38,30,26,0.25)');
    gr.addColorStop(1, 'rgba(38,30,26,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  return cache.blob;
}

/* Soft white puff for steam, dust and lamp glow. */
export function puffTex() {
  if (cache.puff) return cache.puff;
  cache.puff = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  return cache.puff;
}

/* Contact shadow: a soft blob lying on the desk under an object. */
export function Blob({ x = 0, z = 0, w = 1, d = 1, o = 0.4, y = 0.004, rot = 0 }) {
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, rot]} renderOrder={1}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial
        map={blobTex()}
        transparent
        opacity={o}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------- text helpers */

export function wrap(ctx, text, x, y, maxW, lh, maxLines = 9) {
  const words = String(text).split(' ');
  let line = '';
  let yy = y;
  let lines = 1;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      yy += lh;
      line = word;
      lines += 1;
      if (lines > maxLines) return yy;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lh;
}

/* A canvas-backed texture. draw(ctx, w, h) runs on mount, on deps change, and again once fonts load.
   The texture is returned with `paint()` attached so animated screens can redraw it. */
export function useCanvasTex(w, h, draw, deps = []) {
  const [tex] = useState(() => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  useEffect(() => {
    let live = true;
    const paint = (...args) => {
      const ctx = tex.image.getContext('2d');
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, ...args);
      ctx.restore();
      tex.needsUpdate = true;
    };
    tex.userData.paint = paint;
    paint();
    if (document.fonts?.load) {
      Promise.all([
        document.fonts.load('800 20px "Bricolage Grotesque Variable"'),
        document.fonts.load('500 20px "Hanken Grotesk Variable"'),
      ])
        .then(() => live && paint())
        .catch(() => {});
    }
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}
