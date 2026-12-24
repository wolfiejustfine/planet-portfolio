// Re-render the seven fallback portraits from the current orbital meshes.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const path = require('node:path');
const fs = require('node:fs');
const src = path.resolve(__dirname, '../src');
const code = buildSync({
  stdin: {
    resolveDir: src,
    contents: `
    import * as T from 'three';
    import {makeGlobe} from './globes.js';
    import {system} from './spaceflight.js';
    import {paint} from './paint.js';
    const halo=paint(64,64,c=>{
      const g=c.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'white');
      g.addColorStop(.8,'#fff0');
      c.fillStyle=g;
      c.fillRect(0,0,64,64);
    });
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    renderer.setSize(768,768);
    const lens=new T.PerspectiveCamera(36,1,.1,120);
    lens.position.set(-6,2,53);
    lens.lookAt(0,0,0);
    const scene=new T.Scene();
    const sun=new T.DirectionalLight('#fff1d2',2.55),rim=new T.DirectionalLight('#97deff',2.15);
    sun.position.set(-5,7,4);
    rim.position.set(6,1,-5);
    scene.add(sun,rim,new T.HemisphereLight('#fff5fe','#8c81ed',1.55));
    window.ids=Object.keys(system);
    window.capture=id=>{
      const [[x,y,z],r,tint]=system[id];
      const m=makeGlobe({id,wild:true,palette:0,r,tint,center:new T.Vector3(x,y,z)},halo);
      m.root.position.setScalar(0);
      m.root.quaternion.identity();
      m.root.scale.setScalar(1);
      scene.add(m.root);
      m.animate(1,lens);
      renderer.render(scene,lens);
      const data=renderer.domElement.toDataURL('image/webp',.94).split(',')[1];
      m.root.removeFromParent();
      m.dispose();
      return data;
    };
  `,
  },
  loader: { '.glb': 'binary' },
  bundle: true,
  format: 'iife',
  write: false,
}).outputFiles[0].text;

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ offline: true });
    await page.addScriptTag({ content: code });
    const output = process.argv[2] ? path.resolve(process.argv[2]) : src;
    fs.mkdirSync(output, { recursive: true });
    for (const id of await page.evaluate(() => window.ids)) {
      const data = await page.evaluate((key) => window.capture(key), id);
      fs.writeFileSync(path.join(output, id + '.webp'), Buffer.from(data, 'base64'));
    }
  } finally {
    await browser.close();
  }
})();
