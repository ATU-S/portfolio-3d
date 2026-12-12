import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Ball,
  Box,
  C,
  Cyl,
  FONT_B,
  FONT_D,
  Mat,
  RBox,
  Slab,
  useCanvasTex,
  wrap,
} from './parts';
import { store } from '../store';

/* ------------------------------------------------------------------ room */

function Clock() {
  const hr = useRef();
  const mn = useRef();
  useFrame(() => {
    const d = new Date();
    const m = d.getMinutes() + d.getSeconds() / 60;
    const h = (d.getHours() % 12) + m / 60;
    mn.current.rotation.z = -(m / 60) * Math.PI * 2;
    hr.current.rotation.z = -(h / 12) * Math.PI * 2;
  });
  return (
    <group position={[1.35, 2.55, -1.42]}>
      <Cyl r={0.47} h={0.07} c={C.butter} rotation={[Math.PI / 2, 0, 0]} seg={24} />
      <Cyl r={0.4} h={0.08} c="#ffffff" rotation={[Math.PI / 2, 0, 0]} seg={24} position={[0, 0, 0.01]} />
      {[0, 1, 2, 3].map((i) => (
        <Box
          key={i}
          s={[0.04, 0.09, 0.02]}
          c={C.ink}
          position={[Math.sin((i * Math.PI) / 2) * 0.31, Math.cos((i * Math.PI) / 2) * 0.31, 0.06]}
          rotation={[0, 0, (-i * Math.PI) / 2]}
        />
      ))}
      <group ref={hr} position={[0, 0, 0.07]}>
        <Box s={[0.05, 0.22, 0.02]} c={C.ink} position={[0, 0.1, 0]} />
      </group>
      <group ref={mn} position={[0, 0, 0.09]}>
        <Box s={[0.035, 0.32, 0.02]} c={C.coral} position={[0, 0.14, 0]} />
      </group>
      <Ball r={0.035} c={C.ink} position={[0, 0, 0.1]} />
    </group>
  );
}

export function Room() {
  const legs = [
    [-3.62, -1.25],
    [3.62, -1.25],
    [-3.62, 1.1],
    [3.62, 1.1],
  ];
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, 2]}>
        <planeGeometry args={[60, 30]} />
        <Mat c="#DCE3EE" />
      </mesh>
      <mesh receiveShadow position={[0, 10, -1.46]}>
        <planeGeometry args={[60, 26]} />
        <Mat c={C.mist} />
      </mesh>
      <Box s={[60, 0.3, 0.08]} c="#ffffff" position={[0, -2.15, -1.42]} />
      <Slab s={[7.8, 2.7, 0.16]} r={0.14} c={C.birch} position={[0, -0.08, -0.05]} />
      <Box s={[7.4, 0.2, 0.06]} c={C.birchDark} position={[0, -0.26, 1.24]} />
      {legs.map(([x, z]) => (
        <Box key={`${x}${z}`} s={[0.16, 2.14, 0.16]} c={C.birchDark} position={[x, -1.23, z]} />
      ))}
      <Clock />
    </group>
  );
}

/* ----------------------------------------------------------------- about */

function usePhoto(src) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    if (!src) return undefined;
    let live = true;
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      if (live) setTex(t);
    });
    return () => {
      live = false;
    };
  }, [src]);
  return tex;
}

export function Frame({ profile }) {
  const photo = usePhoto(profile.photo);
  const mono = useCanvasTex(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = C.butter;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.sky;
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.2, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.mint;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.74);
      ctx.lineTo(w * 0.45, h * 0.54);
      ctx.lineTo(w, h * 0.8);
      ctx.lineTo(w, h);
      ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.font = `800 118px ${FONT_D}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AS', w / 2, h * 0.46);
    },
    []
  );
  const pens = [
    [-0.05, 0.2, C.ink],
    [0.04, -0.18, C.cobalt],
    [0.0, 0.05, C.leaf],
  ];
  return (
    <group position={[-3.0, 0, -0.85]} rotation={[0, 0.22, 0]}>
      <group position={[0, 0.66, 0]} rotation={[-0.14, 0, 0]}>
        <RBox s={[1.0, 1.25, 0.07]} r={0.05} c="#ffffff" />
        <mesh position={[0, 0, 0.037]}>
          <planeGeometry args={[0.82, 1.05]} />
          <meshBasicMaterial map={photo ?? mono} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0.85, 0, 0.35]}>
        <Cyl r={0.15} h={0.34} c={C.coral} position={[0, 0.17, 0]} seg={10} />
        {pens.map(([x, rz, col], i) => (
          <Cyl key={i} r={0.02} h={0.42} c={col} seg={6} position={[x, 0.38, 0]} rotation={[0, 0, rz]} />
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ PICO */

const MOODS = {
  happy: { w: 28, h: 26, r: 11, slant: 0, happy: 1, heart: 0 },
  neutral: { w: 26, h: 32, r: 9, slant: 0, happy: 0, heart: 0 },
  love: { w: 0, h: 0, r: 0, slant: 0, happy: 0, heart: 1 },
  surprised: { w: 22, h: 40, r: 11, slant: 0, happy: 0, heart: 0 },
  sleepy: { w: 28, h: 9, r: 4, slant: 0, happy: 0, heart: 0 },
  angry: { w: 28, h: 28, r: 6, slant: 13, happy: 0, heart: 0 },
  sad: { w: 26, h: 30, r: 9, slant: -12, happy: 0, heart: 0 },
};
const MOOD_ORDER = ['happy', 'neutral', 'love', 'surprised', 'sleepy', 'angry', 'sad'];

function drawEye(ctx, cx, cy, w, h, r, slant, happy, inner) {
  if (w < 1 || h < 1) return;
  ctx.fillStyle = '#d9f3ff';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
  ctx.fillStyle = '#000';
  if (Math.abs(slant) > 0.3) {
    const innerOff = Math.max(slant, 0);
    const outerOff = Math.max(-slant, 0);
    const xl = cx - w / 2 - 2;
    const xr = cx + w / 2 + 2;
    const y0 = cy - h / 2 - 2;
    const yl = y0 + 2 + (inner < 0 ? innerOff : outerOff);
    const yr = y0 + 2 + (inner > 0 ? innerOff : outerOff);
    ctx.beginPath();
    ctx.moveTo(xl, y0);
    ctx.lineTo(xr, y0);
    ctx.lineTo(xr, yr);
    ctx.lineTo(xl, yl);
    ctx.closePath();
    ctx.fill();
  }
  if (happy > 0.02) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + h * 0.52 + (1 - happy) * h * 0.7, w * 0.62, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeart(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.7, cy - s * 1.2, cx, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s * 0.7, cy - s * 1.2, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.9);
  ctx.fillStyle = '#ff9fb2';
  ctx.fill();
}

function usePicoFace(bodyRef) {
  const tex = useCanvasTex(128, 64, () => {}, []);
  const st = useRef({
    i: 0,
    timer: 0,
    blinkIn: 2.2,
    bp: -1,
    jit: 0,
    jitIn: 1.2,
    dx: 0,
    cur: { ...MOODS.happy },
    acc: 0,
    t: 0,
    wig: 0,
  });

  useEffect(() => {
    store.nextMood = () => {
      const s = st.current;
      s.i = (s.i + 1) % MOOD_ORDER.length;
      s.timer = 0;
      s.wig = 1;
    };
    return () => {
      store.nextMood = null;
    };
  }, []);

  useFrame((state, dtRaw) => {
    const s = st.current;
    const dt = Math.min(dtRaw, 0.1);
    s.t += dt;
    s.timer += dt;
    s.acc += dt;
    s.wig = Math.max(0, s.wig - dt * 2.2);
    if (bodyRef.current) bodyRef.current.rotation.z = Math.sin(s.t * 34) * 0.07 * s.wig;

    if (s.timer > 3.6) {
      s.timer = 0;
      s.i = (s.i + 1) % MOOD_ORDER.length;
    }
    s.blinkIn -= dt;
    if (s.blinkIn < 0) {
      s.bp = 0;
      s.blinkIn = 2 + Math.random() * 2.5;
    }
    if (s.bp >= 0) {
      s.bp += dt / 0.16;
      if (s.bp >= 1) s.bp = -1;
    }
    s.jitIn -= dt;
    if (s.jitIn < 0) {
      s.jit = (Math.random() - 0.5) * 4;
      s.jitIn = 1 + Math.random() * 2;
    }
    const target = state.pointer.x * 6 + s.jit;
    s.dx += (target - s.dx) * (1 - Math.exp(-9 * dt));

    const goal = MOODS[MOOD_ORDER[s.i]];
    const k = 1 - Math.exp(-11 * dt);
    for (const key in goal) s.cur[key] += (goal[key] - s.cur[key]) * k;

    if (s.acc < 1 / 30) return;
    s.acc = 0;

    const ctx = tex.image.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 128, 64);
    const c = s.cur;
    const blink = s.bp >= 0 ? 1 - 0.92 * Math.sin(s.bp * Math.PI) : 1;
    const cy = 32 + Math.sin(s.t * 2) * 0.8;
    for (const side of [-1, 1]) {
      drawEye(ctx, 64 + side * 22 + s.dx, cy, c.w, Math.max(2, c.h * blink), c.r, c.slant, c.happy, side < 0 ? 1 : -1);
    }
    if (c.heart > 0.02) {
      const sc = 11 * c.heart * (1 + 0.12 * Math.sin(s.t * 8));
      drawHeart(ctx, 64 - 22 + s.dx * 0.5, cy, sc);
      drawHeart(ctx, 64 + 22 + s.dx * 0.5, cy, sc);
    }
    tex.needsUpdate = true;
  });

  return tex;
}

export function Pico() {
  const body = useRef();
  const face = usePicoFace(body);
  useFrame(({ clock }) => {
    if (!body.current || store.reduce) return;
    body.current.position.y = 0.1 + Math.sin(clock.elapsedTime * 1.4) * 0.012;
    body.current.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.025;
  });
  const pointer = (on) => () => {
    document.body.style.cursor = on ? 'pointer' : '';
  };
  return (
    <group position={[-1.6, 0, 0.1]}>
      <Slab s={[2.1, 1.4, 0.02]} r={0.1} c="#86CBA9" position={[0.05, 0.011, 0.2]} />

      <group
        ref={body}
        position={[0, 0.1, 0]}
        onClick={(e) => {
          e.stopPropagation();
          store.nextMood?.();
        }}
        onPointerOver={pointer(true)}
        onPointerOut={pointer(false)}
      >
        <Cyl r={0.09} h={0.1} c={C.ink} position={[-0.28, 0.0, 0.05]} seg={8} />
        <Cyl r={0.09} h={0.1} c={C.ink} position={[0.28, 0.0, 0.05]} seg={8} />
        <RBox s={[0.95, 0.78, 0.56]} r={0.2} c="#B7EBD3" position={[0, 0.45, 0]} />
        <RBox s={[0.78, 0.5, 0.03]} r={0.09} c="#39426b" position={[0, 0.5, 0.285]} />
        <mesh position={[0, 0.5, 0.302]}>
          <planeGeometry args={[0.66, 0.33]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 0.36, 0.25, 0.286]}>
              <circleGeometry args={[0.055, 12]} />
              <meshBasicMaterial color={C.coral} />
            </mesh>
            <Box s={[0.1, 0.24, 0.14]} c="#86CBA9" position={[sd * 0.52, 0.4, 0.02]} />
          </group>
        ))}
        <Cyl r={0.012} h={0.24} c={C.ink} seg={6} position={[0.2, 0.96, 0]} />
        <Ball r={0.05} c={C.coral} position={[0.2, 1.1, 0]} />
      </group>

      {/* loose parts on the mat */}
      <group position={[0.85, 0.03, 0.55]} rotation={[0, 0.35, 0]}>
        <Slab s={[0.62, 0.28, 0.025]} r={0.02} c="#4A6FE0" />
        <Box s={[0.2, 0.03, 0.17]} c={C.silver} position={[-0.12, 0.028, 0]} />
        <Box s={[0.1, 0.035, 0.1]} c={C.silver} position={[0.3, 0.03, 0]} />
        {[-1, 1].map((sd) => (
          <Box key={sd} s={[0.5, 0.03, 0.025]} c={C.butter} position={[0, 0.028, sd * 0.11]} />
        ))}
      </group>
      <group position={[-0.85, 0.09, 0.6]} rotation={[0, 0.2, Math.PI / 2]}>
        <Cyl r={0.09} h={0.56} c={C.coral} seg={10} />
        <Cyl r={0.06} h={0.6} c={C.silver} seg={10} />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- PlantIT */

function Leaf({ lean, spin, len, c, i }) {
  const g = useRef();
  useFrame(({ clock }) => {
    if (store.reduce) return;
    g.current.rotation.z = lean + Math.sin(clock.elapsedTime * 0.9 + i) * 0.035;
  });
  return (
    <group ref={g} rotation={[0, spin, lean]}>
      <mesh position={[0, len / 2, 0]} scale={[0.15, len / 2, 0.05]} castShadow>
        <sphereGeometry args={[1, 6, 4]} />
        <Mat c={c} />
      </mesh>
    </group>
  );
}

const LEAVES = [
  [0.2, 0.85, '#7FD08A'],
  [-0.3, 0.7, '#5FBF7A'],
  [0.55, 0.78, '#A8DDA0'],
  [-0.6, 0.66, '#7FD08A'],
  [0.85, 0.6, '#5FBF7A'],
  [-0.9, 0.58, '#A8DDA0'],
  [0.35, 0.95, '#5FBF7A'],
  [-0.15, 1.0, '#7FD08A'],
  [0.7, 0.5, '#7FD08A'],
  [-0.45, 0.88, '#A8DDA0'],
];

export function Plant() {
  const screen = useCanvasTex(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#EAF8EA';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#A8DDA0';
      ctx.fillRect(0, 0, w, 150);
      ctx.save();
      ctx.translate(48, 72);
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.moveTo(0, 30);
      ctx.bezierCurveTo(-40, 10, -30, -40, 22, -40);
      ctx.bezierCurveTo(30, 0, 20, 28, 0, 30);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = C.ink;
      ctx.textBaseline = 'middle';
      ctx.font = `800 44px ${FONT_D}`;
      ctx.fillText('PlantIT', 88, 68);
      ctx.font = `500 21px ${FONT_B}`;
      ctx.fillText('Your balcony garden', 28, 122);
      const rows = [
        ['Basil', 0.72, C.leaf],
        ['Chilli', 0.45, C.coral],
        ['Curry leaf', 0.88, C.sky],
      ];
      rows.forEach(([name, level, col], i) => {
        const y = 176 + i * 104;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(20, y, w - 40, 90, 16);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(54, y + 45, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.font = `700 24px ${FONT_B}`;
        ctx.fillText(name, 88, y + 30);
        ctx.fillStyle = '#E3E8F0';
        ctx.beginPath();
        ctx.roundRect(88, y + 54, 124, 12, 6);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.roundRect(88, y + 54, 124 * level, 12, 6);
        ctx.fill();
      });
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.roundRect(20, h - 74, w - 40, 52, 26);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `700 22px ${FONT_B}`;
      ctx.fillText('Add a plant', w / 2, h - 48);
    },
    []
  );

  return (
    <group>
      <group position={[-0.15, 0, 0.2]}>
        <Cyl rt={0.3} r={0.2} h={0.4} c={C.coral} position={[0, 0.2, 0]} seg={10} />
        <Cyl r={0.34} h={0.08} c="#FFB3A5" position={[0, 0.4, 0]} seg={10} />
        <Cyl r={0.29} h={0.02} c="#6B4A3A" position={[0, 0.43, 0]} seg={10} />
        <group position={[0, 0.43, 0]}>
          {LEAVES.map(([lean, len, col], i) => (
            <Leaf key={i} lean={lean} spin={i * 2.4} len={len} c={col} i={i} />
          ))}
        </group>
      </group>

      <group position={[0.7, 0, 0.5]} rotation={[0, -0.3, 0]}>
        <Box s={[0.34, 0.06, 0.3]} c="#ffffff" position={[0, 0.03, -0.06]} />
        <RBox s={[0.5, 0.95, 0.045]} r={0.07} c="#2A3150" position={[0, 0.5, -0.02]} rotation={[-0.22, 0, 0]}>
          <mesh position={[0, 0, 0.0235]}>
            <planeGeometry args={[0.44, 0.88]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
        </RBox>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- laptop */

export function Laptop({ projects }) {
  const screen = useCanvasTex(
    512,
    320,
    (ctx, w) => {
      ctx.fillStyle = '#FBFCFE';
      ctx.fillRect(0, 0, w, 320);
      ctx.fillStyle = '#E9EEF5';
      ctx.fillRect(0, 0, w, 34);
      [C.coral, C.butter, C.mint].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(20 + i * 18, 17, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = C.ink;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.font = `800 30px ${FONT_D}`;
      ctx.fillText('Earlier builds', 24, 54);
      projects.slice(0, 3).forEach((p, i) => {
        const y = 106 + i * 68;
        ctx.fillStyle = '#E9EEF5';
        ctx.beginPath();
        ctx.roundRect(24, y, w - 48, 58, 12);
        ctx.fill();
        ctx.fillStyle = C.sky;
        ctx.beginPath();
        ctx.roundRect(38, y + 13, 32, 32, 8);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.font = `700 22px ${FONT_B}`;
        ctx.fillText(p.name, 86, y + 8);
        ctx.fillStyle = C.ink2;
        ctx.font = `500 16px ${FONT_B}`;
        ctx.fillText(p.domain, 86, y + 34);
      });
    },
    [projects]
  );

  return (
    <group position={[1.85, 0, 0.05]}>
      <Slab s={[1.5, 1.0, 0.05]} r={0.05} c={C.silver} position={[0, 0.025, 0]} />
      <Slab s={[1.3, 0.42, 0.01]} r={0.03} c="#C2C9D6" position={[0, 0.055, -0.18]} />
      <Slab s={[0.5, 0.22, 0.01]} r={0.03} c="#C2C9D6" position={[0, 0.055, 0.28]} />
      <group position={[0, 0.05, -0.5]} rotation={[-0.28, 0, 0]}>
        <RBox s={[1.5, 0.98, 0.04]} r={0.05} c={C.silver} position={[0, 0.49, 0]} />
        <mesh position={[0, 0.49, 0.0215]}>
          <planeGeometry args={[1.42, 0.9]} />
          <meshBasicMaterial color="#14192e" />
        </mesh>
        <mesh position={[0, 0.49, 0.022]}>
          <planeGeometry args={[1.34, 0.84]} />
          <meshBasicMaterial map={screen} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0.95, 0, 0.62]}>
        <Cyl r={0.17} h={0.32} c={C.butter} position={[0, 0.16, 0]} seg={14} />
        <Cyl r={0.15} h={0.02} c="#6B4A3A" position={[0, 0.3, 0]} seg={14} />
        <mesh position={[0.2, 0.17, 0]} rotation={[0, 0, 0]} castShadow>
          <torusGeometry args={[0.09, 0.03, 6, 10]} />
          <Mat c={C.butter} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------- corkboard */

const NOTE_POS = [
  [-0.58, 0.38],
  [0.58, 0.38],
  [-0.58, -0.38],
  [0.58, -0.38],
];
const NOTE_ROT = [0.04, -0.05, 0.03, -0.035];
const NOTE_COL = [C.butter, C.mint, C.lilac, '#FFC2B5'];

function Note({ item, bg, x, y, rot }) {
  const tex = useCanvasTex(
    256,
    200,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.ink;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.font = `800 30px ${FONT_D}`;
      const next = wrap(ctx, item.role, 16, 22, w - 32, 32, 2);
      ctx.font = `500 20px ${FONT_B}`;
      ctx.fillStyle = C.ink2;
      wrap(ctx, item.org, 16, next + 2, w - 32, 24, 2);
      ctx.fillStyle = C.ink;
      ctx.font = `700 19px ${FONT_B}`;
      ctx.fillText(item.date, 16, h - 34);
    },
    [item, bg]
  );
  return (
    <group position={[x, y, 0.06]} rotation={[0, 0, rot]}>
      <RBox s={[0.9, 0.7, 0.014]} r={0.02} c={bg} />
      <mesh position={[0, 0, 0.0105]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <Ball r={0.035} c="#E5484D" position={[0, 0.3, 0.03]} seg={8} />
    </group>
  );
}

export function Board({ timeline }) {
  return (
    <group position={[3.55, 1.75, -1.4]}>
      <RBox s={[2.5, 1.7, 0.08]} r={0.08} c={C.birch} />
      <mesh position={[0, 0, 0.042]} receiveShadow>
        <planeGeometry args={[2.3, 1.5]} />
        <Mat c="#D9A66E" />
      </mesh>
      {timeline.slice(0, 4).map((item, i) => (
        <Note key={item.role + item.org} item={item} bg={NOTE_COL[i]} x={NOTE_POS[i][0]} y={NOTE_POS[i][1]} rot={NOTE_ROT[i]} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ books */

const BOOKS = [
  [1.15, C.lilac, 0.0, 0.02],
  [1.0, C.coral, 0.05, -0.06],
  [1.05, C.butter, -0.04, 0.08],
  [0.9, C.mint, 0.03, -0.04],
  [0.95, C.sky, -0.02, 0.05],
];

export function Books() {
  let y = 0;
  return (
    <group position={[3.0, 0, -0.1]}>
      {BOOKS.map(([w, col, dx, ry], i) => {
        const base = y;
        y += 0.17;
        return (
          <group key={i} position={[dx, base + 0.085, 0]} rotation={[0, ry, 0]}>
            <Box s={[w, 0.16, 0.72]} c={col} />
            <Box s={[w - 0.05, 0.12, 0.68]} c="#F7F8FB" position={[0.02, 0, 0.03]} />
          </group>
        );
      })}
      <Ball r={0.12} c={C.leaf} position={[0.1, 0.9, 0]} seg={7} />
      <Cyl r={0.12} rt={0.15} h={0.14} c={C.coral} position={[0.1, 0.82, 0]} seg={8} />
      <group position={[-0.25, 0.92, 0.05]} rotation={[0, 0.5, Math.PI / 2]}>
        <Cyl r={0.07} h={0.62} c="#ffffff" seg={10} />
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <torusGeometry args={[0.075, 0.014, 5, 10]} />
          <Mat c={C.coral} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------- lamp */

export function Lamp() {
  const light = useRef();
  const bulb = useRef();
  useFrame(() => {
    const n = store.night;
    light.current.intensity = 14 * n;
    bulb.current.emissiveIntensity = 0.1 + 2.4 * n;
  });
  return (
    <group position={[0.95, 0, -1.05]}>
      <Cyl r={0.26} h={0.08} c={C.lilac} position={[0, 0.04, 0]} seg={14} />
      <group position={[0, 0.08, 0]} rotation={[0, 0, -0.25]}>
        <Box s={[0.05, 1.0, 0.05]} c="#ffffff" position={[0, 0.5, 0]} />
        <Ball r={0.06} c={C.ink} position={[0, 1.0, 0]} />
        <group position={[0, 1.0, 0]} rotation={[0, 0, -0.9]}>
          <Box s={[0.05, 0.9, 0.05]} c="#ffffff" position={[0, 0.45, 0]} />
          <group position={[0, 0.9, 0]} rotation={[0, 0, 0.75]}>
            <Cyl rt={0.1} r={0.34} h={0.4} c={C.butter} open double position={[0, -0.15, 0]} seg={14} />
            <mesh position={[0, -0.28, 0]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshStandardMaterial ref={bulb} color="#fff7df" emissive="#ffd48a" emissiveIntensity={0.1} />
            </mesh>
            <pointLight ref={light} position={[0, -0.3, 0]} color="#ffd9a0" intensity={0} distance={7} decay={2} />
          </group>
        </group>
      </group>
    </group>
  );
}
