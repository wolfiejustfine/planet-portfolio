import * as T from 'three';

// The framebuffer still contains sky alpha here. Integrate transmittance in
// screen space before drawing the cockpit or HUD. Branches, roofs and clouds
// interrupt the shafts without a second draw of the planet's geometry.
export function sunbeams(compact) {
  const size = new T.Vector2();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new T.Scene();
  const shafts = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    picture: { value: null },
    sunUV: { value: new T.Vector2() },
    aspect: { value: 1 },
    clock: { value: 0 },
    dusk: { value: 0 },
    dawn: { value: 0 },
    weight: { value: 0 },
  };
  const vertexShader = `
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
  `;
  const trace = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
    varying vec2 coord;
    uniform sampler2D picture;
    uniform vec2 sunUV;
    uniform float aspect, dusk, dawn, weight, clock;
    float openSky(vec2 uv) {
      vec4 c=texture2D(picture,uv);
      // The clear sky is transparent. The bright sun and the illuminated
      // edges of cumulus clouds also transmit light.
      return max(1.-c.a,smoothstep(.68,.975,min(c.r,c.g+.08))*.87);
    }
    void main(){
      vec2 delta=coord-sunUV;
      vec2 radial=delta*vec2(aspect,1.);
      float distanceToSun=max(.001,length(radial));
      vec2 dir=radial/distanceToSun;
      float inward=dir.x*(1.-2.*smoothstep(.35,.65,sunUV.x));
      float aperture=smoothstep(-.25,.13,-dir.y)*smoothstep(-.65,-.08,inward);
      float haze=exp(-distanceToSun*4.);
      float scatter=0.;
      const int count=${compact ? 17 : 28};
      float reach=min(distanceToSun,.43);
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      for(int i=0;i<count;i++){
        float f=(float(i)+jitter)/float(count);
        float ray=(.10+.90*f*f)*reach;
        scatter+=openSky(sunUV+delta*(ray/distanceToSun));
      }
      scatter/=float(count);
      float slope = dir.x+.025*sin(13.*dir.y+.21*clock)+.014*cos(17.*dir.x-.28*clock);
      float lanes=.58+.23*sin(36.*slope+dir.y*15.)+.12*cos(83.*slope)+.065*sin(154.*slope);
      float bands = smoothstep(.063,.22,distanceToSun)*(1.-smoothstep(.31,.95,distanceToSun));
      float shafts=aperture*bands*lanes*pow(scatter,1.35);
      float glow=haze*(.36+.38*dusk+.27*dawn)*(.28+.72*scatter);
      float halo=exp(-19.*distanceToSun)*(.42+.24*dusk)*scatter;
      float intensity=.84*glow+.85*halo+.73*shafts*(.59+.33*dusk+.19*dawn);
      vec3 tint=mix(vec3(1.,.945,.66),vec3(1.,.74,.34),dusk);
      tint=mix(tint,vec3(1.,.83,.72),dawn);
      gl_FragColor=vec4(tint*mix(1.,1.16,halo)+vec3(0.,.26,.52)*(1.-smoothstep(.056,.16,distanceToSun)),clamp(intensity*weight,0.,.65));
    }`,
  });
  // Write display-space colours verbatim. Ordinary alpha blending keeps the
  // sunlit haze soft even on near-white clouds.
  const composite = new T.ShaderMaterial({
    uniforms: { rays: { value: shafts.texture } },
    vertexShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `varying vec2 coord;uniform sampler2D rays;
    void main(){gl_FragColor=texture2D(rays,coord);}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), trace);
  quad.frustumCulled = false;
  scene.add(quad);
  return (renderer, sun, solar, weight, time) => {
    if (weight <= 0.005) return;
    renderer.getDrawingBufferSize(size);
    const frame = uniforms.picture.value;
    if (!frame || frame.image.width !== size.x || frame.image.height !== size.y) {
      frame?.dispose();
      const texture = new T.FramebufferTexture(size.x, size.y);
      texture.magFilter = texture.minFilter = T.LinearFilter;
      uniforms.picture.value = texture;
      const scale = Math.min(0.35, (compact ? 290 : 510) / Math.max(size.x, size.y));
      shafts.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)));
    }
    uniforms.sunUV.value.copy(sun);
    uniforms.aspect.value = size.x / size.y;
    // At midday the sun passes directly over the player. Keep their face
    // and the landing star readable through the haze.
    uniforms.weight.value = weight * solar.sun * (1 - 0.24 * solar.height ** 6);
    uniforms.dusk.value = solar.dusk;
    uniforms.dawn.value = solar.dawn;
    uniforms.clock.value = time;
    renderer.copyFramebufferToTexture(uniforms.picture.value);
    renderer.setRenderTarget(shafts);
    quad.material = trace;
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    quad.material = composite;
    renderer.render(scene, camera);
  };
}
