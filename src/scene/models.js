import * as THREE from 'three';

/* Scales a loaded glTF to a size in scene units and sits it on y = 0. The model keeps its own x and z
   origin (a pot, cup or vase has its axis there), unless `center` is set. Pass `height` or `width`
   (the larger of x and z). `userData.k` is the scale that was applied. */
export function prepare(gltf, { height, width, center = false } = {}) {
  const obj = gltf.scene.clone(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const k = height ? height / size.y : width / Math.max(size.x, size.z);
  obj.scale.multiplyScalar(k);
  obj.updateMatrixWorld(true);
  box.setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(center ? -c.x : 0, -box.min.y, center ? -c.z : 0);
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const group = new THREE.Group();
  group.add(obj);
  group.userData.k = k;
  group.userData.obj = obj;
  return group;
}

/* Lets a mesh bend in the wind. The sway grows with height above the mesh's own lowest point, and
   every part moves a little out of step with its neighbours. `u` holds shared uniforms:
   { uTime, uGust }, both { value }. */
export function addWind(mesh, u, amp = 0.03) {
  const mat = mesh.material;
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  const span = Math.max(1e-4, max.y - min.y);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uGust = u.uGust;
    shader.uniforms.uBase = { value: min.y };
    shader.uniforms.uSpan = { value: span };
    shader.uniforms.uAmp = { value: amp * span };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uGust;\nuniform float uBase;\nuniform float uSpan;\nuniform float uAmp;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float wh = clamp((position.y - uBase) / uSpan, 0.0, 1.0);
        float wa = wh * wh * uAmp * (1.0 + uGust * 4.0);
        float wp = position.x * 9.0 + position.z * 7.0;
        transformed.x += (sin(uTime * 1.3 + wp) + 0.6 * sin(uTime * 0.55 + position.z * 4.0)) * wa;
        transformed.z += (cos(uTime * 1.05 + wp * 0.8) + 0.4 * sin(uTime * 0.7 + position.x * 5.0)) * wa * 0.8;
        transformed.y -= abs(sin(uTime * 1.3 + wp)) * wa * 0.12;`
      );
  };
  mat.customProgramCacheKey = () => 'wind';
  mat.needsUpdate = true;
}

/* Makes leaves look lit from within, the way light shines through thin green tissue. The glTF
   asks for KHR_materials_diffuse_transmission, which three.js does not implement. */
export function glowThrough(mat, strength = 0.14) {
  if (!mat.map) return;
  mat.emissive = new THREE.Color('#ffffff');
  mat.emissiveMap = mat.map;
  mat.emissiveIntensity = strength;
  mat.needsUpdate = true;
}

/* Cheap glass: nearly black and added on top of what is behind it, so only the reflections show.
   No refraction, so no extra render pass of the whole scene. */
export function cheapGlass(mat) {
  mat.transmission = 0;
  mat.thickness = 0;
  mat.color.set('#0a1411');
  mat.transparent = true;
  mat.opacity = 1;
  mat.blending = THREE.AdditiveBlending;
  mat.depthWrite = false;
  mat.roughness = 0.02;
  mat.metalness = 0;
  mat.ior = 1.5;
  mat.side = THREE.DoubleSide;
  mat.needsUpdate = true;
}
