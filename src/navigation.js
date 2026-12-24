import { R, forbidden, floor } from './terrain.js';
import { dir, front, north } from './shapes.js';

export function navigation(obstacles, surface) {
  const blocked = surface?.blocked ?? forbidden;
  const groundHeight = surface?.sample ?? floor;
  const clearance = (o) => o.size + (o.tree ? 0.21 : o.rock ? 0.246 : 0.18);
  const solids = obstacles.map((o) => ({ n: o.n }));
  function refresh() {
    obstacles.forEach((o, i) => {
      if (solids[i].size === o.size) return;
      solids[i].size = o.size;
      solids[i].limit = (clearance(o) / R) ** 2;
    });
  }
  refresh();
  function free(n) {
    if (blocked(n)) return false;
    for (const o of solids) if (n.distanceToSquared(o.n) < o.limit) return false;
    return true;
  }
  function canStep(a, b) {
    if (!free(b)) return false;
    const run = a.distanceTo(b) * R;
    // The ground can descend sharply under a deck. Compare walkable heights.
    const rise = Math.abs(groundHeight(a) - groundHeight(b));
    return rise < 0.013 + run * 1.45;
  }
  function step(n, delta, meters) {
    const tryMove = (d, scale = 1) =>
      n
        .clone()
        .addScaledVector(d, (scale * meters) / (R + groundHeight(n)))
        .normalize();
    const next = tryMove(delta);
    if (canStep(n, next)) return next;
    // Slide tangentially until the direction points squarely into the obstacle.
    for (const o of solids)
      if (next.distanceToSquared(o.n) < o.limit) {
        const wall = dir(n, o.n);
        const slide = delta.clone().addScaledVector(wall, -delta.dot(wall));
        const q = tryMove(slide);
        if (canStep(n, q)) return q;
      }
    const tangent = n.clone().cross(delta);
    for (const turn of [0.6, 1.08])
      for (const side of [-1, 1]) {
        const q = tryMove(
          delta
            .clone()
            .multiplyScalar(Math.cos(turn))
            .addScaledVector(tangent, side * Math.sin(turn)),
          Math.cos(turn),
        );
        if (canStep(n, q)) return q;
      }
    return n;
  }
  function direct(a, b) {
    const count = Math.ceil((a.distanceTo(b) * R) / 0.097);
    let from = a;
    for (let i = 1; i <= count; i++) {
      const n = a
        .clone()
        .lerp(b, i / count)
        .normalize();
      if (!canStep(from, n)) return false;
      from = n;
    }
    return true;
  }
  // Local A* in a tangent chart, only on tap and only if a straight walk is blocked.
  function route(from, to) {
    if (direct(from, to)) return [to];
    const axis = dir(from, Math.abs(from.y) > 0.9 ? front : north),
      across = from.clone().cross(axis);
    const grid = new Map(),
      queue = [];
    function cell(x, y) {
      const id = x + y * 512;
      if (grid.has(id)) return grid.get(id);
      const u = (x * 0.215) / R,
        w = (y * 0.215) / R,
        s = Math.hypot(u, w);
      const m = Math.sin(s) / (s || 1);
      const n = from
        .clone()
        .multiplyScalar(Math.cos(s))
        .addScaledVector(across, u * m)
        .addScaledVector(axis, w * m);
      const item = { x, y, n, open: free(n), cost: Infinity, dist: n.distanceTo(to) * R };
      grid.set(id, item);
      return item;
    }
    let best = cell(0, 0);
    best.cost = 0;
    best.score = 0;
    queue.push(best);
    for (let i = 0; i < 1450 && queue.length; i++) {
      let k = 0;
      for (let j = 1; j < queue.length; j++) if (queue[j].score < queue[k].score) k = j;
      const a = queue[k];
      queue[k] = queue[queue.length - 1];
      queue.pop();
      a.done = true;
      if (a.dist < best.dist) best = a;
      if (a.dist < 0.197) break;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          const b = cell(a.x + dx, a.y + dy),
            g = a.cost + (dx * dy ? 0.304 : 0.215);
          if (b.done || !b.open || g >= b.cost || !canStep(a.n, b.n)) continue;
          if (!isFinite(b.cost)) queue.push(b);
          b.cost = g;
          b.prev = a;
          b.score = g + 1.18 * b.dist;
        }
    }
    const result = [];
    if (best.dist < 0.29 && direct(best.n, to)) result.push(to);
    for (let a = best; a.prev;) {
      result.push(a.n);
      let prev = a.prev;
      while (prev.prev && direct(a.n, prev.prev.n)) prev = prev.prev;
      a = prev;
    }
    return result.reverse();
  }
  return { step, route, free, refresh };
}
