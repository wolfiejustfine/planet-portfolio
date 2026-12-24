import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { group } from '../src/shapes.js';
import { traveller } from '../src/traveller.js';
import { WALK, RUN, WALK_SCALE, gait, stanceDuration, stepLength } from '../src/gait.js';

const root = group(), rig = traveller(root);
root.scale.setScalar(WALK_SCALE);
const dt = 1 / 120;
for (const speed of [WALK, RUN]) {
  const stride = gait();
  const run = speed === RUN ? 1 : 0;
  const stance = stanceDuration(run);
  let phase = 0, seconds = 0;
  while (phase < Math.PI * 10 && seconds < 5) {
    const prev = stride.phase;
    stride.advance(stride.pace(speed, dt), dt);
    phase += (stride.phase - prev + 2 * Math.PI) % (2 * Math.PI);
    seconds += dt;
  }
  assert.ok(run ? seconds < 3.5 : seconds >= 3.5 && seconds <= 4);
  const stopped = stride.phase;
  let coast = 0;
  for (let i = 0; i < 36; i++) {
    coast += stride.pace(0, dt);
    stride.advance(0, dt); // Navigation rejected the step.
    if (i === 11) assert.ok(stride.speed < speed * 0.05);
  }
  assert.equal(stride.phase, stopped);
  assert.ok(stride.weight < 0.002 && coast < speed * 0.03);
  let worst = 0;
  for (const [leg, name] of ['rightShin', 'leftShin'].entries()) {
    const shin = root.getObjectByName(name);
    const marks = [];
    for (let i = 0; i <= 120; i++) {
      const step = leg + (1 - stance) / 2 + i * stance / 120;
      rig.pose(0, step * Math.PI, 1, 0, run);
      root.updateMatrixWorld(true);
      const ground = new Box3().setFromObject(shin, true).min.y;
      assert.ok(ground > -0.01 && ground < 0.015, `sole at ${ground} during step ${step}`);
      // Track the planted end of the rolling shoe relative to the ground,
      // subtracting its offset from the same point on the flat sole.
      const heel = shin.localToWorld(new Vector3(0, -0.345, -0.086));
      const toe = shin.localToWorld(new Vector3(0, -0.345, 0.178));
      const foot = heel.y < toe.y ? heel.z + 0.086 * WALK_SCALE : toe.z - 0.178 * WALK_SCALE;
      marks.push(step * stepLength(speed) + foot);
    }
    worst = Math.max(worst, Math.max(...marks) - Math.min(...marks));
  }
  assert.ok(worst < 0.132 * WALK_SCALE, `slip ${worst} exceeds half the sole`);
  console.log(`OK · ${run ? 'run' : 'walk'} · 10 steps in ${seconds.toFixed(3)} s, slip ${worst.toFixed(4)}, braking ${coast.toFixed(4)}`);
}
