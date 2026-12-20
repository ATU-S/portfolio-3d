import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { fetchAssets } from '../assets';

let parsed = null;
const NONE = { plant: null, teacup: null, vase: null, env: null };

/* Turns the downloaded bytes into three.js objects once. Anything that fails comes back as null,
   and the scene then uses its built-in version of that object instead. */
export function parseAssets() {
  if (!parsed) {
    parsed = fetchAssets().then(async (raw) => {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const out = { ...NONE };
      await Promise.all(
        ['plant', 'teacup', 'vase'].map(async (key) => {
          if (!raw[key]) return;
          try {
            out[key] = await loader.parseAsync(raw[key], '');
          } catch (err) {
            console.warn(`Model "${key}" could not be read`, err);
          }
        })
      );
      if (raw.env) {
        const url = URL.createObjectURL(new Blob([raw.env]));
        try {
          const tex = await new EXRLoader().loadAsync(url);
          tex.mapping = THREE.EquirectangularReflectionMapping;
          out.env = tex;
        } catch (err) {
          console.warn('Environment map could not be read', err);
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      return out;
    }).catch((err) => {
      // never leave the scene waiting for models that will not come: it draws its built-in shapes instead
      console.warn('Models could not be prepared', err);
      return { ...NONE };
    });
  }
  return parsed;
}
