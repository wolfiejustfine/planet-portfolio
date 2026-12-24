// Heights are in metres above the same deck or terrain used for navigation.
// The launch altitude stays fixed in flight, so a downhill landing takes longer.
export function jumpMotion() {
  let queued = false, altitude = 0, velocity = 0, landing = 0;
  const launch = 5.55, gravity = 17.5;
  return {
    height: 0,
    get active() { return queued || this.height > 0 || landing > 0; },
    get tuck() { return Math.min(1, this.height / 0.78); },
    get compression() { return Math.sin(Math.PI * landing / 0.145); },
    request() {
      if (!queued && this.height === 0) queued = true;
    },
    reset() {
      queued = false;
      velocity = landing = this.height = 0;
    },
    tick(dt, floor, audio) {
      landing = Math.max(0, landing - dt);
      if (queued) {
        queued = false;
        altitude = floor;
        velocity = launch;
        landing = 0;
        audio.jump();
      }
      if (!velocity && !this.height) return;
      altitude += velocity * dt - gravity * dt * dt * 0.5;
      velocity -= gravity * dt;
      this.height = Math.max(0, altitude - floor);
      if (!this.height) {
        velocity = 0;
        landing = 0.145;
        audio.land();
      }
    },
  };
}
