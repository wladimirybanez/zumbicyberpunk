import { Vector3 } from 'three';
import type { Rig } from './Crowd';
import type { Bone } from './model';

const { sin, cos, max, min, abs, PI } = Math;
const v = new Vector3(), u = new Vector3(), w = new Vector3(), k = new Vector3();

/** Leva a mao ate um ponto (no espaco do tronco) dobrando ombro e cotovelo. `out` abre o cotovelo. */
function reach(r: Rig, side: 'L' | 'R', target: Vector3, out: number): void {
  const U = r[`arm${side}U` as Bone], L = r[`arm${side}L` as Bone], H = r[`hand${side}` as Bone], s = side === 'L' ? -1 : 1;
  const a = L.position.length(), b = H.position.length(), d = v.copy(target).sub(U.position), len = min(d.length(), (a + b) * 0.998);
  d.normalize();
  const bend = Math.acos(max(-1, min(1, (a * a + len * len - b * b) / (2 * a * len))));
  k.set(s * out, -1, 0.25).addScaledVector(d, -k.dot(d)).normalize(); // direcao em que o cotovelo aponta
  u.copy(d).multiplyScalar(cos(bend)).addScaledVector(k, sin(bend)); // braco
  w.copy(d).multiplyScalar(len).addScaledVector(u, -a).normalize(); // antebraco
  U.quaternion.setFromUnitVectors(v.copy(L.position).normalize(), u);
  w.applyQuaternion(U.quaternion.clone().invert());
  L.quaternion.setFromUnitVectors(v.copy(H.position).normalize(), w);
}
const home = (r: Rig, b: Bone) => r[b].userData.home as Vector3;
const P = new Vector3();
/** As duas maos acompanham o fuzil, qualquer que seja a posicao dele. */
function grip(r: Rig): void {
  r.gun.updateMatrix();
  reach(r, 'R', P.set(0.0, -0.005, 0.06).applyMatrix4(r.gun.matrix), 0.75);
  reach(r, 'L', P.set(-0.01, 0.005, -0.24).applyMatrix4(r.gun.matrix), 0.35);
}

/** Corre atirando: pernas livres, tronco firme, maos no fuzil. */
export function survivorPose(r: Rig, time: number, run: number, lean: number, recoil: number): void {
  const p = time * 13, idle = 1 - run, s = sin(p), breath = sin(time * 2.1), h = home(r, 'hips');
  r.hips.position.set(h.x, h.y + run * (abs(sin(p + 0.4)) * 0.055 - 0.05) + idle * breath * 0.004, h.z);
  r.hips.rotation.set(-run * 0.16, run * s * 0.16, -lean * 0.12 + run * cos(p) * 0.03);
  r.chest.rotation.set(-run * 0.07 + recoil * 0.05, -run * s * 0.2 - 0.18, run * -cos(p) * 0.03);
  r.head.rotation.set(run * 0.18, 0.16 + run * s * 0.04, 0);
  const leg = (S: 'L' | 'R', o: number) => {
    const q = p + o, swing = sin(q), side = S === 'L' ? -1 : 1;
    r[`leg${S}U`].rotation.set(run * (swing * 0.92 + 0.28) + idle * (side > 0 ? -0.08 : 0.16), 0, -lean * run * 0.25 + idle * side * 0.05 - run * side * 0.06);
    r[`leg${S}L`].rotation.x = -run * (0.22 + max(0, cos(q + 2.7)) * 1.65) - idle * 0.1;
    r[`foot${S}`].rotation.x = run * (-0.1 - max(0, -swing) * 0.55 + max(0, swing) * 0.25);
  };
  leg('L', 0); leg('R', PI);
  r.gun.position.set(0.085, r.rest.chest.y * 0 + 0.315 + breath * 0.003 + run * abs(s) * 0.008, -0.23 + recoil * 0.05);
  r.gun.rotation.set(recoil * 0.05, 0.16, 0);
  grip(r);
  r.pony.rotation.set(run * (0.75 + sin(p * 2) * 0.16) + breath * idle * 0.03, 0, lean * 0.6 + run * s * 0.2);
  r.root.rotation.set(0, -lean * 0.3, -lean * 0.14);
}

/** Pose de capa: peso numa perna, fuzil cruzado na frente do corpo. */
export function heroPose(r: Rig, time: number): void {
  const b = sin(time * 1.7), sway = sin(time * 0.8), h = home(r, 'hips');
  r.hips.position.set(h.x + 0.02, h.y - 0.012 + b * 0.002, h.z);
  r.hips.rotation.set(0.0, 0.22, 0.055);
  r.chest.rotation.set(-0.02 + b * 0.012, -0.1 + sway * 0.02, -0.075);
  r.head.rotation.set(0.0, 0.2 + sway * 0.1, 0.05);
  r.legLU.rotation.set(0.14, 0.12, -0.13); r.legLL.rotation.x = -0.12; r.footL.rotation.set(0.0, 0.1, 0.08);
  r.legRU.rotation.set(-0.03, -0.2, 0.06); r.legRL.rotation.x = -0.03; r.footR.rotation.set(0.04, -0.1, -0.1);
  r.gun.position.set(0.12, 0.13 + b * 0.003, -0.19);
  r.gun.rotation.set(-0.5, 0.78, 0.1);
  grip(r);
  r.pony.rotation.set(b * 0.03, 0, sway * 0.06);
  r.root.rotation.set(0, 0, 0);
}

/** Cambaleia com os bracos para a frente. fall vai de 0 (em pe) a 1 (no chao); act e o gesto de ataque. */
export function zombiePose(r: Rig, time: number, seed: number, speed: number, fall: number, act: number): void {
  const p = time * (3.4 + speed * 1.5) + seed * 40, s = sin(p), q = seed * 2 - 1, fast = min(1, max(0, speed - 2.4) * 0.6), h = home(r, 'hips');
  r.hips.position.set(h.x, h.y - 0.03 + abs(s) * 0.03, h.z);
  r.hips.rotation.set(-0.12 - fast * 0.3, s * 0.16, s * 0.09);
  r.chest.rotation.set(-0.24 - fast * 0.15 + sin(p * 0.5) * 0.06 + act * 0.2, -s * 0.22, q * 0.16 - s * 0.06);
  r.head.rotation.set(0.22 + fast * 0.3, q * 0.35, q * 0.4 + sin(p * 0.5 + 1) * 0.12);
  r.legLU.rotation.set(s * (0.5 + fast * 0.45) + 0.16, 0, 0); r.legRU.rotation.set(-s * (0.36 + fast * 0.6) + 0.16, 0, 0);
  r.legLL.rotation.x = -0.18 - max(0, cos(p + 2.8)) * (0.6 + fast); r.legRL.rotation.x = -0.18 - max(0, -cos(p + 2.8)) * (0.4 + fast * 1.2);
  r.footL.rotation.x = 0.08; r.footR.rotation.x = 0.08 + s * 0.15;
  r.armLU.rotation.set(1.25 + q * 0.3 + s * 0.14 + act * 1.5 + fall * 1.2, 0.1, 0.02); r.armRU.rotation.set(1.05 - q * 0.45 - s * 0.14 + act * 1.5 + fall * 1.5, -0.1, -0.02);
  r.armLL.rotation.set(0.35 + sin(p * 0.7) * 0.18 - act * 0.3, 0, 0); r.armRL.rotation.set(0.5 + cos(p * 0.7) * 0.18 - act * 0.3, 0, 0);
  r.handL.rotation.x = -0.4; r.handR.rotation.x = -0.5;
  if (fall) r.legLU.rotation.x += fall * 0.6;
}
