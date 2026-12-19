import { BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, PlaneGeometry, type Scene, ShaderMaterial, SphereGeometry } from 'three';
import { PALETTE as P } from '../art/palette';

/** Noite roxa, lua cheia e um mar de nevoa sob a ponte. */
export function addAtmosphere(scene: Scene) {
  scene.fog = new FogExp2(P.haze, 0.0105);
  const u = { top: { value: new Color(P.skyTop) }, mid: { value: new Color(P.skyMid) }, haze: { value: new Color(P.haze) }, moon: { value: new Color(P.moon) } };
  const sky = new Mesh(new SphereGeometry(230, 24, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, haze, moon; varying vec3 d;
      void main(){ vec3 n = normalize(d); n.z = -abs(n.z); float h = n.y;
        vec3 c = mix(haze, mid, smoothstep(-.02,.2,h)); c = mix(c, top, smoothstep(.15,.65,h));
        float m = distance(n, normalize(vec3(.2,.2,-1.)));
        float crater = sin(n.x*95.)*sin(n.y*120.)*.5+.5;
        c = mix(c, moon*(.82+.18*crater), smoothstep(.068,.064,m)); c += vec3(.5,.25,.85)*exp(-m*6.5)*.5;
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  const mist = new Mesh(new PlaneGeometry(420, 420), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 haze, moon; uniform float t; varying vec2 p;
      void main(){ vec2 q = p*.05; q.y += t*.2; float f = sin(q.x+sin(q.y*.7))*sin(q.y*1.3+sin(q.x*1.7+t*.1))*.5+.5;
        gl_FragColor = vec4(mix(haze*.75, haze*1.25+moon*.05, f), .82);
        #include <colorspace_fragment>
      }`,
  }));
  mist.rotation.x = -Math.PI / 2;
  mist.position.y = -15;

  const hemi = new HemisphereLight(0xd6c8ff, 0x6a5484, 2.2);
  const key = new DirectionalLight(0xf1e8ff, 2.5);
  const c = key.shadow.camera;
  c.left = -8; c.right = 8; c.top = 20; c.bottom = -12; c.near = 1; c.far = 50;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.002; key.shadow.normalBias = 0.04;
  scene.add(sky, mist, hemi, key, key.target);
  return {
    key,
    update(dt: number, menu: boolean) {
      (mist.material as ShaderMaterial).uniforms.t.value += dt;
      key.position.set(menu ? 5 : -7, 16, menu ? -9 : 4); // no menu a camera fica na frente dela
      key.target.position.set(0, 0, menu ? 0 : -8);
    },
  };
}
