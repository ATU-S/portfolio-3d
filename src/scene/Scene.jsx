import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STOPS } from './stops';
import { bootSet, store } from '../store';
import { Board, Books, Frame, Lamp, Laptop, Pico, Plant, Room, Vase } from './objects';
import { parseAssets } from './loadAssets';
import { Dust } from './Atmosphere';
import { windowTex } from './parts';
import { clamp, damp, easeOutQuart, lerp, smoothDamp, smoother, smoothstep, sway } from './motion';

const Effects = lazy(() => import('./Effects'));

// Decode the models as soon as this code arrives, not after the site data has loaded and the scene has mounted.
parseAssets();

store.focusPoint = new THREE.Vector3(0, 1, 0);

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    document.documentElement.classList.add('no-webgl');
    bootSet('scene');
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const ENV_DAY = 0.85;
const ENV_NIGHT = 0.1;

/* Reflections and soft fill from a real interior with big windows, so wood, glaze, metal and glass
   have something true to mirror. Falls back to a plain studio room if the map did not load. */
function Env({ tex }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    let room = null;
    let rt;
    if (tex) {
      rt = pm.fromEquirectangular(tex);
    } else {
      room = new RoomEnvironment();
      rt = pm.fromScene(room, 0.04);
    }
    scene.environment = rt.texture;
    scene.environmentRotation.set(0, 2.2, 0);
    scene.environmentIntensity = ENV_DAY;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
      room?.dispose?.();
    };
  }, [gl, scene, tex]);
  return null;
}

/* Picks the tone curve: effects do it themselves on desktop, the renderer does it otherwise. */
function Tone({ fx }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = fx ? THREE.NoToneMapping : THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1;
  }, [gl, fx]);
  return null;
}

/* Sunlight through a window, from the front right. It breathes slowly as clouds pass and is gone by lamp light. */
function WindowLight() {
  const light = useRef();
  const target = useRef();
  const map = useMemo(() => windowTex(), []);
  useEffect(() => {
    light.current.target = target.current;
  }, []);
  useFrame(({ clock }) => {
    const t = store.reduce ? 0 : clock.elapsedTime;
    light.current.intensity = 1.5 * (1 - store.night) * (0.92 + 0.08 * sway(t * 0.06, 4));
  });
  return (
    <>
      <spotLight
        ref={light}
        position={[6.5, 5.6, 7]}
        angle={0.5}
        penumbra={0.4}
        decay={0}
        distance={0}
        color="#fff0dc"
        map={map}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-near={5}
        shadow-camera-far={24}
        shadow-radius={4}
      />
      <object3D ref={target} position={[0, 1.1, -0.6]} />
    </>
  );
}

const KEY_DAY = new THREE.Color('#fff5e8');
const KEY_NIGHT = new THREE.Color('#9fb4ff');

function Lights({ mobile }) {
  const { scene } = useThree();
  const hemi = useRef();
  const key = useRef();
  const fill = useRef();
  useFrame(() => {
    const n = store.night;
    hemi.current.intensity = lerp(0.5, 0.16, n);
    key.current.intensity = lerp(mobile ? 2.7 : 2.2, 0.7, n);
    key.current.color.lerpColors(KEY_DAY, KEY_NIGHT, n);
    fill.current.intensity = lerp(0.5, 0.18, n);
    scene.environmentIntensity = lerp(ENV_DAY, ENV_NIGHT, n);
  });
  const size = mobile ? 1024 : 2048;
  return (
    <>
      <hemisphereLight ref={hemi} args={['#ffffff', '#d8d2c8', 0.5]} />
      <directionalLight
        ref={key}
        castShadow
        position={[5, 7, 6]}
        color="#fff5e8"
        intensity={2.7}
        shadow-mapSize={[size, size]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      <directionalLight ref={fill} position={[-6, 3, 5]} intensity={0.5} color="#dfe8ff" />
      {!mobile && <WindowLight />}
    </>
  );
}

const INTRO = new THREE.Vector3(-1.5, -1.0, -3.6);

function Rig({ order }) {
  const { camera, size, pointer } = useThree();
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      v: new THREE.Vector3(),
      fv: { v: 0 },
      px: { v: 0 },
      py: { v: 0 },
      nv: { v: 0 },
      x: 0,
      y: 0,
      roll: 0,
      enter: null,
      settled: -1,
      hold: -1,
      moving: '',
    }),
    []
  );

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const time = state.clock.elapsedTime;
    const calm = store.reduce ? 0 : 1;
    const n = order.length;
    store.n = n;

    // scroll position follows with a little inertia, so wheel steps blend into one glide
    const target = store.p * (n - 1);
    store.f = store.reduce ? target : smoothDamp(store.f, target, tmp.fv, 0.42, dt);
    store.vel = store.reduce ? 0 : tmp.fv.v;

    const i = clamp(Math.floor(store.f), 0, n - 2);
    const t = store.f - i;
    const s = smoother(clamp((t - 0.12) / 0.76));
    const A = STOPS[order[i]];
    const B = STOPS[order[i + 1]];

    tmp.pos.set(...A.pos).lerp(tmp.v.set(...B.pos), s);
    tmp.look.set(...A.look).lerp(tmp.v.set(...B.look), s);
    tmp.pos.y += Math.sin(s * Math.PI) * 0.3;

    const aspect = size.width / size.height;
    const near = Math.max(1, 1.6 / aspect) ** 0.6;
    const wide = Math.max(1, 1.78 / aspect) ** 0.85;
    const k = lerp(A.wide ? wide : near, B.wide ? wide : near, s);
    tmp.pos.sub(tmp.look).multiplyScalar(k).add(tmp.look);

    // opening move: the camera starts low and close, then eases back to the hero view
    if (store.entered && tmp.enter === null) {
      tmp.enter = store.introDone ? time - 10 : time; // the opening move plays once per visit
      store.introDone = true;
    }
    const it = tmp.enter === null ? 0 : store.reduce ? 1 : clamp((time - tmp.enter) / 3.4);
    const out = 1 - easeOutQuart(it);
    const reveal = smoothstep(0.08, 0.45, it);
    tmp.pos.addScaledVector(INTRO, out);
    tmp.look.y -= 0.4 * out;

    // a living camera: slow breathing and a small response to the pointer
    tmp.pos.x += sway(time * 0.5) * 0.014 * calm;
    tmp.pos.y += sway(time * 0.43, 3) * 0.01 * calm;
    tmp.look.x += sway(time * 0.37, 8) * 0.008 * calm;
    tmp.x = smoothDamp(tmp.x, pointer.x * calm, tmp.px, 0.42, dt);
    tmp.y = smoothDamp(tmp.y, pointer.y * calm, tmp.py, 0.42, dt);
    tmp.pos.x += tmp.x * 0.18;
    tmp.pos.y += tmp.y * 0.1;
    tmp.look.x += tmp.x * 0.06;
    tmp.look.y += tmp.y * 0.03;

    // keep the focused object clear of the text panel
    const shift = lerp(A.shift ?? 1, B.shift ?? 1, s);
    const desk = size.width > 760;
    const sx = desk ? 0.14 * shift : 0;
    const my = lerp(A.my ?? 0.16 * (A.shift ?? 1), B.my ?? 0.16 * (B.shift ?? 1), s);
    const sy = desk ? 0 : my;

    // while travelling the lens widens a touch and the horizon banks a little
    camera.fov = damp(camera.fov, 35 + clamp(Math.abs(store.vel) * 0.7, 0, 2.2) * calm, 4, dt);
    camera.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);

    camera.position.copy(tmp.pos);
    camera.lookAt(tmp.look);
    tmp.roll = damp(tmp.roll, clamp(-store.vel * 0.0045, -0.02, 0.02) * calm, 3, dt);
    camera.rotateZ(tmp.roll);
    camera.updateMatrixWorld();
    store.focusPoint.copy(tmp.look);

    const idx = Math.round(store.f);
    const d = Math.abs(store.f - idx);
    const hold = 1 - smoothstep(0.15, 0.3, d);
    if (idx !== store.active) {
      store.active = idx;
      store.stop = order[idx];
      store.onActive?.(idx);
    }
    // the moment the camera has come to rest, objects get to react
    if (d < 0.06 && Math.abs(store.vel) < 0.35 && tmp.settled !== idx) {
      tmp.settled = idx;
      store.arrivedStop = order[idx];
      store.arrivedAt = time;
    }

    const stop = STOPS[order[idx]];
    // the first visit opens in the dark with the lamp on; as the curtain finishes lifting the day comes up
    const dawn = store.skipIntro || store.reduce || (tmp.enter !== null && time - tmp.enter > 0.6);
    const wantNight = order[idx] === 'contact' ? 1 : dawn ? 0 : 1;
    store.night = store.reduce ? wantNight : smoothDamp(store.night, wantNight, tmp.nv, dawn ? 0.9 : 0.4, dt);

    // text panels fade out while the camera travels and back in as it arrives
    const root = store.rootEl;
    if (root) {
      const h = (hold * reveal).toFixed(3);
      if (h !== tmp.hold) {
        tmp.hold = h;
        root.style.setProperty('--hold', h);
      }
      const m = hold < 0.5 ? '1' : '0';
      if (m !== tmp.moving) {
        tmp.moving = m;
        root.dataset.moving = m;
      }
    }

    const el = store.tipEl;
    if (el) {
      if (stop?.tip) {
        tmp.v.set(...stop.tip).project(camera);
        const x = (tmp.v.x * 0.5 + 0.5) * size.width;
        const y = (-tmp.v.y * 0.5 + 0.5) * size.height + Math.sin(time * 1.8) * 2.5 * calm;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = (hold * reveal).toFixed(3);
      } else {
        el.style.opacity = '0';
      }
    }
  });

  return null;
}

/* Tells the loading screen when shaders are compiled and the first frames are on screen. */
function Ready() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        // a driver that never reports back must not keep the loading screen up
        await Promise.race([gl.compileAsync(scene, camera), new Promise((resolve) => setTimeout(resolve, 4000))]);
      } catch {
        /* the first real frame compiles whatever is left */
      }
      await new Promise((resolve) => {
        let n = 0;
        const step = () => (n++ >= 3 ? resolve() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      });
      if (live) bootSet('scene');
    })();
    return () => {
      live = false;
    };
  }, [gl, scene, camera]);
  return null;
}

/* If the first seconds run slowly, drop the heavy effects instead of stuttering. */
function Watch({ on, onSlow }) {
  const m = useRef({ n: 0, sum: 0, since: 0 });
  useFrame(({ clock }, dt) => {
    if (!on || !store.entered) return;
    const s = m.current;
    if (!s.since) s.since = clock.elapsedTime;
    if (clock.elapsedTime - s.since < 1.2 || dt > 0.25 || s.n >= 100) return;
    s.n += 1;
    s.sum += dt;
    if (s.n === 100 && s.sum / s.n > 0.034) onSlow();
  });
  return null;
}

export default function Scene({ data }) {
  const mobile = useMemo(
    () => window.matchMedia('(max-width: 760px)').matches || window.matchMedia('(pointer: coarse)').matches,
    []
  );
  // ?fx=1 forces the effects on, ?fx=0 forces them off
  const force = useMemo(() => new URLSearchParams(window.location.search).get('fx'), []);
  const [fx, setFx] = useState(force === '1' ? true : force === '0' ? false : !mobile);
  const [assets, setAssets] = useState(null);
  useEffect(() => {
    let live = true;
    parseAssets().then((a) => live && setAssets(a));
    return () => {
      live = false;
    };
  }, []);
  const order = useMemo(() => data.sections.map((s) => s.stop), [data]);
  store.order = order; // so a prop can tell how far store.f is from its own stop, with no prop drilling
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
          dpr={[1, mobile ? 1.5 : 1.75]}
          camera={{ fov: 35, near: 0.1, far: 90, position: [0.2, 2.9, 8.2] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#ECE9E3']} />
          <Tone fx={fx} />
          <Lights mobile={mobile} />
          <Rig order={order} />
          {assets && (
            <>
              <Env tex={assets.env} />
              <Room />
              <Frame profile={data.profile} />
              <Vase model={assets.vase} />
              <Pico />
              <Plant model={assets.plant} />
              <Laptop projects={earlier} cup={assets.teacup} />
              <Board timeline={data.timeline} />
              <Books />
              <Lamp />
              <Dust count={mobile ? 28 : 64} />
              {fx && (
                <Suspense fallback={null}>
                  <Effects />
                </Suspense>
              )}
              <Watch on={fx && force === null} onSlow={() => setFx(false)} />
              <Ready />
            </>
          )}
        </Canvas>
      </Boundary>
    </div>
  );
}
