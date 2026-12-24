import { Vector3, Quaternion, MathUtils } from 'three';
const { smoothstep, lerp } = MathUtils;
const x = new Vector3(1, 0, 0),
  z = new Vector3(0, 0, 1);

// Express the cockpit pose in the spinning globe's local coordinate system.
// Interpolating on a sphere keeps even a far-side approach above the terrain.
// A separate rotation lets the pilot look up from the star to the horizon.
export function descent(position, rotation, fov) {
  const radius = position.length();
  const start = new Quaternion()
    .setFromUnitVectors(z.clone().applyQuaternion(rotation), position.clone().normalize())
    .multiply(rotation);
  const tilt = start.clone().invert().multiply(rotation);
  const path = new Quaternion(),
    pitch = new Quaternion(),
    upright = new Quaternion();
  return (camera, focus, progress, pad, port) => {
    const turn = 1 - smoothstep(progress, 0.31, 1);
    const radiusAt = lerp(pad + port, radius, progress ** 1.68);
    const arc = 0.27 * Math.sin(Math.PI * progress);
    path.copy(start).slerp(upright.setFromAxisAngle(x, arc), turn);
    camera.position.copy(z).applyQuaternion(path).multiplyScalar(radiusAt);
    const lookUp = (1 - smoothstep(progress, 0.015, 0.48)) * 1.36;
    camera.quaternion.copy(path).multiply(pitch.copy(tilt).slerp(upright.setFromAxisAngle(x, lookUp), turn));
    camera.fov = lerp(fov, camera.fov, turn);
    focus.copy(z).applyQuaternion(camera.quaternion).multiplyScalar(-radiusAt).add(camera.position);
  };
}
