import { Component, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STOPS } from './stops';
import { store } from '../store';
import { Board, Books, Frame, Lamp, Laptop, Pico, Plant, Room } from './objects';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);
const smoothstep = (a, b, x) => smooth(clamp((x - a) / (b - a)));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const lerp = (a, b, t) => a + (b - a) * t;

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    document.documentElement.classList.add('no-webgl');
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Lights({ mobile }) {
  const hemi = useRef();
  const dir = useRef();
  useFrame(() => {
    hemi.current.intensity = 2.1 - 0.85 * store.night;
    dir.current.intensity = 1.6 - 0.8 * store.night;
  });
  const size = mobile ? 1024 : 2048;
  return (
    <>
      <hemisphereLight ref={hemi} args={['#ffffff', '#c7d2e6', 2.1]} />
      <directionalLight
        ref={dir}
        castShadow
        position={[5, 7, 6]}
        color="#fff4e6"
        intensity={1.6}
        shadow-mapSize={[size, size]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-6, 3, 5]} intensity={0.5} color="#dfe8ff" />
    </>
  );
}

function Rig({ order }) {
  const { camera, size, pointer } = useThree();
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      smoothLook: new THREE.Vector3(),
      v: new THREE.Vector3(),
      px: 0,
      py: 0,
    }),
    []
  );

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const n = order.length;
    store.n = n;

    const target = store.p * (n - 1);
    store.f = store.reduce ? target : damp(store.f, target, 6, dt);

    const i = Math.min(n - 2, Math.max(0, Math.floor(store.f)));
    const t = store.f - i;
    const s = smooth(clamp((t - 0.2) / 0.6));
    const A = STOPS[order[i]];
    const B = STOPS[order[i + 1]];

    tmp.pos.set(...A.pos).lerp(tmp.v.set(...B.pos), s);
    tmp.look.set(...A.look).lerp(tmp.v.set(...B.look), s);
    if (store.reduce || tmp.smoothLook.lengthSq() === 0) tmp.smoothLook.copy(tmp.look);
    else tmp.smoothLook.lerp(tmp.look, 1 - Math.exp(-8 * dt));
    tmp.pos.y += Math.sin(s * Math.PI) * 0.3;

    const aspect = size.width / size.height;
    const near = Math.max(1, 1.6 / aspect) ** 0.6;
    const wide = Math.max(1, 1.78 / aspect) ** 0.85;
    const k = lerp(A.wide ? wide : near, B.wide ? wide : near, s);
    tmp.pos.sub(tmp.smoothLook).multiplyScalar(k).add(tmp.smoothLook);

    tmp.px = damp(tmp.px, store.reduce ? 0 : pointer.x, 3, dt);
    tmp.py = damp(tmp.py, store.reduce ? 0 : pointer.y, 3, dt);
    tmp.pos.x += tmp.px * 0.18;
    tmp.pos.y += tmp.py * 0.1;

    // keep the focused object clear of the text panel
    const shift = lerp(A.shift ?? 1, B.shift ?? 1, s);
    const desk = size.width > 760;
    const sx = desk ? 0.14 * shift : 0;
    const my = lerp(A.my ?? 0.16 * (A.shift ?? 1), B.my ?? 0.16 * (B.shift ?? 1), s);
    const sy = desk ? 0 : my;
    camera.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);

    camera.position.copy(tmp.pos);
    camera.lookAt(tmp.smoothLook);
    camera.updateMatrixWorld();

    const idx = Math.round(store.f);
    const d = Math.abs(store.f - idx);
    const hold = 1 - smoothstep(0.15, 0.3, d);
    if (idx !== store.active) {
      store.active = idx;
      store.onActive?.(idx);
    }

    const stop = STOPS[order[idx]];
    store.night = damp(store.night, order[idx] === 'contact' ? 1 : 0, 2.5, dt);

    const el = store.tipEl;
    if (el) {
      if (stop?.tip) {
        tmp.v.set(...stop.tip).project(camera);
        const x = (tmp.v.x * 0.5 + 0.5) * size.width;
        const y = (-tmp.v.y * 0.5 + 0.5) * size.height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = hold.toFixed(3);
      } else {
        el.style.opacity = '0';
      }
    }
  });

  return null;
}

export default function Scene({ data }) {
  const mobile = useMemo(
    () => window.matchMedia('(max-width: 760px)').matches || window.matchMedia('(pointer: coarse)').matches,
    []
  );
  const order = useMemo(() => data.sections.map((s) => s.stop), [data]);
  const earlier = useMemo(
    () => data.projects.filter((p) => p.slug !== 'pico' && p.slug !== 'plantit'),
    [data]
  );

  return (
    <div className="scene" aria-hidden="true">
      <Boundary>
        <Canvas
          flat
          shadows="soft"
          dpr={[1, mobile ? 1.5 : 2]}
          camera={{ fov: 35, near: 0.1, far: 90, position: [0.2, 2.9, 8.2] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.08;
          }}
        >
          <color attach="background" args={['#E9EEF5']} />
          <Lights mobile={mobile} />
          <Rig order={order} />
          <Room />
          <Frame profile={data.profile} />
          <Pico />
          <Plant />
          <Laptop projects={earlier} />
          <Board timeline={data.timeline} />
          <Books />
          <Lamp />
        </Canvas>
      </Boundary>
    </div>
  );
}
