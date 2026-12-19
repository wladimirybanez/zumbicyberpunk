import type { Rig } from './Crowd';

const sin = Math.sin, cos = Math.cos;

/** Corre e atira: pernas livres, tronco firme, duas maos no fuzil. */
export function survivorPose(r: Rig, time: number, run: number, lean: number, recoil: number, menu = 0): void {
  const p = time * 10.5, idle = 1 - run, breath = sin(time * 2.1), s = sin(p);
  r.hips.position.y = 0.97 + run * (Math.abs(sin(p + 0.4)) * 0.06 - 0.05) + idle * breath * 0.005;
  r.hips.rotation.set(-run * 0.1, run * s * 0.12 + menu * 0.25, -lean * 0.12 + menu * 0.05);
  r.chest.rotation.set(-run * 0.1 + recoil * 0.05, -run * s * 0.12 - menu * 0.1, -menu * 0.04);
  r.head.rotation.set(run * 0.14, run * -0.02 + menu * (0.1 + sin(time * 0.5) * 0.1), menu * 0.04);
  const leg = (u: typeof r.hips, l: typeof r.hips, o: number, side: number) => {
    u.rotation.set(run * (sin(p + o) * 0.85 + 0.2) + idle * (side > 0 ? -0.05 : 0.12), 0, run * -lean * 0.25 + idle * side * 0.13);
    l.rotation.x = -run * (0.25 + Math.max(0, cos(p + o + 2.75)) * 1.4) - idle * (side > 0 ? 0.04 : 0.16);
  };
  leg(r.legLU, r.legLL, 0, -1); leg(r.legRU, r.legRL, Math.PI, 1);

  // mira x pose de capa (menu: fuzil cruzado na frente do corpo)
  const mix = (a: number, b: number) => a + (b - a) * menu;
  r.gun.position.set(mix(0.09, 0.0), mix(0.27, 0.0) + breath * 0.004, mix(-0.3, -0.27) + recoil * 0.06);
  r.gun.rotation.set(mix(0, -0.62), mix(0.02, 1.15), 0);
  r.gun.scale.setScalar(mix(1, 0.82));
  r.armRU.rotation.set(mix(0.35, 0.25) - recoil * 0.12, mix(0, 0), mix(0.28, 0.3));
  r.armRL.rotation.set(mix(1.45, 0.75) + recoil * 0.1, mix(0.45, 0.75), 0);
  r.armLU.rotation.set(mix(1.0, 0.55), mix(-0.42, -0.3), mix(-0.1, -0.12));
  r.armLL.rotation.set(mix(0.72, 0.55), mix(-0.3, -0.6), 0);

  r.pony.rotation.set(run * (0.5 + sin(p * 2) * 0.13) + breath * idle * 0.03, 0, lean * 0.55 + run * s * 0.16 + idle * sin(time * 1.3) * 0.04);
  r.root.rotation.set(0, -lean * 0.3, -lean * 0.14);
}

/** Cambaleia com os bracos para a frente. fall vai de 0 (em pe) a 1 (no chao). */
export function zombiePose(r: Rig, time: number, seed: number, speed: number, fall: number, bite: number): void {
  const p = time * (3.2 + speed * 1.5) + seed * 40, s = sin(p), k = seed * 2 - 1, fast = Math.min(1, Math.max(0, speed - 2));
  r.hips.position.y = 0.95 + Math.abs(s) * 0.03;
  r.hips.rotation.set(-0.1 - fast * 0.25, s * 0.14, s * 0.1);
  r.chest.rotation.set(-0.28 + sin(p * 0.5) * 0.06, -s * 0.2, k * 0.16 - s * 0.06);
  r.head.rotation.set(0.25, k * 0.35, k * 0.38 + sin(p * 0.5 + 1) * 0.1);
  r.legLU.rotation.x = s * (0.5 + fast * 0.35) + 0.1; r.legRU.rotation.x = -s * (0.38 + fast * 0.45) + 0.1;
  r.legLL.rotation.x = -0.15 - Math.max(0, cos(p + 2.8)) * (0.6 + fast); r.legRL.rotation.x = -0.15 - Math.max(0, -cos(p + 2.8)) * (0.45 + fast);
  r.armLU.rotation.set(1.55 + k * 0.25 + s * 0.12 + bite * 1.5, -0.1, -0.15); r.armRU.rotation.set(1.4 - k * 0.35 - s * 0.12 + bite * 1.5, 0.1, 0.15);
  r.armLL.rotation.x = 0.35 + sin(p * 0.7) * 0.15 - bite * 0.3; r.armRL.rotation.x = 0.45 + cos(p * 0.7) * 0.15 - bite * 0.3;
  if (fall > 0) {
    r.armLU.rotation.x += fall * 1.2; r.armRU.rotation.x += fall * 1.5; r.legLU.rotation.x += fall * 0.6;
  }
}
