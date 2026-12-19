import { type BufferGeometry, Group, Mesh } from 'three';
import { Kit, surface } from '../art/Kit';
import { PALETTE as P } from '../art/palette';
import { seeded } from '../domain/rng';

const LEN = 24, SLOTS = 8, VARIANTS = 3;

function segment(v: number): BufferGeometry {
  const k = new Kit(), r = seeded(40 + v * 13), b = (a: number, c: number) => a + (c - a) * r();
  k.box([10.6, 0.5, LEN], P.seam, [0, -0.27, -LEN / 2]);
  for (let z = 0; z < 8; z++) for (let x = 0; x < 4; x++) { // placas de concreto
    const c = r() < 0.16 ? P.patch : (x + z) % 2 ? P.floor : P.floorAlt;
    k.box([2.52, 0.06, 2.92], c, [-3.9 + x * 2.6, -0.03, -1.5 - z * 3], [0, 0, 0], [0.995, 0.995]);
  }
  for (let i = 0; i < 5; i++) { // rachaduras
    let x = b(-4.4, 4.4), z = -b(2, LEN - 3), a = r() * 3;
    for (let j = 0; j < 4; j++) { const l = b(0.35, 0.9); a += b(-0.8, 0.8); k.box([0.045, 0.012, l], P.seam, [x + Math.sin(a) * l / 2, 0.005, z + Math.cos(a) * l / 2], [0, a, 0]); x += Math.sin(a) * l; z += Math.cos(a) * l; }
  }
  for (let i = 0; i < 8; i++) { // tres faixas: +1, horda, carga
    const z = -1.5 - i * 3;
    k.box([0.09, 0.02, 1.9], P.cyan, [-2.15, 0.006, z], [0, 0, 0], [1, 1], 0.5).box([0.09, 0.02, 1.9], P.gold, [2.15, 0.006, z], [0, 0, 0], [1, 1], 0.4);
  }
  for (const s of [-1, 1]) {
    k.box([0.5, 0.34, LEN], P.kerb, [s * 5.1, 0.1, -LEN / 2], [0, 0, 0], [0.8, 1]);
    for (let i = 0; i < 8; i++) {
      const z = -1.5 - i * 3, broken = r() < 0.1;
      k.box([0.12, broken ? 0.5 : 1.0, 0.12], P.rail, [s * 5.12, broken ? 0.5 : 0.75, z], [0, 0, broken ? s * 0.4 : 0]);
      if (!broken) k.box([0.07, 0.07, 3], P.rail, [s * 5.12, 1.2, z]).box([0.05, 0.05, 3], P.rail, [s * 5.12, 0.8, z]);
      if (i % 4 === 1) k.box([0.06, 0.3, 0.05], s < 0 ? P.purple : P.cyan, [s * 5.04, 0.92, z + 0.07], [0, 0, 0], [1, 1], 1);
    }
    k.box([0.4, 1.3, LEN], P.rail, [s * 5, -1, -LEN / 2]);
  }
  for (let i = 0; i < 3; i++) k.rock(b(0.1, 0.22), P.kerb, [(r() < 0.5 ? -1 : 1) * b(4.5, 4.75), 0.06, -b(1, LEN)], [1.3, 0.8, 1], [r(), r(), r()]);
  if (v === 0) for (const s of [-1, 1]) { // torre da ponte, aberta no alto para nao cobrir a visao
    k.box([0.9, 46, 1.2], P.tower, [s * 6.2, 4, -12], [0, 0, s * 0.03], [0.7, 0.7]);
    k.box([0.08, 7, 0.1], s < 0 ? P.purple : P.cyan, [s * 5.72, 7.5, -11.36], [0, 0, s * 0.03], [1, 1], 1);
    for (const d of [-1, 1]) for (let i = 1; i < 4; i++) {
      const l = i * 7.6, h = 10 + i * 5, len = Math.hypot(l, h);
      k.cyl(0.035, 0.035, len, P.rail, [s * 5.9, h / 2 + 0.6, -12 + d * l / 2], [-d * Math.atan2(l, h), 0, 0], 4);
    }
  }
  return k.geometry();
}

/** Torres da cidade, distantes e mergulhadas na nevoa. Andam mais devagar que a ponte. */
function city(v: number): BufferGeometry {
  const k = new Kit(), r = seeded(7 + v * 31), b = (a: number, c: number) => a + (c - a) * r();
  const neon = [P.purple, P.cyan, P.purple, P.ember];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const w = b(6, 11), d = b(6, 11), top = b(-9, 17) + (i % 2) * 9, x = s * (b(16, 22) + (i % 3) * 13), z = -i * 9.6 - b(1, 6), h = top + 60;
    k.box([w, h, d], r() < 0.5 ? P.tower : P.towerLight, [x, top - h / 2, z], [0, b(-0.1, 0.1), 0]);
    k.box([w * 0.55, 4, d * 0.55], P.tower, [x, top + 2, z]).cyl(0.05, 0.1, 6, P.tower, [x + 1, top + 6, z], [0, 0, b(-0.2, 0.2)], 4);
    for (let y = top - 2; y > -20; y -= 3.2) if (r() > 0.25) {
      k.box([w * 0.86, 1, 0.1], P.window, [x, y, z + d / 2 + 0.05]);
      if (r() < 0.16) k.box([b(0.6, 1.6), 0.7, 0.12], r() < 0.6 ? P.ember : P.cyan, [x + b(-w, w) * 0.3, y, z + d / 2 + 0.1], [0, 0, 0], [1, 1], 0.75);
    }
    if (r() < 0.62) { const c = neon[Math.floor(r() * 4)], hgt = b(4, 9); k.box([1.5, hgt, 0.3], P.black, [x - s * w * 0.3, top - hgt, z + d / 2 + 0.3]).box([0.16, hgt * 0.9, 0.1], c, [x - s * w * 0.3 - 0.5, top - hgt, z + d / 2 + 0.5], [0, 0, 0], [1, 1], 1);
      for (let j = 0; j < 4; j++) k.box([0.5, 0.5, 0.1], c, [x - s * w * 0.3 + 0.15, top - hgt * 0.62 - j * hgt * 0.22, z + d / 2 + 0.5], [0, 0, j % 2 ? 0.78 : 0], [1, 1], 0.9); }
  }
  return k.geometry();
}

export class Bridge {
  readonly root = new Group();
  private readonly deck: Mesh[] = [];
  private readonly city: Mesh[] = [];

  constructor() {
    const mat = surface(), segs = Array.from({ length: VARIANTS }, (_, v) => segment(v)), towns = [city(0), city(1)];
    for (let i = 0; i < SLOTS + 1; i++) { const m = new Mesh(segs[i % VARIANTS], mat); m.receiveShadow = true; m.frustumCulled = false; this.deck.push(m); }
    for (let i = 0; i < 4; i++) { const m = new Mesh(towns[i % 2], mat); m.frustumCulled = false; this.city.push(m); }
    this.root.add(...this.deck, ...this.city);
  }
  /** Um numero fixo de pecas da a volta: nada e criado durante a partida. */
  update(distance: number): void {
    const wrap = (list: Mesh[], len: number, d: number) => list.forEach((m, i) => {
      const total = len * list.length;
      m.position.z = ((((d - i * len) % total) + total) % total) + len * 2 - total + (len * 2 > total ? total : 0);
    });
    wrap(this.deck, LEN, distance);
    wrap(this.city, 48, distance * 0.55);
  }
}
