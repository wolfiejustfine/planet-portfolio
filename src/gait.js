// World units along the ground. A step is one change of support, not a
// full cycle. Walk and run both advance only by accepted navigation steps.
export const WALK = 1.94, RUN = 4.65;
export const WALK_SCALE = 0.76;
const PLANTED = 0.71, EXTRA = 0.35;

export function stanceDuration(run) {
  return PLANTED / (PLANTED + EXTRA * run);
}

export function stepLength(speed) {
  const walk = Math.min(1, speed / WALK);
  const run = Math.min(1, Math.max(0, (speed - WALK) / (RUN - WALK)));
  return 0.26 + (PLANTED - 0.26) * Math.sqrt(walk) + EXTRA * run;
}

export function gait() {
  return {
    phase: Math.PI / 2,
    speed: 0,
    weight: 0,
    run: 0,
    reset() {
      this.speed = this.weight = this.run = 0;
    },
    pace(target, dt) {
      this.speed += (target - this.speed) * (1 - Math.exp(-34 * dt));
      if (this.speed < 0.01) this.speed = 0;
      return this.speed * dt;
    },
    advance(distance, dt) {
      const actual = distance / dt;
      if (distance > 0) this.phase = (this.phase + Math.PI * distance / stepLength(actual)) % (2 * Math.PI);
      const blend = 1 - Math.exp(-22 * dt);
      const weight = Math.min(1, Math.sqrt(actual / WALK));
      const run = Math.min(1, Math.max(0, (actual - WALK) / (RUN - WALK)));
      this.weight += (weight - this.weight) * blend;
      this.run += (run - this.run) * blend;
    },
  };
}
