import * as T from 'three';

// Draw between the opaque landscape and the actual traveller. A closer
// obstacle passes GreaterDepth. Visible body parts paint over any hidden
// limbs, so the character never silhouettes itself. Stencil limits the
// translucent wash to one blend even where several joints overlap.
export function silhouette(player) {
  const parts = [];
  player.traverse((part) => {
    if (!part.isMesh) return;
    part.renderOrder = 2;
    parts.push(part);
  });
  // The rig is rigid. Pack it once and reuse the live world matrices for
  // one additional draw, including the lantern, without touching shadows.
  const count = parts.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
  const positions = new Float32Array(count * 3);
  const normals = new Int8Array(count * 3);
  const ids = new Uint8Array(count);
  const indices = [];
  let base = 0;
  for (const [id, part] of parts.entries()) {
    const { attributes, index } = part.geometry;
    const size = attributes.position.count;
    positions.set(attributes.position.array, base * 3);
    for (let i = 0; i < size * 3; i++)
      normals[base * 3 + i] = Math.round(127 * attributes.normal.array[i]);
    ids.fill(id, base, base + size);
    for (const i of index.array) indices.push(base + i);
    base += size;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true));
  geometry.setAttribute('joint', new T.BufferAttribute(ids, 1));
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    uniforms: { joints: { value: parts.map((p) => p.matrixWorld) } },
    depthFunc: T.GreaterDepth,
    depthWrite: false,
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilRef: 0,
    stencilZPass: T.IncrementStencilOp,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute float joint;
      uniform mat4 joints[${parts.length}];
      varying vec3 eye, surface;
      void main(){
        mat4 pose = viewMatrix * joints[int(joint)];
        eye = (pose * vec4(position,1.)).xyz;
        surface = mat3(pose) * normal;
        // Ignore tiny intersections at the shoe/ground contact.
        gl_Position = projectionMatrix * vec4(eye,1.);
        gl_Position.z -= .005 / max(1.,-eye.z);
      }`,
    fragmentShader: `
      varying vec3 eye, surface;
      void main(){
        float facing = abs(dot(normalize(surface),normalize(eye)));
        float rim = 1. - smoothstep(.12,.42,facing);
        gl_FragColor = vec4(mix(vec3(.50,.90,.92),vec3(1.,1.,.96),rim),
                            mix(.43,.98,rim));
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  player.add(mesh);
  return mesh;
}
