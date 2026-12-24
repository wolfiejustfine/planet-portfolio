import * as T from 'three';

// Static, planet-local meshes only. Keep the original buffers for picking and
// the full shadow pass. Spatial bins only change the colour pass index range.
const gridWidth = 2.6;
const margin = 0.12; // includes wind and water displacement
const spare = 1.1; // keep nearby cells ready for the next turn of the camera
function cellsFor(geometry) {
  const ids = geometry.index.array,
    xyz = geometry.attributes.position.array;
  const cells = new Map(),
    buckets = [],
    owners = new Uint16Array(ids.length / 3);
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i] * 3,
      b = ids[i + 1] * 3,
      c = ids[i + 2] * 3;
    const x = Math.floor(xyz[a] / gridWidth),
      y = Math.floor(xyz[a + 1] / gridWidth),
      z = Math.floor(xyz[a + 2] / gridWidth);
    const code = x * 4096 + y * 64 + z;
    let cell = cells.get(code);
    if (!cell) {
      cell = { box: new T.Box3(), offset: 0, size: 0, id: buckets.length, visible: true };
      cells.set(code, cell);
      buckets.push(cell);
    }
    owners[i / 3] = cell.id;
    cell.size += 3;
    // Include all three vertices even when an edge crosses a cell boundary.
    const lo = cell.box.min,
      hi = cell.box.max;
    lo.x = Math.min(lo.x, xyz[a], xyz[b], xyz[c]);
    lo.y = Math.min(lo.y, xyz[a + 1], xyz[b + 1], xyz[c + 1]);
    lo.z = Math.min(lo.z, xyz[a + 2], xyz[b + 2], xyz[c + 2]);
    hi.x = Math.max(hi.x, xyz[a], xyz[b], xyz[c]);
    hi.y = Math.max(hi.y, xyz[a + 1], xyz[b + 1], xyz[c + 1]);
    hi.z = Math.max(hi.z, xyz[a + 2], xyz[b + 2], xyz[c + 2]);
  }
  const all = new ids.constructor(ids.length);
  let base = 0;
  for (const cell of buckets) {
    cell.offset = base;
    base += cell.size;
    cell.box.expandByScalar(margin);
    cell.padded = cell.box.clone().expandByScalar(spare);
    cell.size = 0;
  }
  for (let i = 0; i < ids.length; i += 3) {
    const cell = buckets[owners[i / 3]],
      k = cell.offset + cell.size;
    all[k] = ids[i];
    all[k + 1] = ids[i + 1];
    all[k + 2] = ids[i + 2];
    cell.size += 3;
  }
  for (const cell of buckets) cell.indices = all.subarray(cell.offset, cell.offset + cell.size);
  return { buckets, all };
}

// A hit on an edge, bridge, distant slope or building must match the full mesh.
function acceleratePick(mesh, buckets, source) {
  const g = mesh.geometry,
    local = new T.Ray(),
    inverse = new T.Matrix4(),
    original = mesh.raycast;
  mesh.raycast = function (raycaster, hits) {
    local.copy(raycaster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
    const previous = g.index,
      start = g.drawRange.start,
      count = g.drawRange.count;
    try {
      g.index = source;
      for (const cell of buckets) {
        if (!local.intersectsBox(cell.box)) continue;
        g.setDrawRange(cell.offset, cell.size);
        original.call(this, raycaster, hits);
      }
    } finally {
      g.index = previous;
      g.setDrawRange(start, count);
    }
  };
}

function batch(mesh, pick) {
  const g = mesh.geometry,
    index = g.index;
  const { buckets, all } = cellsFor(g);
  if (pick) acceleratePick(mesh, buckets, new T.BufferAttribute(all, 1));
  index.setUsage(T.DynamicDrawUsage);
  let end = all.length;
  mesh.onBeforeRender = () => g.setDrawRange(0, end);
  mesh.onAfterRender = () => g.setDrawRange(0, Infinity);
  return (inView) => {
    // Retain a padded selection until a previously hidden cell is about
    // to enter the frustum, or many selected cells have left it.
    let missed = 0;
    for (const cell of buckets) {
      if (!cell.visible) {
        if (inView(cell.box)) {
          missed = Infinity;
          break;
        }
      } else if (!inView(cell.padded)) missed += cell.size;
    }
    if (missed < end * 0.22 && end > 0) return;
    let count = 0,
      changed = false;
    for (const cell of buckets) {
      const show = inView(cell.padded);
      changed ||= cell.visible !== show;
      cell.visible = show;
      if (show) count += cell.size;
    }
    if (!changed) return;
    let front = 0,
      back = count;
    for (const cell of buckets) {
      if (cell.visible) {
        index.array.set(cell.indices, front);
        front += cell.size;
      } else if (mesh.castShadow) {
        index.array.set(cell.indices, back);
        back += cell.size;
      }
    }
    end = count;
    index.clearUpdateRanges();
    if (back > 0) {
      index.addUpdateRange(0, back);
      index.needsUpdate = true;
    }
  };
}

export function spatialView(world, meshes, terrain, water) {
  const projection = new T.Matrix4(),
    model = new T.Matrix4(),
    last = new T.Matrix4();
  const frustum = new T.Frustum();
  // A conservative sphere under the terrain hides the far side. Reject a box
  // only when all eight corners lie in its umbra beyond the tangent plane.
  const axis = new T.Vector3();
  const core = 9;
  let tangent, cone, distance;
  function inView(box) {
    if (!frustum.intersectsBox(box)) return false;
    const a = box.min,
      b = box.max;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? a.x : b.x,
        y = i & 2 ? a.y : b.y,
        z = i & 4 ? a.z : b.z;
      const along = axis.x * x + axis.y * y + axis.z * z;
      const depth = distance - along;
      if (along >= tangent || x * x + y * y + z * z - along * along >= depth * depth * cone) return true;
    }
    return false;
  }
  const update = [];
  for (const mesh of meshes) {
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.geometry.index) continue;
    if (mesh.geometry.index.count < 36000) continue;
    update.push(batch(mesh, mesh === terrain || mesh === water));
  }
  return (camera) => {
    model.makeRotationFromQuaternion(world.quaternion);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(model);
    if (last.equals(projection)) return;
    last.copy(projection);
    frustum.setFromProjectionMatrix(projection);
    axis.copy(camera.position).applyMatrix4(model.transpose());
    distance = axis.length();
    axis.normalize();
    tangent = (core * core) / distance;
    cone = (core * core) / (distance * distance - core * core);
    for (const select of update) select(inView);
  };
}
