import { CONFIG as C, WEAPONS, levelSpec, type Weapon } from '../config';
import { type Spot, formation, halfWidth } from './formation';
import { seeded } from './rng';

export type ZombieKind = 'walker' | 'runner' | 'boss';
export interface Zombie { kind: ZombieKind; x: number; z: number; hp: number; max: number; speed: number; radius: number; aim: number; flash: number; seed: number; bite: number }
export interface Gate { op: '+' | '-' | '×'; value: number; x: number; z: number; half: number; pair: number; used: boolean }
export interface Crate { x: number; z: number; hp: number; max: number; flash: number }
export interface Bullet { x: number; z: number; vx: number; damage: number; pierce: number; travelled: number; last: Zombie | null }

export type BattleEvent =
  | { type: 'shot' }
  | { type: 'hit'; x: number; z: number; crate: boolean }
  | { type: 'kill'; zombie: Zombie }
  | { type: 'gate'; gate: Gate; before: number; after: number }
  | { type: 'crate'; x: number; z: number; weapon: string }
  | { type: 'crush'; x: number; z: number }
  | { type: 'lost'; spots: { x: number; z: number }[] }
  | { type: 'arena' } | { type: 'bite' } | { type: 'win' } | { type: 'lose' };

/**
 * A batalha inteira em numeros, sem 3D. A heroina fica em z = 0 e tudo vem de z negativo.
 * Quem desenha e quem toca som apenas le estas listas e os eventos.
 */
export class Battle {
  readonly spec;
  x = 0;
  count = 1;
  distance = 0;
  kills = 0;
  weaponLevel = 0;
  phase: 'run' | 'arena' | 'won' | 'lost' = 'run';
  boss: Zombie | null = null;
  spots: Spot[] = formation(1);
  zombies: Zombie[] = [];
  gates: Gate[] = [];
  crates: Crate[] = [];
  bullets: Bullet[] = [];
  events: BattleEvent[] = [];
  private readonly rnd: () => number;
  private cooldown = 0.3;
  private nextGate = 24;
  private gateCount = 0;
  private nextCrate = 30;
  private nextZombie = 24;
  private readonly choiceAt: number[];
  private readonly choiceSpots: readonly number[];
  private pair = 1;

  constructor(readonly level: number, seed = level * 7919) {
    this.spec = levelSpec(level);
    this.rnd = seeded(seed);
    this.setCount(this.spec.startCount);
    const n = this.spec.choices;
    this.choiceAt = Array.from({ length: n }, (_, i) => (this.spec.length * (i + 1)) / (n + 0.6));
    this.choiceSpots = [...this.choiceAt];
  }

  get weapon(): Weapon { return WEAPONS[Math.min(this.weaponLevel, WEAPONS.length - 1)]; }
  get damageBonus(): number { return 1 + Math.max(0, this.weaponLevel - WEAPONS.length + 1) * 0.2; }
  /** Ate onde a heroina pode ir. Aliados na borda se apertam, entao ela alcanca as faixas laterais sempre. */
  get limit(): number { return C.laneHalfWidth - 0.4; }
  get progress(): number { return Math.min(1, this.distance / this.spec.length); }

  /** Posicao real do integrante i, sem sair da ponte. */
  spotX(i: number): number {
    const edge = C.laneHalfWidth - 0.3;
    return Math.max(-edge, Math.min(edge, this.x + this.spots[i].x));
  }

  step(dt: number): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    const run = this.phase === 'run' ? C.runSpeed : 0;
    this.distance += run * dt;
    if (this.phase === 'run') this.spawnAhead();
    this.shoot(dt);
    this.moveBullets(dt);
    this.moveGates(run * dt);
    this.moveCrates(run * dt, dt);
    this.moveZombies(run, dt);
    if (this.phase === 'run' && this.distance >= this.spec.length) this.enterArena();
    if (this.count <= 0) { this.phase = 'lost'; this.events.push({ type: 'lose' }); }
    else if (this.phase === 'arena' && this.zombies.length === 0) { this.phase = 'won'; this.events.push({ type: 'win' }); }
  }

  // ---------- criacao ----------
  private spawnAhead(): void {
    const seen = this.distance + C.sight, end = this.spec.length;
    const z = (d: number) => this.distance - d;
    while (this.choiceAt.length && this.choiceAt[0] <= seen) {
      const d = this.choiceAt.shift()!, half = C.laneHalfWidth / 2, flip = this.rnd() < 0.5 ? 1 : -1, pair = this.pair++;
      const good: Pick<Gate, 'op' | 'value'> = { op: '×', value: 2 };
      const bad: Pick<Gate, 'op' | 'value'> = { op: '-', value: 2 + Math.floor(this.level / 2) };
      this.gates.push({ ...good, x: flip * half, z: z(d), half, pair, used: false }, { ...bad, x: -flip * half, z: z(d), half, pair, used: false });
    }
    const nearChoice = (d: number, m: number) => this.choiceSpots.some((c) => Math.abs(c - d) < m);
    for (; this.nextGate <= Math.min(seen, end - 6); this.nextGate += ++this.gateCount % C.gateGroup ? C.gateSpacing : C.gateGap)
      if (!nearChoice(this.nextGate, 7)) this.gates.push({ op: '+', value: 1, x: C.gateX, z: z(this.nextGate), half: C.gateHalf, pair: 0, used: false });
    for (; this.nextCrate <= Math.min(seen, end - 8); this.nextCrate += C.crateSpacing) {
      const d = nearChoice(this.nextCrate, 7) ? this.nextCrate + 9 : this.nextCrate;
      const hp = Math.round(this.spec.crateHp * (1 + (d / end) * (this.spec.crateGrowth - 1) * 2));
      this.crates.push({ x: C.crateX, z: z(d), hp, max: hp, flash: 0 });
    }
    while (this.nextZombie <= Math.min(seen, end - 4)) {
      const t = this.nextZombie / end, ramp = Math.min(1, 0.22 + this.nextZombie / 110), wave = 0.45 + 0.55 * Math.max(0, Math.sin(this.nextZombie * 0.16)); // a horda vem em pulsos
      this.nextZombie += 1 / (this.spec.density * (1 + t * (this.spec.densityGrowth - 1)) * wave * ramp);
      if (this.zombies.length < C.maxZombies) this.addZombie(this.rnd() < this.spec.runners ? 'runner' : 'walker', z(this.nextZombie));
    }
  }

  private addZombie(kind: ZombieKind, z: number): Zombie {
    const r = this.rnd, s = this.spec;
    const m = { walker: [1, 1, 0.42], runner: [0.6, 2.3, 0.36], boss: [s.bossHp / s.zombieHp, 1.05, 1.15] }[kind];
    const hp = s.zombieHp * m[0];
    const o: Zombie = {
      kind, z, hp, max: hp, radius: m[2], speed: s.zombieSpeed * m[1] * (kind === 'boss' ? 1 : 0.85 + r() * 0.3),
      x: kind === 'boss' ? 0 : (r() - 0.5) * 2 * C.hordeHalf, aim: (r() - 0.5) * 1.8, flash: 0, seed: r(), bite: 0,
    };
    this.zombies.push(o);
    return o;
  }

  private enterArena(): void {
    this.phase = 'arena';
    this.events.push({ type: 'arena' });
    const n = this.spec.finalHorde;
    for (let i = 0; i < n && this.zombies.length < C.maxZombies; i++) {
      const o = this.addZombie(this.rnd() < this.spec.runners ? 'runner' : 'walker', -30 - (i / n) * 30 - this.rnd() * 2);
      o.x = (this.rnd() - 0.5) * 7.4;
    }
    this.boss = this.addZombie('boss', -44);
  }

  // ---------- tiros ----------
  private shoot(dt: number): void {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    const w = this.weapon;
    this.cooldown += 1 / w.rate;
    const shooters = this.spots.length, damage = w.damage * this.damageBonus * (this.count / shooters);
    for (let i = 0; i < shooters; i++)
      for (let p = 0; p < w.pellets && this.bullets.length < C.maxBullets; p++) {
        const o = p - (w.pellets - 1) / 2;
        this.bullets.push({ x: this.spotX(i) + o * 0.16, z: this.spots[i].z - 0.9, vx: o * (w.pellets > 2 ? 2.4 : 0.5), damage, pierce: w.pierce, travelled: 0, last: null });
      }
    this.events.push({ type: 'shot' });
  }

  private moveBullets(dt: number): void {
    const dz = C.bulletSpeed * dt;
    this.bullets = this.bullets.filter((b) => {
      const from = b.z;
      b.z -= dz; b.x += b.vx * dt; b.travelled += dz;
      if (b.travelled > C.range || Math.abs(b.x) > C.laneHalfWidth + 0.3) return false;
      for (const c of this.crates)
        if (c.hp > 0 && from >= c.z - 0.2 && b.z <= c.z + 0.75 && Math.abs(b.x - c.x) < C.crateHalf) {
          c.hp -= b.damage; c.flash = 1;
          this.events.push({ type: 'hit', x: b.x, z: c.z + 0.8, crate: true });
          return false;
        }
      let best: Zombie | null = null; // o mais proximo no caminho, nao o primeiro da lista
      for (const o of this.zombies)
        if (o.hp > 0 && o !== b.last && from >= o.z - o.radius && b.z <= o.z + o.radius && Math.abs(b.x - o.x) < o.radius + 0.1 && (!best || o.z > best.z)) best = o;
      if (!best) return true;
      best.hp -= b.damage; best.flash = 1; b.last = best;
      this.events.push({ type: 'hit', x: b.x, z: best.z + best.radius, crate: false });
      return b.pierce-- > 0;
    });
    this.zombies = this.zombies.filter((o) => {
      if (o.hp > 0) return true;
      this.kills++;
      this.events.push({ type: 'kill', zombie: o });
      return false;
    });
  }

  // ---------- portoes e cargas ----------
  private moveGates(dz: number): void {
    for (const g of this.gates) {
      const before = g.z;
      g.z += dz;
      if (g.used || before >= 0 || g.z < 0 || !this.chooses(g)) continue;
      // So o lado em que a heroina cruza conta; o par inteiro se apaga junto.
      for (const o of this.gates) if (o === g || (g.pair && o.pair === g.pair)) o.used = true;
      const was = this.count;
      const next = g.op === '+' ? was + g.value : g.op === '×' ? was * g.value : Math.max(1, was - g.value);
      if (next < was) this.lose(was - next); else this.setCount(next);
      this.events.push({ type: 'gate', gate: g, before: was, after: this.count });
    }
    this.gates = this.gates.filter((g) => g.z < 5);
  }

  /** Num par, a linha do meio separa os lados: sempre um, nunca os dois. */
  private chooses(g: Gate): boolean {
    return g.pair ? (this.x >= 0) === (g.x > 0) : Math.abs(this.x - g.x) <= g.half;
  }

  private moveCrates(dz: number, dt: number): void {
    this.crates = this.crates.filter((c) => {
      c.z += dz;
      c.flash = Math.max(0, c.flash - dt * 9);
      if (c.hp <= 0) {
        this.weaponLevel++;
        const w = this.weaponLevel < WEAPONS.length ? this.weapon.name : 'Dano +20%';
        this.events.push({ type: 'crate', x: c.x, z: c.z, weapon: w });
        return false;
      }
      if (c.z > -0.7 && c.z < 0.6 && Math.abs(this.x - c.x) < C.crateHalf + 0.25) {
        this.events.push({ type: 'crush', x: c.x, z: c.z });
        this.lose(2);
        return false;
      }
      return c.z < 6;
    });
  }

  // ---------- horda ----------
  private moveZombies(run: number, dt: number): void {
    const half = halfWidth(this.spots);
    let bitten = 0;
    this.zombies = this.zombies.filter((o) => {
      o.flash = Math.max(0, o.flash - dt * 9);
      if (o.kind === 'boss') return this.moveBoss(o, dt);
      o.z += (run + o.speed) * dt;
      if (o.z > -16) { // de perto, vai atras do esquadrao
        const dx = this.x + o.aim * Math.min(1, half) - o.x, pull = (o.kind === 'runner' ? 3.4 : 2.3) * dt;
        o.x += Math.max(-pull, Math.min(pull, dx));
      }
      if (o.z > -0.35 && o.z < 1.6 && Math.abs(o.x - this.x) < half + o.radius) { bitten++; return false; }
      return o.z < 4;
    });
    if (bitten) this.lose(bitten);
  }

  private moveBoss(o: Zombie, dt: number): boolean {
    o.x += Math.max(-1.1 * dt, Math.min(1.1 * dt, this.x - o.x));
    if (o.z < -1.7) { o.z += o.speed * dt; return true; }
    o.bite += dt;
    if (o.bite >= C.bossContactTime) {
      o.bite = 0;
      this.events.push({ type: 'bite' });
      this.lose(C.bossBite + Math.floor(this.count * 0.12));
    }
    return true;
  }

  private setCount(n: number): void {
    this.count = Math.max(0, Math.round(n));
    this.spots = formation(Math.min(Math.max(1, this.count), C.maxVisibleSquad));
  }
  /** Quem cai e sempre um aliado do fundo; a heroina e a ultima. */
  private lose(n: number): void {
    const gone = Math.min(n, this.count), visible = this.spots.length;
    const target = Math.min(Math.max(1, this.count - gone), C.maxVisibleSquad), spots = [];
    for (let i = visible - 1; i >= target; i--) spots.push({ x: this.spotX(i), z: this.spots[i].z });
    this.setCount(this.count - gone);
    this.events.push({ type: 'lost', spots });
  }
}
