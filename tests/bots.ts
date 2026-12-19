import { Battle } from '../src/domain/battle';
import { CONFIG as C } from '../src/config';
import { LaneMotion } from '../src/domain/laneMotion';

export type Bot = (b: Battle, t: number) => number; // devolve o x desejado

const threat = (b: Battle, near: number) => {
  let sum = 0, n = 0;
  for (const z of b.zombies) if (z.z > -near) { sum += z.x; n++; }
  return { n, x: n ? sum / n : 0 };
};
const choice = (b: Battle, good: boolean) => b.gates.find((g) => g.pair && !g.used && g.z > -13 && (g.op === '×') === good);

/** Alterna entre as tres faixas conforme o perigo. `calm` = quantos zumbis perto ele tolera. */
export const player = (calm: number, good = true): Bot => (b) => {
  const g = choice(b, good);
  if (g) return g.x * 0.8;
  const t = threat(b, 13), tolerance = calm + b.count * 0.35;
  if (b.phase === 'arena') return t.n ? t.x : b.boss ? b.boss.x : 0;
  if (t.n > tolerance) return t.x;
  const c = b.crates.find((k) => k.z > -26 && k.z < -2.5);
  const dps = b.count * b.weapon.damage * b.weapon.pellets * b.weapon.rate * 0.7;
  if (c && c.hp / dps < (-c.z - 1.5) / C.runSpeed) return c.x - 0.3;
  if (b.gates.some((k) => k.op === '+' && !k.used && k.z > -9 && k.z < 0)) return C.gateX + 0.3;
  return t.n ? t.x : 0;
};
export const still: Bot = () => 0;
export const onlyGates: Bot = () => C.gateX;

export function play(level: number, bot: Bot, seed: number, reaction = 0.25) {
  const b = new Battle(level, seed), lane = new LaneMotion(b.limit, C.follow);
  let want = 0, think = 0, t = 0, pos = 0;
  for (; t < 240 && (b.phase === 'run' || b.phase === 'arena'); t += 1 / 60) {
    think -= 1 / 60;
    if (think <= 0) { want = bot(b, t); think = reaction; }
    const d = Math.max(-9 / 60, Math.min(9 / 60, want - pos)); // dedo humano: ate 9 m/s
    pos = Math.max(-b.limit, Math.min(b.limit, pos + d));
    lane.move(d); lane.update(1 / 60);
    b.x = lane.x;
    b.step(1 / 60);
    b.events.length = 0;
  }
  return { won: b.phase === 'won', time: t, count: b.count, weapon: b.weaponLevel, kills: b.kills, d: b.distance };
}
