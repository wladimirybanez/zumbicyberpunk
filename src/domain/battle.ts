import { BOSSES, CONFIG as C, WEAPONS, levelSpec, type BossKind, type Weapon } from '../config';
import { type Spot, formation, halfWidth } from './formation';
import { seeded } from './rng';

export type ZombieKind = 'walker' | 'runner' | 'brute' | 'boss';
export interface Zombie { kind: ZombieKind; x: number; z: number; hp: number; max: number; speed: number; radius: number; aim: number; flash: number; seed: number; bite: number; boss?: BossState }
export interface BossState { kind: BossKind; clock: number; goal: number; open: boolean; act: number; leap: number }
/** Faixa vermelha no chao: quando `t` chega a `warn`, acerta quem estiver dentro. */
export interface Hazard { x: number; half: number; t: number; warn: number; from: Zombie }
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
  | { type: 'arena' } | { type: 'bite' } | { type: 'warn' } | { type: 'strike'; x: number; half: number } | { type: 'summon'; x: number; z: number } | { type: 'bossDown'; left: number } | { type: 'win' } | { type: 'lose' };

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
  bosses: Zombie[] = [];
  hazards: Hazard[] = [];
  private reinforcements: Zombie[] = []; // chamados pela Matriarca; entram depois que a lista foi percorrida
  private nextBrute: number;
  spots: Spot[] = formation(1);
  zombies: Zombie[] = [];
  gates: Gate[] = [];
  crates: Crate[] = [];
  bullets: Bullet[] = [];
  events: BattleEvent[] = [];
  private readonly rnd: () => number;
  private cooldown = 0.3;
  private nextGate = 30;
  private gateCount = 0;
  private nextCrate = 40;
  private nextZombie = 26;
  private readonly choiceAt: number[];
  private readonly choiceSpots: readonly number[];
  private pair = 1;

  constructor(readonly level: number, seed = level * 7919) {
    this.spec = levelSpec(level);
    this.rnd = seeded(seed);
    this.setCount(this.spec.startCount);
    this.nextBrute = this.spec.bruteEvery * 1.3;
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
    this.moveHazards(dt);
    if (this.phase === 'run' && this.distance >= this.spec.length) this.enterArena();
    if (this.count <= 0) { this.phase = 'lost'; this.events.push({ type: 'lose' }); }
    else if (this.phase === 'arena' && !this.bosses.length && this.zombies.length === 0) { this.phase = 'won'; this.events.push({ type: 'win' }); }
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
      if (!nearChoice(this.nextGate, 9)) this.gates.push({ ...(this.rnd() < this.spec.redGates ? { op: '-' as const, value: 2 } : { op: '+' as const, value: 1 }), x: C.gateX, z: z(this.nextGate), half: C.gateHalf, pair: 0, used: false });
    for (; this.nextCrate <= Math.min(seen, end - 8); this.nextCrate += C.crateSpacing) {
      const d = nearChoice(this.nextCrate, 9) ? this.nextCrate + 12 : this.nextCrate;
      const hp = Math.round(this.spec.crateHp * (1 + (d / end) * (this.spec.crateGrowth - 1) * 2));
      this.crates.push({ x: C.crateX, z: z(d), hp, max: hp, flash: 0 });
    }
    for (; this.nextBrute <= Math.min(seen, end - 20); this.nextBrute += this.spec.bruteEvery) this.addZombie('brute', z(this.nextBrute));
    while (this.nextZombie <= Math.min(seen, end - 4)) {
      const t = this.nextZombie / end, ramp = Math.min(1, 0.1 + this.nextZombie / 190), wave = 0.45 + 0.55 * Math.max(0, Math.sin(this.nextZombie * 0.1)); // a horda vem em pulsos
      this.nextZombie += 1 / (this.spec.density * (1 + t * (this.spec.densityGrowth - 1)) * wave * ramp);
      if (this.zombies.length < C.maxZombies) this.addZombie(this.rnd() < this.spec.runners ? 'runner' : 'walker', z(this.nextZombie));
    }
  }

  private addZombie(kind: ZombieKind, z: number, list = this.zombies): Zombie {
    const r = this.rnd, s = this.spec;
    const m = { walker: [1, 1, 0.42], runner: [0.6, 2.1, 0.36], brute: [9, 0.7, 0.7], boss: [1, 1, 1] }[kind];
    const hp = s.zombieHp * m[0] * (1 + this.progress * s.hpGrowth); // a horda engrossa junto com o esquadrao
    const o: Zombie = {
      kind, z, hp, max: hp, radius: m[2], speed: s.zombieSpeed * m[1] * (0.85 + r() * 0.3),
      x: (r() - 0.5) * 2 * C.hordeHalf, aim: (r() - 0.5) * 1.8, flash: 0, seed: r(), bite: 0,
    };
    list.push(o);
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
    this.spec.bosses.forEach((kind, i, all) => {
      const o = this.addZombie('boss', 0), b = BOSSES[kind];
      o.z = b.from - i * 4; o.x = all.length > 1 ? (i ? 2.4 : -2.4) : 0; o.radius = b.radius; o.speed = b.speed;
      o.hp = o.max = this.spec.bossHp * b.hp * (all.length > 1 ? 0.62 : 1);
      o.boss = { kind, clock: -1.2 - i * 1.3, goal: o.x, open: kind !== 'armored', act: 0, leap: 0 };
      this.bosses.push(o);
    });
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
      best.hp -= best.boss && !best.boss.open ? b.damage * 0.08 : b.damage; best.flash = best.boss && !best.boss.open ? 0.15 : 1; b.last = best;
      this.events.push({ type: 'hit', x: b.x, z: best.z + best.radius, crate: false });
      return b.pierce-- > 0;
    });
    this.zombies = this.zombies.filter((o) => {
      if (o.hp > 0) return true;
      this.kills++;
      this.events.push({ type: 'kill', zombie: o });
      if (o.boss) { this.bosses = this.bosses.filter((k) => k !== o); this.hazards = this.hazards.filter((h) => h.from !== o); this.events.push({ type: 'bossDown', left: this.bosses.length }); }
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
        this.lose(3);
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
      if (o.z > -22) { // de perto, vai atras do esquadrao
        const dx = this.x + o.aim * Math.min(1, half) - o.x, pull = (o.kind === 'runner' ? 5 : o.kind === 'brute' ? 2 : 3.4) * dt;
        o.x += Math.max(-pull, Math.min(pull, dx));
      }
      if (o.z > -0.35 && o.z < 1.6 && Math.abs(o.x - this.x) < half + o.radius) { bitten += o.kind === 'brute' ? 5 : 1; return false; }
      return o.z < 4;
    });
    if (this.reinforcements.length) { this.zombies.push(...this.reinforcements); this.reinforcements = []; }
    if (bitten) this.lose(bitten);
  }

  private hazard(from: Zombie, x: number, half: number, warn: number): void {
    const edge = C.laneHalfWidth - half * 0.5;
    this.hazards.push({ x: Math.max(-edge, Math.min(edge, x)), half, t: 0, warn, from });
    this.events.push({ type: 'warn' });
  }

  private moveHazards(dt: number): void {
    this.hazards = this.hazards.filter((h) => {
      h.t += dt;
      if (h.t < h.warn) return true;
      this.events.push({ type: 'strike', x: h.x, half: h.half });
      let inside = 0;
      for (let i = 0; i < this.spots.length; i++) if (Math.abs(this.spotX(i) - h.x) < h.half) inside++;
      if (inside) this.lose(Math.max(1, Math.ceil((inside / this.spots.length) * this.count * 0.65)));
      return false;
    });
  }

  private moveBoss(o: Zombie, dt: number): boolean {
    const b = o.boss!, s = BOSSES[b.kind], rage = o.hp < o.max * 0.4 ? 1.35 : 1; // ferido, acelera
    b.clock += dt * rage;
    b.act = Math.max(0, b.act - dt * 1.6);
    const attack = b.clock >= s.every;
    if (attack) { b.clock = 0; b.act = 1; }
    let home = this.x, pull = 1.3;
    if (b.kind === 'butcher') {
      if (attack) this.hazard(o, this.x, 1.35, 0.95 / rage);
    } else if (b.kind === 'alpha') {
      if (b.leap > 0) { // salto: cai perto do esquadrao e volta
        b.leap -= dt;
        o.z += (b.leap > 0.55 ? 42 : -26) * dt;
        o.z = Math.min(o.z, -3.2);
      } else if (attack) { this.hazard(o, this.x, 1.15, 0.72); b.leap = 1.15; b.goal = this.x; }
      else if (this.rnd() < dt * 1.5) b.goal = (this.rnd() - 0.5) * 7.6;
      home = b.goal; pull = 8.5;
    } else if (b.kind === 'matriarch') {
      if (attack) {
        const n = Math.min(10, 4 + this.level);
        for (let i = 0; i < n && this.zombies.length < C.maxZombies; i++) { const z = this.addZombie(i % 3 ? 'runner' : 'walker', o.z + 2 + this.rnd() * 3, this.reinforcements); z.x = Math.max(-4.2, Math.min(4.2, o.x + (this.rnd() - 0.5) * 7)); }
        this.events.push({ type: 'summon', x: o.x, z: o.z });
        this.hazard(o, this.x < 0 ? -2.6 : 2.6, 1.9, 1.25);
      }
      home = Math.sin(this.distance + o.z) * 1.5; pull = 0.8;
    } else { // blindado: fechado quase nao sente; abre depois de cada pancada
      b.open = b.clock < 1.75 && b.clock >= 0;
      if (attack) this.hazard(o, this.x > 0 ? 2.35 : -2.35, 2.3, 1.05 / rage);
    }
    o.x += Math.max(-pull * dt, Math.min(pull * dt, home - o.x));
    if (o.z < C.bossReach) { if (b.leap <= 0) o.z += o.speed * rage * dt; return true; }
    o.bite += dt;
    if (o.bite >= C.bossContactTime) {
      o.bite = 0;
      this.events.push({ type: 'bite' });
      this.lose(C.bossBite + Math.floor(this.count * 0.2));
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
