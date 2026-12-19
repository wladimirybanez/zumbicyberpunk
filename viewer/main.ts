// Vitrine para conferir modelos: npx vite viewer  ->  /?m=heroine&a=0.4&y=1.6&d=1&pose=rest
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { Crowd } from '../src/art/Crowd';
import { readModel } from '../src/art/model';
import { heroPose, survivorPose, zombiePose } from '../src/art/poses';

const bins = import.meta.glob('../src/art/models/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const jsons = import.meta.glob('../src/art/models/*.json', { import: 'default', eager: true }) as Record<string, Record<string, number[]>>;
const r = new WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
(window as any).draw = (name: string, views: [number, number, number, string, number?][], w = 400, h = 700) => {
  r.setSize(w * views.length, h); r.setScissorTest(true); r.setClearColor(0x4a3c78);
  const k = `../src/art/models/${name}`, scene = new Scene(), crowd = new Crowd(readModel(bins[`${k}.bin`], jsons[`${k}.json`]), 1, 0x9a4dff, 0.55);
  const key = new DirectionalLight(0xfff0f4, 2.6); key.position.set(3, 5, -4); const back = new DirectionalLight(0xf1e8ff, 2); back.position.set(-4, 6, 5);
  scene.add(crowd.group, key, back, new HemisphereLight(0xd6c8ff, 0x6a5484, 1.8));
  views.forEach(([a, y, d, pose, t = 0.3], i) => {
    const c = new PerspectiveCamera(30, w / h, 0.05, 50); c.position.set(Math.sin(a) * d, y, -Math.cos(a) * d); c.lookAt(0, y, 0);
    if (pose === 'hero') heroPose(crowd.rig, t); else if (pose === 'run') survivorPose(crowd.rig, t, 1, 0, 0); else if (pose === 'walk') zombiePose(crowd.rig, t, 0.4, 2, 0, 0);
    crowd.begin(); crowd.commit(new Color(1, 1, 1)); crowd.end();
    r.setViewport(i * w, 0, w, h); r.setScissor(i * w, 0, w, h); r.render(scene, c);
  });
};
(window as any).ready = true;
