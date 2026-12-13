/**
 * Shrinks a glTF/GLB for the web: removes unwanted nodes and lights, welds and simplifies
 * meshes, resizes textures to WebP, quantizes and meshopt-compresses geometry.
 *
 * One-off tool, not part of the site build. Install the helpers somewhere outside the project:
 *   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
 * Then:
 *   node optimize-model.mjs in.glb out.glb --tex 1024 --error 0.001 --drop "firefly|pointlight" --recenter 0.12 --cut "dirt=0.1"
 *   (--cut name=ratio reduces every mesh whose name matches to roughly that share of its triangles)
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsDiffuseTransmission } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, textureCompress, quantize, meshopt, flatten, join } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';

const [inp, out, ...rest] = process.argv.slice(2);
const opt = { tex: 1024, error: 0.001, drop: '', keep: '', recenter: 0, cut: '' };
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
const root = doc.getRoot();

// drop nodes (and their children) whose name matches --drop
if (opt.drop) {
  const re = new RegExp(opt.drop, 'i');
  for (const n of root.listNodes()) if (re.test(n.getName())) n.dispose();
}
// drop punctual lights (the scene supplies its own lighting)
for (const l of root.listExtensionsUsed()) if (l.extensionName === 'KHR_lights_punctual') l.dispose();
// recentre the top-level nodes on x by --recenter metres (used to isolate one object of a pair)
if (+opt.recenter) for (const n of root.listScenes()[0].listChildren()) {
  const t = n.getTranslation(); n.setTranslation([t[0] - +opt.recenter, t[1], t[2]]);
}
// keep only listed top-level nodes when --keep is set
if (opt.keep) {
  const re = new RegExp(opt.keep, 'i');
  for (const n of root.listScenes()[0].listChildren()) if (!re.test(n.getName())) n.dispose();
}

await doc.transform(prune(), dedup(), weld());

// heavy meshes that are barely visible (soil, rocks) can be cut down harder than the rest
for (const spec of opt.cut ? opt.cut.split(',') : []) {
  const [name, ratio] = spec.split('=');
  const re = new RegExp(name, 'i');
  for (const m of root.listMeshes().filter((x) => re.test(x.getName()))) {
    for (const prim of m.listPrimitives()) {
      const idxAcc = prim.getIndices();
      const pos = prim.getAttribute('POSITION').getArray();
      const idx = new Uint32Array(idxAcc.getArray());
      const target = Math.max(12, Math.floor((idx.length * +ratio) / 3) * 3);
      const [res] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.08, []);
      idxAcc.setArray(new (idxAcc.getArray().constructor)(res));
    }
  }
}

await doc.transform(
  simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: +opt.error, lockBorder: false }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+opt.tex, +opt.tex], quality: 82 }),
  prune(),
  quantize(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);

await io.write(out, doc);
const tris = root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
console.log(out.split('/').pop(), (fs.statSync(out).size / 1024).toFixed(0) + ' kB', Math.round(tris) + ' tris');
