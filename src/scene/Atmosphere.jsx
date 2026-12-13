import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { puffTex } from './parts';
import { lerp, sway } from './motion';
import { store } from '../store';

/* Dust drifting in the air. It is barely there by day and shows up in the lamp light at night. */
export function Dust({ count = 60 }) {
  const geo = useRef();
  const mat = useRef();
  const map = useMemo(() => puffTex(), []);
  const seeds = useMemo(() => {
    const a = [];
    for (let i = 0; i < count; i += 1) {
      a.push({
        x: -4.6 + Math.random() * 9.6,
        y: 0.15 + Math.random() * 3.7,
        z: -1.1 + Math.random() * 4.4,
        s: Math.random() * 20,
        v: 0.012 + Math.random() * 0.025,
      });
    }
    return a;
  }, [count]);
  const positions = useMemo(() => new Float32Array(count * 3), [count]);

  useFrame(({ clock }) => {
    const t = store.reduce ? 0 : clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const d = seeds[i];
      const rise = (d.y + t * d.v) % 3.85;
      positions[i * 3] = d.x + sway(t * 0.16 + d.s, d.s) * 0.55;
      positions[i * 3 + 1] = 0.15 + rise;
      positions[i * 3 + 2] = d.z + sway(t * 0.13 + d.s * 1.7, d.s + 3) * 0.45;
    }
    geo.current.attributes.position.needsUpdate = true;
    const n = store.night;
    mat.current.opacity = lerp(0.3, 0.75, n);
    mat.current.color.setRGB(lerp(0.74, 1, n), lerp(0.8, 0.86, n), lerp(0.9, 0.62, n));
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} usage={THREE.DynamicDrawUsage} />
      </bufferGeometry>
      <pointsMaterial ref={mat} map={map} size={0.032} sizeAttenuation transparent depthWrite={false} opacity={0.3} />
    </points>
  );
}
