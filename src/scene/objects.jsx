import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Ball,
  Blob,
  Box,
  C,
  Cyl,
  FONT_B,
  FONT_D,
  Mat,
  RBox,
  Screen,
  Slab,
  corkTex,
  plasterTex,
  puffTex,
  roundedRect,
  useCanvasTex,
  woodTex,
  wrap,
} from './parts';
import { Spring, clamp, lerp, smoothDamp, sway } from './motion';
import { addWind, cheapGlass, glowThrough, prepare } from './models';
import { store } from '../store';

const TAU = Math.PI * 2;
const MOBILE = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

/* True the first frame after the camera settles on `stop`. Objects use it to react to being looked at. */
function useArrival(stop) {
  const seen = useRef(store.arrivedAt);
  return () => {
    if (store.arrivedStop === stop && store.arrivedAt !== seen.current) {
      seen.current = store.arrivedAt;
      return true;
    }
    return false;
  };
}

const setCursor = (on) => () => {
  document.body.style.cursor = on ? 'pointer' : '';
};

/* ------------------------------------------------------------------ room */

function Clock() {
  const hr = useRef();
  const mn = useRef();
  const sc = useRef();
  const spring = useMemo(() => new Spring(240, 12), []);
  const tick = useRef(null);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const d = new Date();
    const sec = d.getSeconds();
    const m = d.getMinutes() + sec / 60;
    const h = (d.getHours() % 12) + m / 60;
    mn.current.rotation.z = -(m / 60) * TAU;
    hr.current.rotation.z = -(h / 12) * TAU;
    // the second hand steps once a second and settles with a tiny overshoot, like a quartz movement
    if (tick.current === null) {
      tick.current = { last: sec, n: sec };
      spring.x = spring.t = -(sec / 60) * TAU;
    } else if (sec !== tick.current.last) {
      tick.current.last = sec;
      tick.current.n += 1;
      spring.t = -(tick.current.n / 60) * TAU;
    }
    sc.current.rotation.z = store.reduce ? spring.t : spring.step(dt);
  });
  return (
    <group position={[1.35, 2.55, -1.42]}>
      <Cyl r={0.47} h={0.07} c="#232426" rotation={[Math.PI / 2, 0, 0]} seg={24} rough={0.55} />
      <Cyl r={0.4} h={0.08} c="#F4F1EA" rotation={[Math.PI / 2, 0, 0]} seg={24} position={[0, 0, 0.01]} rough={0.8} />
      {Array.from({ length: 12 }, (_, i) => {
        const big = i % 3 === 0;
        const a = (i * Math.PI) / 6;
        return (
          <Box
            key={i}
            s={[big ? 0.04 : 0.022, big ? 0.09 : 0.05, 0.02]}
            c="#1b1c1f"
            position={[Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0.06]}
            rotation={[0, 0, -a]}
          />
        );
      })}
      <group ref={hr} position={[0, 0, 0.07]}>
        <Box s={[0.05, 0.22, 0.02]} c="#1b1c1f" position={[0, 0.1, 0]} />
      </group>
      <group ref={mn} position={[0, 0, 0.09]}>
        <Box s={[0.035, 0.32, 0.02]} c="#1b1c1f" position={[0, 0.14, 0]} />
      </group>
      <group ref={sc} position={[0, 0, 0.115]}>
        <Box s={[0.012, 0.36, 0.01]} c="#C8362B" position={[0, 0.12, 0]} />
        <Box s={[0.02, 0.08, 0.01]} c="#C8362B" position={[0, -0.07, 0]} />
      </group>
      <Ball r={0.035} c="#1b1c1f" position={[0, 0, 0.12]} metal={0.6} rough={0.35} />
    </group>
  );
}

export function Room() {
  const wall = useMemo(() => plasterTex(), []);
  const wood = useMemo(() => woodTex(), []);
  const topGeo = useMemo(() => {
    const w = 7.8 - 0.03;
    const h = 2.7 - 0.03;
    const g = new THREE.ShapeGeometry(roundedRect(w, h, 0.125), 12);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i += 1) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
    return g;
  }, []);
  useEffect(() => () => topGeo.dispose(), [topGeo]);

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
        <Mat c="#D4C9B8" rough={0.8} />
      </mesh>
      <mesh receiveShadow position={[0, 10, -1.46]}>
        <planeGeometry args={[60, 26]} />
        <Mat c={C.mist} rough={0.96} bumpMap={wall} bumpScale={0.6} />
      </mesh>
      <Box s={[60, 0.3, 0.08]} c="#F3F1EC" rough={0.6} position={[0, -2.15, -1.42]} />
      <Slab s={[7.8, 2.7, 0.16]} r={0.14} c="#D9B98E" rough={0.6} position={[0, -0.08, -0.05]} />
      <mesh geometry={topGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, -0.05]} receiveShadow>
        <meshPhysicalMaterial
          map={wood}
          bumpMap={wood}
          bumpScale={0.35}
          roughness={0.58}
          clearcoat={0.22}
          clearcoatRoughness={0.4}
        />
      </mesh>
      <Box s={[7.4, 0.2, 0.06]} c={C.birchDark} rough={0.6} position={[0, -0.26, 1.24]} />
      {legs.map(([x, z]) => (
        <Box key={`${x}${z}`} s={[0.16, 2.14, 0.16]} c={C.birchDark} rough={0.6} position={[x, -1.23, z]} />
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
      t.anisotropy = 8;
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
  const tilt = useRef();
  const group = useRef();
  const arrived = useArrival('about');
  const px = useMemo(() => ({ v: 0 }), []);
  const hover = useRef(false);
  const rx = useMemo(() => new Spring(70, 5), []);
  const mono = useCanvasTex(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = '#E9E2D3';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#C9D5DC';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.2, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A9BBA8';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.74);
      ctx.lineTo(w * 0.45, h * 0.54);
      ctx.lineTo(w, h * 0.8);
      ctx.lineTo(w, h);
      ctx.fill();
      ctx.fillStyle = '#2A2F3A';
      ctx.font = `800 118px ${FONT_D}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AS', w / 2, h * 0.46);
    },
    []
  );
  const pens = [
    [-0.05, 0.2, '#1b1c1f'],
    [0.04, -0.18, '#2B4C8C'],
    [0.0, 0.05, '#3F6B4A'],
  ];

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    if (arrived()) rx.kick(-1.6);
    // the frame leans a little toward the pointer, and rocks when the camera arrives
    const target = store.reduce ? 0 : state.pointer.x * 0.05 + (hover.current ? 0.04 : 0);
    group.current.rotation.y = 0.22 + smoothDamp(group.current.rotation.y - 0.22, target, px, 0.35, dt);
    tilt.current.rotation.x = -0.14 + (store.reduce ? 0 : rx.step(dt));
  });

  return (
    <group
      ref={group}
      position={[-3.0, 0, -0.85]}
      rotation={[0, 0.22, 0]}
      onPointerOver={() => {
        hover.current = true;
      }}
      onPointerOut={() => {
        hover.current = false;
      }}
    >
      <Blob x={0} z={0.1} w={1.5} d={0.9} o={0.3} />
      <group ref={tilt} position={[0, 0.66, 0]} rotation={[-0.14, 0, 0]}>
        <RBox s={[1.0, 1.25, 0.07]} r={0.05} c="#CDAB7F" rough={0.55} />
        <mesh position={[0, 0, 0.0358]}>
          <planeGeometry args={[0.9, 1.15]} />
          <meshStandardMaterial color="#F4F1EA" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.0366]}>
          <planeGeometry args={[0.7, 0.92]} />
          <meshPhysicalMaterial map={photo ?? mono} roughness={0.6} clearcoat={0.7} clearcoatRoughness={0.08} />
        </mesh>
      </group>
      <group position={[0.85, 0, 0.35]}>
        <Blob w={0.55} d={0.55} o={0.35} />
        <Cyl r={0.15} h={0.34} c="#E8E3D8" position={[0, 0.17, 0]} seg={10} coat={0.25} rough={0.5} />
        {pens.map(([x, rz, col], i) => (
          <Cyl key={i} r={0.02} h={0.42} c={col} seg={6} position={[x, 0.38, 0]} rotation={[0, 0, rz]} rough={0.4} coat={0.3} />
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ vase */

/* A glass vase of flowers behind the frame. The flowers lean a little in the same breeze as the plant. */
export function Vase({ model }) {
  const uni = useMemo(() => ({ uTime: { value: 0 }, uGust: { value: 0 } }), []);
  const group = useMemo(() => {
    if (!model) return null;
    const g = prepare(model, { height: 1.0 });
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.raycast = () => {};
      if (o.name.startsWith('Glass')) {
        cheapGlass(o.material);
        o.castShadow = false;
        o.renderOrder = 2;
      } else {
        addWind(o, uni, 0.035);
      }
    });
    return g;
  }, [model, uni]);

  useFrame(({ clock }) => {
    uni.uTime.value = store.reduce ? 0 : clock.elapsedTime + 3;
    uni.uGust.value = 0;
  });

  if (!group) return null;
  return (
    <group position={[-2.3, 0, -1.08]} rotation={[0, 0.6, 0]}>
      <Blob w={0.9} d={0.9} o={0.36} />
      <primitive object={group} />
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

function usePicoFace(onMood) {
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
  });

  useEffect(() => {
    store.nextMood = () => {
      const s = st.current;
      s.i = (s.i + 1) % MOOD_ORDER.length;
      s.timer = 0;
      onMood?.();
    };
    store.cheer = () => {
      const s = st.current;
      if (MOOD_ORDER[s.i] === 'sleepy' || MOOD_ORDER[s.i] === 'sad' || MOOD_ORDER[s.i] === 'angry') {
        s.i = 0;
        s.timer = 1.4;
      }
    };
    return () => {
      store.nextMood = null;
      store.cheer = null;
    };
  }, [onMood]);

  useFrame((state, dtRaw) => {
    const s = st.current;
    const dt = Math.min(dtRaw, 0.1);
    s.t += dt;
    s.timer += dt;
    s.acc += dt;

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
  const ant = useRef();
  const led = useRef();
  const hop = useMemo(() => new Spring(190, 11), []);
  const wob = useMemo(() => new Spring(260, 9), []);
  const antS = useMemo(() => new Spring(110, 3.2), []);
  const yaw = useMemo(() => ({ v: 0 }), []);
  const pitch = useMemo(() => ({ v: 0 }), []);
  const prev = useRef({ hopV: 0 });
  const arrived = useArrival('pico');
  const onMood = useMemo(
    () => () => {
      hop.kick(2.7);
      wob.kick(14);
    },
    [hop, wob]
  );
  const face = usePicoFace(onMood);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    if (arrived()) {
      hop.kick(1.5);
      antS.kick(2.4);
    }

    const y = hop.step(dt);
    const v = hop.v;
    const w = wob.step(dt);
    // stretch going up, squash landing, always keeping volume
    const sy = 1 + clamp(v * 0.045, -0.13, 0.13) + (store.reduce ? 0 : Math.sin(t * 1.7) * 0.01);
    const sx = 1 / Math.sqrt(sy);
    body.current.position.y = 0.1 + Math.max(0, y);
    body.current.scale.set(sx, sy, sx);

    // PICO turns its head toward the visitor
    const px = store.reduce ? 0 : state.pointer.x;
    const py = store.reduce ? 0 : state.pointer.y;
    body.current.rotation.y = smoothDamp(body.current.rotation.y, px * 0.3, yaw, 0.35, dt);
    body.current.rotation.x = smoothDamp(body.current.rotation.x, -py * 0.06, pitch, 0.4, dt);
    body.current.rotation.z = w * 0.08 + (store.reduce ? 0 : Math.sin(t * 0.9) * 0.008);

    // the antenna lags behind whatever the body just did
    antS.kick(-(v - prev.current.hopV) * 0.7 - yaw.v * 0.02);
    prev.current.hopV = v;
    ant.current.rotation.z = (store.reduce ? 0 : antS.step(dt)) + (store.reduce ? 0 : sway(t, 2) * 0.04);
    ant.current.rotation.x = store.reduce ? 0 : sway(t * 0.8, 5) * 0.03;
    // the status light breathes slowly, like a standby LED
    led.current.emissiveIntensity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1));
  });

  return (
    <group position={[-1.6, 0, 0.1]}>
      <Slab s={[2.1, 1.4, 0.02]} r={0.1} c="#3D4148" rough={1} position={[0.05, 0.011, 0.2]} />
      <Blob x={0} z={0.05} w={1.3} d={1.0} o={0.42} y={0.024} />

      <group
        ref={body}
        position={[0, 0.1, 0]}
        onClick={(e) => {
          e.stopPropagation();
          store.nextMood?.();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
          store.cheer?.();
        }}
        onPointerOut={setCursor(false)}
      >
        <Cyl r={0.09} h={0.1} c={C.ink} position={[-0.28, 0.0, 0.05]} seg={8} rough={0.8} />
        <Cyl r={0.09} h={0.1} c={C.ink} position={[0.28, 0.0, 0.05]} seg={8} rough={0.8} />
        <RBox s={[0.95, 0.78, 0.56]} r={0.2} c="#A9D9C2" rough={0.42} coat={0.15} coatRough={0.35} position={[0, 0.45, 0]} />
        <RBox s={[0.78, 0.5, 0.03]} r={0.09} c="#14161b" rough={0.28} coat={0.7} position={[0, 0.5, 0.285]} />
        <Screen map={face} w={0.66} h={0.33} glow={1.55} position={[0, 0.5, 0.3015]} />
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <Box s={[0.1, 0.24, 0.14]} c="#8EBFA8" rough={0.5} position={[sd * 0.52, 0.4, 0.02]} />
          </group>
        ))}
        <group ref={ant} position={[0.2, 0.84, 0]}>
          <Cyl r={0.012} h={0.24} c="#8B9099" seg={6} position={[0, 0.12, 0]} metal={0.9} rough={0.35} />
          <mesh position={[0, 0.26, 0]} castShadow>
            <sphereGeometry args={[0.05, 24, 16]} />
            <meshStandardMaterial ref={led} color="#6b1410" emissive="#ff3a2a" emissiveIntensity={0.9} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* loose parts on the mat */}
      <group position={[0.85, 0.03, 0.55]} rotation={[0, 0.35, 0]}>
        <Blob w={0.9} d={0.55} o={0.3} y={-0.0} />
        <Slab s={[0.62, 0.28, 0.025]} r={0.02} c="#15181e" rough={0.4} coat={0.35} />
        <Box s={[0.2, 0.03, 0.17]} c={C.silver} metal={0.9} rough={0.3} position={[-0.12, 0.028, 0]} />
        <Box s={[0.1, 0.035, 0.1]} c={C.silver} metal={0.9} rough={0.3} position={[0.3, 0.03, 0]} />
        {[-1, 1].map((sd) => (
          <Box key={sd} s={[0.5, 0.03, 0.025]} c="#C9A24B" metal={1} rough={0.3} position={[0, 0.028, sd * 0.11]} />
        ))}
      </group>
      <group position={[-0.85, 0.09, 0.6]} rotation={[0, 0.2, Math.PI / 2]}>
        <Cyl r={0.09} h={0.56} c="#2A2D33" seg={10} rough={0.55} />
        <Cyl r={0.06} h={0.6} c={C.silver} seg={10} metal={0.9} rough={0.28} />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- PlantIT */

/* A leaf blade: pointed, folded along the midrib, curling over at the tip. */
function makeLeafGeometry(len, bend) {
  const rows = 12;
  const cols = 4;
  const pos = [];
  const col = [];
  const idx = [];
  for (let j = 0; j <= rows; j += 1) {
    const t = j / rows;
    const half = 0.17 * Math.sin(Math.PI * t ** 0.72) * (1 - 0.1 * t);
    for (let i = -cols; i <= cols; i += 1) {
      const u = i / cols;
      pos.push(bend * t * t * len * 0.34 + u * half, t * len, Math.abs(u) * half * 0.55 + t * t * 0.03);
      const shade = 0.72 + 0.34 * t + 0.08 * (1 - Math.abs(u));
      col.push(shade, shade, shade);
    }
  }
  const w = cols * 2 + 1;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < w - 1; i += 1) {
      const a = j * w + i;
      idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Leaf({ lean, spin, len, c, i, gust }) {
  const g = useRef();
  const geo = useMemo(() => makeLeafGeometry(len, lean > 0 ? -1 : 1), [len, lean]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    if (store.reduce) return;
    const t = clock.elapsedTime;
    // wind arrives at each leaf a moment after the one before it; longer leaves move more
    const wind = sway(t * 0.9 - i * 0.45, i) * (0.03 + len * 0.025);
    const shiver = gust.x * (0.4 + len * 0.5) * (i % 2 ? 1 : -1) * 0.22;
    g.current.rotation.z = lean + wind + shiver;
    g.current.rotation.x = sway(t * 0.7 + i, i * 1.7) * 0.025 + gust.x * 0.08 * (i % 3 ? 1 : -1);
  });
  return (
    <group ref={g} rotation={[0, spin, lean]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial
          color={c}
          roughness={0.5}
          vertexColors
          side={THREE.DoubleSide}
          emissive={c}
          emissiveIntensity={0.07}
        />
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

function drawPhone(ctx, w, h, t = -1) {
  const live = t >= 0;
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
  ctx.textAlign = 'left';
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
    // water levels drift slowly while the phone is on screen
    const lv = live ? clamp(level + Math.sin(t * 1.1 + i * 1.7) * 0.07, 0.05, 1) : level;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(20, y, w - 40, 90, 16);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(54, y + 45, 20 + (live ? Math.sin(t * 2 + i) * 1.2 : 0), 0, Math.PI * 2);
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
    ctx.roundRect(88, y + 54, 124 * lv, 12, 6);
    ctx.fill();
  });
  const pulse = live ? 1 + Math.sin(t * 3) * 0.02 : 1;
  ctx.fillStyle = live && Math.sin(t * 3) > 0.6 ? '#2d3763' : C.ink;
  ctx.beginPath();
  ctx.roundRect(20 + (w - 40) * (1 - pulse) * 0.5, h - 74, (w - 40) * pulse, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `700 22px ${FONT_B}`;
  ctx.fillText('Add a plant', w / 2, h - 48);
}

/* The glTF plant. Its leaves bend in the wind with a shader, and light seems to pass through them. */
function RealPlant({ model, gust }) {
  const uni = useMemo(() => ({ uTime: { value: 0 }, uGust: { value: 0 } }), []);
  const { group, leaves } = useMemo(() => {
    const g = prepare(model, { height: 1.5 });
    let lv = null;
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.raycast = () => {};
      if (o.name === 'leaves') lv = o;
    });
    if (lv) {
      glowThrough(lv.material, 0.17);
      addWind(lv, uni, 0.04);
    }
    return { group: g, leaves: lv };
  }, [model, uni]);

  useFrame(({ clock }) => {
    uni.uTime.value = store.reduce ? 0 : clock.elapsedTime;
    uni.uGust.value = store.reduce ? 0 : clamp(Math.abs(gust.x) * 3, 0, 1);
    // by lamp light the leaves stop glowing from within
    if (leaves) leaves.material.emissiveIntensity = 0.17 * (1 - 0.75 * store.night);
  });
  return <primitive object={group} />;
}

export function Plant({ model }) {
  const screen = useCanvasTex(256, 512, (ctx, w, h, t) => drawPhone(ctx, w, h, t), []);
  const glow = useRef();
  const gust = useMemo(() => new Spring(46, 2.6), []);
  const arrived = useArrival('plantit');
  const redraw = useRef(0);
  const glowS = useMemo(() => ({ v: 0 }), []);
  const lastHover = useRef(0);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    if (arrived()) gust.kick(2.2);
    gust.step(dt);

    const on = store.stop === 'plantit';
    glow.current.emissiveIntensity = smoothDamp(glow.current.emissiveIntensity, on ? 1.25 : 0.8, glowS, 0.4, dt);
    if (on && !store.reduce) {
      redraw.current += dt;
      if (redraw.current > 1 / 20) {
        redraw.current = 0;
        screen.userData.paint?.(t);
      }
    }
  });

  const poke = () => {
    const now = performance.now();
    if (now - lastHover.current > 700) {
      lastHover.current = now;
      gust.kick(1.8);
    }
  };

  return (
    <group>
      <group position={[-0.3, 0, 0.18]} onPointerOver={poke} onClick={poke}>
        {model ? (
          <>
            <Blob w={1.15} d={1.15} o={0.42} />
            <RealPlant model={model} gust={gust} />
            {/* the hover area: leaves are too fiddly to test against */}
            <mesh position={[0, 0.75, 0]}>
              <cylinderGeometry args={[0.6, 0.4, 1.5, 8]} />
              <meshBasicMaterial visible={false} />
            </mesh>
          </>
        ) : (
          <>
            <Blob w={1.0} d={1.0} o={0.4} />
            <Cyl rt={0.3} r={0.2} h={0.4} c={C.coral} position={[0, 0.2, 0]} seg={10} rough={0.45} coat={0.45} coatRough={0.3} />
            <Cyl r={0.34} h={0.08} c="#FFB3A5" position={[0, 0.4, 0]} seg={10} rough={0.45} coat={0.45} coatRough={0.3} />
            <Cyl r={0.29} h={0.02} c="#5A3E30" position={[0, 0.43, 0]} seg={10} rough={1} />
            <group position={[0, 0.43, 0]}>
              {LEAVES.map(([lean, len, col], i) => (
                <Leaf key={i} lean={lean} spin={i * 2.4} len={len} c={col} i={i} gust={gust} />
              ))}
            </group>
          </>
        )}
      </group>

      <group position={[0.7, 0, 0.5]} rotation={[0, -0.3, 0]}>
        <Blob w={0.7} d={0.7} o={0.34} />
        <Box s={[0.34, 0.06, 0.3]} c="#BFC3CA" metal={0.8} rough={0.4} position={[0, 0.03, -0.06]} />
        <RBox s={[0.5, 0.95, 0.045]} r={0.07} c="#101216" rough={0.3} coat={0.5} position={[0, 0.5, -0.02]} rotation={[-0.22, 0, 0]}>
          <Screen map={screen} w={0.44} h={0.88} glow={0.8} matRef={glow} position={[0, 0, 0.0232]} />
        </RBox>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- laptop */

function Steam({ n = MOBILE ? 4 : 7, y = 0.3 }) {
  const refs = useRef([]);
  const map = useMemo(() => puffTex(), []);
  useFrame(({ clock }) => {
    if (store.reduce) return;
    const t = clock.elapsedTime;
    const warm = store.night;
    refs.current.forEach((sp, i) => {
      if (!sp) return;
      const k = (t * 0.28 + i / n) % 1;
      sp.position.set(sway(t * 1.1 + i * 2.1, i) * 0.045 * k + sway(k * 5, i) * 0.02, k * 0.6, sway(t + i, 3) * 0.02);
      const s = 0.07 + k * 0.2;
      sp.scale.set(s, s, 1);
      sp.material.opacity = Math.sin(Math.PI * k) ** 1.4 * 0.34;
      sp.material.color.setRGB(lerp(0.93, 0.85, warm), lerp(0.95, 0.75, warm), lerp(0.98, 0.6, warm));
    });
  });
  return (
    <group position={[0, y, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <sprite key={i} ref={(el) => (refs.current[i] = el)}>
          <spriteMaterial map={map} transparent depthWrite={false} opacity={0} />
        </sprite>
      ))}
    </group>
  );
}

function Keys() {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let n = 0;
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 12; c += 1) {
        m.makeTranslation(-0.55 + c * 0.1, 0.002, -0.07 + r * 0.075);
        ref.current.setMatrixAt(n, m);
        n += 1;
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 60]} position={[0, 0.06, -0.18]} castShadow receiveShadow>
      <boxGeometry args={[0.086, 0.014, 0.06]} />
      <meshStandardMaterial color="#202226" roughness={0.55} />
    </instancedMesh>
  );
}

/* The glTF teacup and saucer, with tea in it and steam rising. */
function Teacup({ model }) {
  const group = useMemo(() => {
    const g = prepare(model, { width: 0.7 });
    const obj = g.userData.obj;
    obj.traverse((o) => {
      if (o.isMesh) o.raycast = () => {};
    });
    // the tea: a glossy dark disc just under the rim, in the model's own units (metres)
    const tea = new THREE.Mesh(
      new THREE.CircleGeometry(0.0425, 40),
      new THREE.MeshPhysicalMaterial({
        color: '#6a3410',
        roughness: 0.05,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
      })
    );
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(0, 0.0548, 0);
    tea.receiveShadow = true;
    tea.raycast = () => {};
    obj.add(tea);
    return g;
  }, [model]);
  return (
    <group>
      <Blob w={1.0} d={1.0} o={0.4} />
      <primitive object={group} />
      <Steam y={0.34} />
    </group>
  );
}

export function Laptop({ projects, cup }) {
  const screen = useCanvasTex(
    512,
    320,
    (ctx, w, h, t = -1) => {
      const hi = t < 0 ? -1 : Math.floor(t / 1.3) % 3;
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
      if (t >= 0 && t % 1 < 0.55) {
        const tw = ctx.measureText('Earlier builds').width;
        ctx.fillRect(24 + tw + 6, 56, 3, 30);
      }
      projects.slice(0, 3).forEach((p, i) => {
        const y = 106 + i * 68;
        ctx.fillStyle = i === hi ? '#D2E8FF' : '#E9EEF5';
        ctx.beginPath();
        ctx.roundRect(24, y, w - 48, 58, 12);
        ctx.fill();
        ctx.fillStyle = i === hi ? C.cobalt : C.sky;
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
  const glow = useRef();
  const glowS = useMemo(() => ({ v: 0 }), []);
  const redraw = useRef(0);
  const lid = useRef();
  const lidS = useMemo(() => new Spring(60, 6.5), []);
  const arrived = useArrival('laptop');

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    const on = store.stop === 'laptop';
    if (arrived()) lidS.kick(-0.5);
    lid.current.rotation.x = -0.28 + (store.reduce ? 0 : lidS.step(dt));
    glow.current.emissiveIntensity =
      smoothDamp(glow.current.emissiveIntensity, on ? 1.2 : 0.78, glowS, 0.45, dt) + (store.reduce ? 0 : Math.sin(t * 40) * 0.004);
    if (on && !store.reduce) {
      redraw.current += dt;
      if (redraw.current > 1 / 15) {
        redraw.current = 0;
        screen.userData.paint?.(t);
      }
    }
  });

  return (
    <group position={[1.85, 0, 0.05]}>
      <Blob w={2.0} d={1.5} o={0.38} />
      <Slab s={[1.5, 1.0, 0.05]} r={0.05} c={C.silver} metal={0.9} rough={0.4} position={[0, 0.025, 0]} />
      <Slab s={[1.3, 0.42, 0.01]} r={0.03} c="#26282c" metal={0.2} rough={0.7} position={[0, 0.055, -0.18]} />
      <Keys />
      <Slab s={[0.5, 0.22, 0.01]} r={0.03} c="#BEC2C8" metal={0.8} rough={0.45} position={[0, 0.055, 0.28]} />
      <group ref={lid} position={[0, 0.05, -0.5]} rotation={[-0.28, 0, 0]}>
        <RBox s={[1.5, 0.98, 0.04]} r={0.05} c={C.silver} metal={0.9} rough={0.4} position={[0, 0.49, 0]} />
        <mesh position={[0, 0.49, 0.0215]}>
          <planeGeometry args={[1.42, 0.9]} />
          <meshStandardMaterial color="#0d1122" roughness={0.2} />
        </mesh>
        <Screen map={screen} w={1.34} h={0.84} glow={0.78} matRef={glow} position={[0, 0.49, 0.0222]} />
      </group>
      {cup ? (
        <group position={[1.12, 0, 0.74]} rotation={[0, 0.5, 0]}>
          <Teacup model={cup} />
        </group>
      ) : (
        <group position={[0.95, 0, 0.62]}>
          <Blob w={0.7} d={0.7} o={0.4} />
          <Cyl r={0.17} h={0.32} c={C.butter} position={[0, 0.16, 0]} seg={14} rough={0.28} coat={0.9} coatRough={0.12} />
          <Cyl r={0.15} h={0.02} c="#3B2418" position={[0, 0.3, 0]} seg={14} rough={0.25} coat={0.8} coatRough={0.1} />
          <mesh position={[0.2, 0.17, 0]} castShadow>
            <torusGeometry args={[0.09, 0.03, 14, 24]} />
            <Mat c={C.butter} rough={0.28} coat={0.9} coatRough={0.12} />
          </mesh>
          <Steam />
        </group>
      )}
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
const NOTE_COL = [C.butter, C.mint, C.lilac, '#EBB1A0'];

function Note({ item, bg, x, y, rot, index }) {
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
  const pivot = useRef();
  const spring = useMemo(() => new Spring(26, 1.5), []);
  const arrived = useArrival('board');
  const pending = useRef(null);
  const lastVel = useRef(0);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    if (arrived()) pending.current = t + index * 0.09;
    if (pending.current !== null && t >= pending.current) {
      pending.current = null;
      spring.kick((index % 2 ? 1 : -1) * 1.1);
    }
    // a bump in the camera moves the whole board a little
    spring.kick(-(store.vel - lastVel.current) * 0.05 * (index % 2 ? 1 : -1));
    lastVel.current = store.vel;
    const draft = store.reduce ? 0 : sway(t * 0.55 + index * 1.7, index) * 0.01;
    pivot.current.rotation.z = rot + draft + (store.reduce ? 0 : spring.step(dt));
  });

  return (
    <group ref={pivot} position={[x, y + 0.3, 0.06]} rotation={[0, 0, rot]}>
      <group position={[0, -0.3, 0]}>
        <RBox s={[0.9, 0.7, 0.014]} r={0.02} c={bg} rough={0.9} />
        <mesh position={[0, 0, 0.0085]}>
          <planeGeometry args={[0.9, 0.7]} />
          <meshStandardMaterial map={tex} roughness={0.9} />
        </mesh>
      </group>
      <Ball r={0.035} c="#C23B30" position={[0, 0, 0.03]} rough={0.25} coat={0.9} />
    </group>
  );
}

export function Board({ timeline }) {
  const cork = useMemo(() => corkTex(), []);
  return (
    <group position={[3.55, 1.75, -1.4]}>
      <RBox s={[2.5, 1.7, 0.08]} r={0.08} c={C.birch} rough={0.6} />
      <mesh position={[0, 0, 0.0415]} receiveShadow>
        <planeGeometry args={[2.3, 1.5]} />
        <meshStandardMaterial map={cork} bumpMap={cork} bumpScale={1.6} roughness={0.95} />
      </mesh>
      {timeline.slice(0, 4).map((item, i) => (
        <Note key={item.role + item.org} item={item} bg={NOTE_COL[i]} x={NOTE_POS[i][0]} y={NOTE_POS[i][1]} rot={NOTE_ROT[i]} index={i} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ books */

const BOOKS = [
  [1.15, '#2E4A6B', 0.0, 0.02],
  [1.0, '#8C3B34', 0.05, -0.06],
  [1.05, '#C2A87A', -0.04, 0.08],
  [0.9, '#4B6B50', 0.03, -0.04],
  [0.95, '#E2D8C0', -0.02, 0.05],
];

export function Books() {
  let y = 0;
  const roll = useRef();
  const lift = useMemo(() => new Spring(90, 9), []);
  const arrived = useArrival('books');
  const hover = useRef(false);
  const succ = useRef();

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    if (arrived()) lift.kick(0.9);
    lift.t = hover.current ? 0.06 : 0;
    const l = lift.step(dt);
    roll.current.position.y = 0.92 + (store.reduce ? 0 : l);
    roll.current.rotation.y = 0.5 + (store.reduce ? 0 : l * 2.4);
    succ.current.rotation.z = store.reduce ? 0 : sway(t * 0.6, 9) * 0.015;
  });

  return (
    <group position={[3.0, 0, -0.1]}>
      <Blob w={1.9} d={1.3} o={0.4} />
      {BOOKS.map(([w, col, dx, ry], i) => {
        const base = y;
        y += 0.17;
        return (
          <group key={i} position={[dx, base + 0.085, 0]} rotation={[0, ry, 0]}>
            <Box s={[w, 0.16, 0.72]} c={col} rough={0.85} />
            <Box s={[w - 0.05, 0.12, 0.68]} c="#EFE9DA" rough={0.95} position={[0.02, 0, 0.03]} />
          </group>
        );
      })}
      <group ref={succ} position={[0.1, 0.92, 0]}>
        <Cyl r={0.12} rt={0.15} h={0.14} c="#B8664A" rough={0.85} />
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * TAU;
          const ring = i % 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * (0.06 + ring * 0.015), 0.1 + ring * 0.025, Math.sin(a) * (0.06 + ring * 0.015)]}
              rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]}
              scale={[0.05, 0.11, 0.032]}
              castShadow
            >
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color={ring ? '#8DB87F' : '#6F9F66'} roughness={0.55} />
            </mesh>
          );
        })}
      </group>
      <group
        ref={roll}
        position={[-0.25, 0.92, 0.05]}
        rotation={[0, 0.5, Math.PI / 2]}
        onPointerOver={() => {
          hover.current = true;
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hover.current = false;
          document.body.style.cursor = '';
        }}
      >
        <Cyl r={0.07} h={0.62} c="#F1E9D6" seg={10} rough={0.8} />
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <torusGeometry args={[0.075, 0.014, 10, 24]} />
          <Mat c="#8E2430" rough={0.5} coat={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------- lamp */

export function Lamp() {
  const spot = useRef();
  const wash = useRef();
  const bulb = useRef();
  const halo = useRef();
  const arm = useRef();
  const head = useRef();
  const armS = useMemo(() => new Spring(34, 1.6), []);
  const headS = useMemo(() => new Spring(48, 1.9), []);
  const prev = useRef({ vel: 0, night: 0 });
  const flick = useRef(0);
  const puff = useMemo(() => puffTex(), []);
  const target = useRef();
  useEffect(() => {
    spot.current.target = target.current;
  }, []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    // the lamp stays off behind the loading screen and clicks on as it lifts
    const n = store.entered ? store.night : 0;

    // the lamp arm swings a little when the camera swoops past it
    const dv = store.vel - prev.current.vel;
    prev.current.vel = store.vel;
    armS.kick(-dv * 0.11);
    headS.kick(-dv * 0.16);
    arm.current.rotation.z = -0.25 + (store.reduce ? 0 : armS.step(dt) * 0.5);
    head.current.rotation.z = 0.75 + (store.reduce ? 0 : headS.step(dt));

    // switching on: a quick warm-up flicker
    if (prev.current.night < 0.3 && n >= 0.3) flick.current = 1;
    prev.current.night = n;
    flick.current = Math.max(0, flick.current - dt * 1.8);
    const f = 1 - flick.current * (0.35 + 0.65 * Math.abs(Math.sin(t * 38) * Math.sin(t * 17))) * 0.8;

    spot.current.intensity = 26 * n * f;
    wash.current.intensity = 5 * n * f;
    bulb.current.emissiveIntensity = (0.12 + 3.2 * n) * f;
    halo.current.material.opacity = 0.62 * n * f;
  });

  return (
    <group position={[0.95, 0, -1.05]}>
      <Blob w={1.05} d={0.8} o={0.4} />
      {/* A weighted, slightly asymmetric base gives the lamp a believable centre of gravity. */}
      <RBox s={[0.72, 0.12, 0.52]} r={0.06} c="#27313A" position={[0, 0.07, 0]} rough={0.42} metal={0.35} />
      <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.018, 8, 24]} />
        <meshStandardMaterial color="#B8894A" roughness={0.35} metalness={0.72} />
      </mesh>
      <group ref={arm} position={[0, 0.08, 0]} rotation={[0, 0, -0.25]}>
        <Box s={[0.075, 0.8, 0.075]} c="#27313A" metal={0.7} rough={0.38} position={[0.04, 0.42, 0]} rotation={[0, 0, 0.12]} />
        <Ball r={0.075} c="#B8894A" position={[0, 0.84, 0]} metal={0.75} rough={0.28} />
        <group position={[0, 0.84, 0]} rotation={[0, 0, -0.82]}>
          <Box s={[0.075, 0.82, 0.075]} c="#27313A" metal={0.7} rough={0.38} position={[0, 0.41, 0]} />
          <Ball r={0.06} c="#B8894A" position={[0, 0.82, 0]} metal={0.75} rough={0.28} />
          <group ref={head} position={[0, 0.82, 0]} rotation={[0, 0, 0.68]}>
            <Cyl rt={0.12} r={0.33} h={0.38} c="#D8C8A8" open double position={[0, -0.16, 0]} seg={18} rough={0.68} />
            <mesh position={[0, -0.355, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.245, 0.018, 8, 24]} />
              <meshStandardMaterial color="#B8894A" roughness={0.3} metalness={0.7} />
            </mesh>
            <mesh position={[0, -0.28, 0]}>
              <sphereGeometry args={[0.105, 20, 14]} />
              <meshStandardMaterial ref={bulb} color="#fff7df" emissive="#ffd48a" emissiveIntensity={0.12} roughness={0.34} />
            </mesh>
            <sprite ref={halo} position={[0, -0.3, 0]} scale={[1.5, 1.5, 1]}>
              <spriteMaterial map={puff} color="#ffc977" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
            </sprite>
            <spotLight
              ref={spot}
              position={[0, -0.3, 0]}
              angle={0.9}
              penumbra={0.95}
              decay={2}
              distance={10}
              color="#ffd9a0"
              intensity={0}
              castShadow={!MOBILE}
              shadow-mapSize={[1024, 1024]}
              shadow-bias={-0.0006}
              shadow-normalBias={0.02}
              shadow-camera-near={0.15}
              shadow-camera-far={9}
            />
            <object3D ref={target} position={[0, -3, 0]} />
            <pointLight ref={wash} position={[0, -0.45, 0.2]} color="#ffd9a0" intensity={0} distance={8} decay={2} />
          </group>
        </group>
      </group>
    </group>
  );
}
