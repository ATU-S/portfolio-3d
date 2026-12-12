import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

export const C = {
  mist: '#E9EEF5',
  birch: '#E7C9A2',
  birchDark: '#D2AE84',
  ink: '#1C2340',
  ink2: '#4A5273',
  paper: '#FBFCFE',
  mint: '#9FE3C6',
  butter: '#FFD978',
  coral: '#FF9C8A',
  lilac: '#C9BDF5',
  sky: '#A9D6FF',
  leaf: '#7FD08A',
  silver: '#D5DAE3',
  cobalt: '#3354FF',
};

export const FONT_D = '"Bricolage Grotesque Variable", ui-sans-serif, system-ui, sans-serif';
export const FONT_B = '"Hanken Grotesk Variable", ui-sans-serif, system-ui, sans-serif';

export function Mat({ c, rough = 0.78, ...p }) {
  return <meshStandardMaterial color={c} roughness={rough} {...p} />;
}

export function Box({ s, c, rough, ...p }) {
  return (
    <mesh castShadow receiveShadow {...p}>
      <boxGeometry args={s} />
      <Mat c={c} rough={rough} />
    </mesh>
  );
}

export function Cyl({ r = 0.1, rt, h = 0.2, c, seg = 12, open = false, double = false, rough, ...p }) {
  return (
    <mesh castShadow receiveShadow {...p}>
      <cylinderGeometry args={[rt ?? r, r, h, seg, 1, open]} />
      <Mat c={c} rough={rough} side={double ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  );
}

export function Ball({ r = 0.1, c, seg = [8, 6], ...p }) {
  return (
    <mesh castShadow receiveShadow {...p}>
      <sphereGeometry args={[r, seg[0], seg[1]]} />
      <Mat c={c} />
    </mesh>
  );
}

function roundedRect(w, h, r) {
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

/* Rounded-corner box: face is w x h (rounded), extruded d along z. */
export function RBox({ s: [w, h, d], r = 0.05, c, rough, shadow = true, children, ...p }) {
  const geo = useMemo(() => {
    // three r175 drops the end caps when bevelEnabled is false, so use a 1 mm bevel.
    const g = new THREE.ExtrudeGeometry(roundedRect(w, h, r), {
      depth: d,
      bevelEnabled: true,
      bevelThickness: 0.001,
      bevelSize: 0.001,
      bevelOffset: 0,
      bevelSegments: 1,
      curveSegments: 3,
    });
    g.translate(0, 0, -d / 2);
    return g;
  }, [w, h, d, r]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group {...p}>
      <mesh geometry={geo} castShadow={shadow} receiveShadow>
        <Mat c={c} rough={rough} />
      </mesh>
      {children}
    </group>
  );
}

/* Flat rounded slab lying on the desk: s = [width (x), depth (z), thickness (y)]. */
export function Slab(props) {
  return <RBox {...props} rotation={[-Math.PI / 2, 0, 0]} />;
}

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

/* A canvas-backed texture. draw(ctx, w, h) runs on mount, on deps change, and again once fonts load. */
export function useCanvasTex(w, h, draw, deps = []) {
  const [tex] = useState(() => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  useEffect(() => {
    let live = true;
    const paint = () => {
      const ctx = tex.image.getContext('2d');
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
      ctx.restore();
      tex.needsUpdate = true;
    };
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
