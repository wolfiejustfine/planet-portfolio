// Time at full precipitation to cover the surface, then time to clear it.
// Kept inside a planet's forecast, alongside its local weather time.
const durations = {
  home: [10, 48],
  aurora: [14, 108],
  amber: [12, 57],
  ocean: [8, 32],
  neon: [10, 42],
  fantasy: [12, 52],
  magma: [15, 65],
};

export function deposits(id) {
  const [fill, dry] = durations[id];
  return {
    balance: fill / (fill + dry),
    depth: 0,
    fallen: 0,
    prints: [],
    ripples: [],
    collect(seconds, precipitation) {
      this.fallen += precipitation;
      const change = precipitation / fill - (seconds - precipitation) / dry;
      this.depth = Math.min(1, Math.max(0, this.depth + change));
    },
    preview() {
      this.collect(fill, fill);
    },
  };
}
