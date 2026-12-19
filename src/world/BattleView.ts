import {
  AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, BoxGeometry, CircleGeometry, type BufferGeometry, type Material,
} from 'three';
import { Kit, surface } from '../art/Kit';
import { Crowd } from '../art/Crowd';
import { Glyphs } from '../art/Glyphs';
import { ally, heroine, rifle, zombie } from '../art/characters';
import { PALETTE as P } from '../art/palette';
import { survivorPose, zombiePose } from '../art/poses';
import type { Battle, BattleEvent, Zombie } from '../domain/battle';
import { CONFIG as C } from '../config';

/** Lote simples: um objeto repetido muitas vezes. */
class Batch {
  readonly mesh: InstancedMesh;
  private n = 0;
  private readonly d = new Object3D();
  private readonly c = new Color();
  constructor(geo: BufferGeometry, mat: Material, private readonly max: number) {
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.setColorAt(0, this.c);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
  }
  begin(): void { this.n = 0; }
  put(x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, color = 0xffffff, ry = 0, rx = 0, bright = 1): void {
    if (this.n >= this.max) return;
    const d = this.d;
    d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.set(rx, ry, 0); d.updateMatrix();
    this.mesh.setMatrixAt(this.n, d.matrix);
    this.mesh.setColorAt(this.n++, this.c.setHex(color).multiplyScalar(bright));
  }
  end(): void { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true; }
}

interface Falling { z: Zombie; t: number; dir: number }
interface Ghost { x: number; z: number; t: number }
interface Popup { text: string; x: number; y: number; z: number; t: number; color: number; size: number }
const SHARDS = 260;

/** Desenha a batalha. So le o estado; nunca altera regras. */
export class BattleView {
  readonly root = new Group();
  private readonly hero = new Crowd(heroine(), surface(0xb04dff, 0.8), 1);
  private readonly allies = new Crowd(ally(), surface(0x35c8e8, 0.75), C.maxVisibleSquad + 30);
  private readonly dead = new Crowd(zombie(), surface(0xc8f59a, 0.7), C.maxZombies + 50);
  private readonly blobs: Batch;
  private readonly bullets: Batch;
  private readonly flashes: Batch;
  private readonly panes: Batch;
  private readonly posts: Batch;
  private readonly crates: Batch;
  private readonly prizes: Batch;
  private readonly shards: Batch;
  private readonly glyphs = new Glyphs();
  private readonly shard = { p: new Float32Array(SHARDS * 3), v: new Float32Array(SHARDS * 3), life: new Float32Array(SHARDS), color: new Uint32Array(SHARDS), next: 0 };
  private falling: Falling[] = [];
  private ghosts: Ghost[] = [];
  private popups: Popup[] = [];
  private readonly tint = new Color();
  private readonly placed: { x: number; z: number }[] = [];
  private time = 0;
  softShadows = false; // discos baratos, quando a sombra real esta desligada
  private recoil = 0;

  constructor() {
    const glow = () => new MeshBasicMaterial({ blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false });
    this.blobs = new Batch(new CircleGeometry(0.42, 12).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x0c0918, transparent: true, opacity: 0.4, depthWrite: false }), 230);
    this.bullets = new Batch(new BoxGeometry(0.07, 0.07, 1.15), glow(), C.maxBullets);
    this.flashes = new Batch(new OctahedronGeometry(0.15, 0), glow(), C.maxVisibleSquad);
    this.panes = new Batch(new PlaneGeometry(1, 1), new ShaderMaterial({
      transparent: true, depthWrite: false, side: 2,
      vertexShader: 'varying vec2 u; varying vec3 c; void main(){ u = uv; c = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 u; varying vec3 c; void main(){ float e = max(abs(u.x-.5), abs(u.y-.5))*2.;
        float line = step(.5, fract(u.y*9.))*.05; float a = .42 + .3*(1.-u.y) + line + .4*smoothstep(.9,1.,e);
        gl_FragColor = vec4(c*(.85+.5*smoothstep(.88,1.,e)), a);
        #include <colorspace_fragment>
      }`,
    }), 24);
    this.posts = new Batch(new BoxGeometry(1, 1, 1), surface(), 48);
    const crate = new Kit()
      .box([2.1, 1.35, 1.3], P.graphite, [0, 0.72, 0], [0, 0, 0], [0.97, 0.97]).box([2.2, 0.16, 1.4], P.black, [0, 0.1, 0]).box([2.16, 0.14, 1.36], P.black, [0, 1.4, 0])
      .box([1.66, 0.96, 0.04], P.purpleDeep, [0, 0.74, 0.655], [0, 0, 0], [1, 1], 0.25);
    for (const s of [-1, 1]) {
      crate.box([0.12, 1.2, 0.06], P.gold, [s * 0.95, 0.75, 0.655], [0, 0, 0], [1, 1], 0.75);
      for (let i = 0; i < 3; i++) crate.box([0.125, 0.14, 0.07], P.black, [s * 0.95, 0.4 + i * 0.36, 0.66], [0, 0, 0.5]);
    }
    this.crates = new Batch(crate.geometry(), surface(P.purple, 0.5), 8);
    this.prizes = new Batch(rifle().geometry(), new MeshBasicMaterial({ color: 0x3df2c8, fog: false }), 8);
    this.shards = new Batch(new OctahedronGeometry(1, 0), new MeshBasicMaterial({ fog: false }), SHARDS);
    this.crates.mesh.castShadow = this.posts.mesh.castShadow = true;
    this.panes.mesh.renderOrder = 3;
    this.root.add(this.blobs.mesh, this.hero.group, this.allies.group, this.dead.group, this.posts.mesh, this.crates.mesh, this.prizes.mesh, this.shards.mesh, this.bullets.mesh, this.flashes.mesh, this.panes.mesh, this.glyphs.mesh);
  }

  reset(): void {
    this.falling = []; this.ghosts = []; this.popups = [];
    this.shard.life.fill(0);
    this.placed.length = 0;
  }

  handle(e: BattleEvent): void {
    if (e.type === 'shot') this.recoil = 1;
    else if (e.type === 'hit') this.burst(e.x, 1, e.z, 1, e.crate ? P.gold : 0xb9d98f, 2.2, 0.05);
    else if (e.type === 'kill') {
      const z = e.zombie, boss = z.kind === 'boss';
      this.falling.push({ z, t: 0, dir: z.seed > 0.5 ? 1 : -1 });
      this.burst(z.x, boss ? 2 : 0.9, z.z, boss ? 60 : 4, P.rot, boss ? 7 : 3.4, boss ? 0.16 : 0.07);
      if (boss) this.burst(z.x, 2, z.z, 40, P.purple, 8, 0.12);
    } else if (e.type === 'crate') {
      this.burst(e.x, 0.8, e.z, 22, P.graphite, 5, 0.15); this.burst(e.x, 1, e.z, 26, P.cyan, 6, 0.08);
    } else if (e.type === 'crush') this.burst(e.x, 0.8, e.z, 24, P.gold, 5, 0.13);
    else if (e.type === 'lost') for (const s of e.spots) { this.ghosts.push({ ...s, t: 0 }); this.burst(s.x, 1, s.z, 6, P.bad, 3, 0.07); }
    else if (e.type === 'gate') {
      const d = e.after - e.before;
      this.popups.push({ text: d >= 0 ? `+${d}` : `${d}`, x: e.gate.x * 0.8, y: 2.5, z: 0, t: 0, color: d >= 0 ? 0x7ff3ff : 0xff8074, size: e.gate.pair ? 2 : 1.15 });
      this.burst(e.gate.x, 1, 0, e.gate.pair ? 26 : 8, d >= 0 ? P.good : P.bad, 4, 0.08);
    }
  }

  private burst(x: number, y: number, z: number, n: number, color: number, force: number, size: number): void {
    const s = this.shard;
    for (let i = 0; i < n; i++) {
      const k = s.next++ % SHARDS, a = Math.random() * 6.283, f = force * (0.4 + Math.random() * 0.6);
      s.p.set([x, y, z], k * 3);
      s.v.set([Math.cos(a) * f * 0.6, f * (0.5 + Math.random() * 0.6), Math.sin(a) * f * 0.6], k * 3);
      s.life[k] = size; s.color[k] = color;
    }
  }

  update(b: Battle, dt: number, lateral: number, menu: boolean): void {
    this.time += dt;
    this.recoil = Math.max(0, this.recoil - dt * 13);
    const t = this.time, run = menu ? 0 : b.phase === 'run' ? 1 : 0, lean = Math.max(-1, Math.min(1, lateral / 11));
    const all = [this.blobs, this.bullets, this.flashes, this.panes, this.posts, this.crates, this.prizes, this.shards];
    all.forEach((x) => x.begin());
    this.glyphs.begin(); this.hero.begin(); this.allies.begin(); this.dead.begin();

    // --- esquadrao: cada um desliza ate o seu lugar ---
    const n = menu ? 1 : b.count > 0 ? b.spots.length : 0, k = 1 - Math.exp(-11 * dt), w = b.weapon;
    for (let i = 0; i < n; i++) {
      const tx = b.spotX(i), tz = b.spots[i].z;
      const s = (this.placed[i] ??= { x: tx, z: tz + (i ? 2.5 : 0) }); // recruta novo chega correndo por tras
      if (i) { s.x += (tx - s.x) * k; s.z += (tz - s.z) * k; } else { s.x = tx; s.z = tz; }
      const crowd = i ? this.allies : this.hero, r = crowd.rig;
      r.root.position.set(s.x, 0, s.z);
      r.root.scale.setScalar(menu ? 1.16 : i ? 1.15 : 1.36);
      survivorPose(r, t + i * 0.37, run, lean, this.recoil, menu ? 1 : 0);
      crowd.commit(this.tint.setRGB(1, 1, 1));
      if (this.softShadows) this.blobs.put(s.x, 0.015, s.z + 0.1);
      if (this.recoil > 0.55 && !menu) this.flashes.put(s.x + 0.1, 1.5, s.z - 1.4, 0.8 + Math.random() * 0.6, undefined, 1.8, w.color, 0, Math.random() * 3);
    }
    this.placed.length = n;
    this.ghosts = this.ghosts.filter((g) => {
      g.t += dt;
      const r = this.allies.rig, f = Math.min(1, g.t / 0.35);
      survivorPose(r, t, 0, 0, 0);
      r.root.position.set(g.x, 0.1 * f, g.z + g.t * 3.2); r.root.rotation.set(f * 1.45, 0, 0); r.root.scale.setScalar(1.15);
      this.allies.commit(this.tint.setScalar(1 - f * 0.8)); // a luz se apaga
      return g.t < 0.9;
    });

    // --- horda ---
    const dr = this.dead.rig;
    for (const z of b.zombies) this.zombie(z, t, 0, 0);
    this.falling = this.falling.filter((f) => {
      f.t += dt;
      const len = f.z.kind === 'boss' ? 1.5 : 0.5;
      f.z.z += (b.phase === 'run' ? C.runSpeed : 0) * dt - dt * 1.2;
      this.zombie(f.z, t, Math.min(1, f.t / (len * 0.6)), f.dir);
      return f.t < len;
    });
    dr.root.rotation.set(0, 0, 0);

    for (const s of b.bullets) this.bullets.put(s.x, 1.25, s.z, 1, 1, Math.min(1, s.travelled / 1.2 + 0.2), w.color, -s.vx / C.bulletSpeed, 0, 1.2);

    // --- portoes ---
    for (const g of b.gates) {
      const bad = g.op === '-', h = g.pair ? 2.5 : 1.45, c = bad ? P.bad : g.op === '×' ? P.purple : P.good, width = g.half * 2 - 0.2;
      for (const s of [-1, 1]) this.posts.put(g.x + s * width / 2, h / 2, g.z, 0.13, h + 0.15, 0.13, P.metal);
      if (g.used) continue;
      this.panes.put(g.x, h / 2 + 0.06, g.z, width, h - 0.1, 1, c);
      this.glyphs.text(g.op + g.value, g.x, h / 2 + 0.1, g.z + 0.08, g.pair ? 2.5 : 1.55);
    }
    // --- cargas ---
    for (const c of b.crates) {
      const j = c.flash * 0.05;
      this.crates.put(c.x + (Math.random() - 0.5) * j, 0, c.z, 1 + c.flash * 0.03, 1 - c.flash * 0.03, 1, 0xffffff, 0, 0, 1 + c.flash * 0.7);
      this.prizes.put(c.x, 2.25 + Math.sin(t * 3) * 0.1, c.z, 2.1, undefined, undefined, 0xffffff, t * 1.6);
      this.glyphs.text(String(Math.max(1, Math.ceil(c.hp))), c.x, 0.76, c.z + 0.72, 1.3 + c.flash * 0.12);
    }
    // --- estilhacos e avisos ---
    const s = this.shard;
    for (let i = 0; i < SHARDS; i++) if (s.life[i] > 0.004) {
      const o = i * 3;
      s.v[o + 1] -= 13 * dt; s.life[i] *= Math.exp(-3.2 * dt);
      s.p[o] += s.v[o] * dt; s.p[o + 1] += s.v[o + 1] * dt; s.p[o + 2] += (s.v[o + 2] + run * C.runSpeed) * dt;
      if (s.p[o + 1] < 0.03) { s.p[o + 1] = 0.03; s.v[o + 1] *= -0.35; }
      this.shards.put(s.p[o], s.p[o + 1], s.p[o + 2], s.life[i], undefined, undefined, s.color[i], t * 5 + i, i);
    }
    this.popups = this.popups.filter((p) => {
      p.t += dt;
      this.glyphs.text(p.text, p.x, p.y + p.t * 2, p.z, p.size * Math.min(1, p.t * 9) * (p.t > 0.6 ? Math.max(0.01, 1 - (p.t - 0.6) * 4) : 1), p.color);
      return p.t < 0.85;
    });
    all.forEach((x) => x.end());
    this.glyphs.end(); this.hero.end(); this.allies.end(); this.dead.end();
  }

  private zombie(z: Zombie, t: number, fall: number, dir: number): void {
    const r = this.dead.rig, boss = z.kind === 'boss', size = boss ? 3 : z.kind === 'runner' ? 1.14 : 1.2 + z.seed * 0.14;
    const bite = boss && z.bite > C.bossContactTime - 0.5 ? (z.bite - C.bossContactTime + 0.5) * 2 : 0;
    zombiePose(r, t * (boss ? 0.6 : 1), z.seed, z.speed, fall, bite);
    r.root.position.set(z.x, fall * 0.12, z.z);
    r.root.rotation.set(fall * 1.45, Math.PI + fall * dir * 0.8, 0);
    r.root.rotation.order = 'YXZ';
    r.root.scale.set(size * (boss ? 1.3 : z.kind === 'runner' ? 1 : 1.16), size, size);
    const g = 1.15 + z.seed * 0.45;
    if (boss) this.tint.setRGB(1.15, 0.72, 0.8); else if (z.kind === 'runner') this.tint.setRGB(1.35, 0.85, 0.62); else this.tint.setRGB(g, g, g * (0.85 + z.seed * 0.4));
    if (z.flash > 0.05 && !fall) this.tint.addScalar(z.flash * (boss ? 0.45 : 1.4));
    if (fall) this.tint.multiplyScalar(1 - fall * 0.45);
    this.dead.commit(this.tint);
    if (!fall && this.softShadows) this.blobs.put(z.x, 0.012, z.z, boss ? 3 : 1);
  }
}
