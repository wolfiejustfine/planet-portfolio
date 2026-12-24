import { group, bake } from './shapes.js';
import { lightFacade } from './signs.js';
import { residence } from './residence.js';
import { playPark, institute } from './campus.js';
import { festival } from './festival.js';
import { hall, academy } from './arts.js';

const models = [residence, playPark, institute, festival, hall, academy];

// Bake the static shell and each independently moving part exactly once.
// Only baked, privately owned geometry is disposed. Textures and materials
// belong to the shared palette and atlas for the lifetime of the renderer.
export function model(i, level) {
  const root = group(),
    motion = [];
  const move = (tick, x, y, z) => {
    const part = group(null, x, y, z);
    motion.push({ part, tick });
    return part;
  };
  models[i](root, level, move);
  bake(root);
  if (i) lightFacade(root);
  for (const { part } of motion) {
    bake(part);
    root.add(part);
    for (const mesh of part.children) {
      mesh.castShadow = false;
      if (mesh.material.transparent) mesh.raycast = () => {};
    }
  }
  return {
    root,
    animate(t, night) {
      for (const { part, tick } of motion) tick(part, t, night);
    },
    dispose() {
      root.traverse((o) => o.geometry?.dispose());
    },
  };
}
