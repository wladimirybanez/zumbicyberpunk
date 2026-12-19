import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { CONFIG, levelSpec } from '../src/config';
import { Battle, type Gate } from '../src/domain/battle';
import { runPose } from '../src/domain/cameraPose';
import { formation } from '../src/domain/formation';
import { FrameStats } from '../src/domain/frameStats';
import { LaneMotion, dragToMeters } from '../src/domain/laneMotion';
import { play, player, still } from './bots';

const gate = (o: Partial<Gate>): Gate => ({ op: '+', value: 1, x: 0, z: -0.01, half: 2, pair: 0, used: false, ...o });
const quiet = () => { const b = new Battle(1); b.step(1 / 60); b.zombies = []; b.gates = []; b.crates = []; b.events = []; b.count = 1; return b; };
const run = (b: Battle, n: number) => { for (let i = 0; i < n; i++) b.step(1 / 60); };

describe('portoes', () => {
  it('+1 acrescenta exatamente uma pessoa, uma vez', () => {
    const b = quiet();
    b.gates.push(gate({}));
    run(b, 20);
    expect(b.count).toBe(2);
  });
  it('num par, so um lado vale, ate na linha do meio', () => {
    for (const x of [-4, -0.001, 0, 0.001, 4]) {
      const b = quiet();
      b.count = 6; b.x = x;
      b.gates.push(gate({ op: '×', value: 2, x: -2.35, half: 2.35, pair: 1 }), gate({ op: '-', value: 2, x: 2.35, half: 2.35, pair: 1 }));
      run(b, 20);
      expect(b.count).toBe(x < 0 ? 12 : 4);
    }
  });
  it('portao negativo nunca elimina a heroina', () => {
    const b = quiet();
    b.gates.push(gate({ op: '-', value: 9 }));
    run(b, 20);
    expect(b.count).toBe(1);
    expect(b.phase).toBe('run');
  });
  it('+1 nunca fica embaixo de um par "escolha um"', () => {
    for (let l = 1; l <= 10; l++) {
      const b = new Battle(l);
      for (let i = 0; i < 60 * 90 && b.phase === 'run'; i++) {
        b.count = 5; b.zombies = []; b.crates = []; b.step(1 / 60);
        for (const p of b.gates.filter((g) => g.pair)) for (const s of b.gates.filter((g) => !g.pair)) expect(Math.abs(p.z - s.z)).toBeGreaterThan(3);
      }
    }
  });
});

describe('combate', () => {
  const foe = (x: number, z: number, hp = 1) => ({ kind: 'walker' as const, x, z, hp, max: hp, speed: 0, radius: 0.42, aim: 0, flash: 0, seed: 0.5, bite: 0 });
  it('um contato custa uma pessoa e o zumbi some', () => {
    const b = quiet();
    b.count = 3; b.zombies = [foe(0, -0.2, 99)];
    run(b, 12);
    expect(b.count).toBe(2);
    expect(b.zombies.filter((z) => z.hp > 50)).toHaveLength(0);
  });
  it('tiro acerta o da frente primeiro e so na propria faixa', () => {
    const b = quiet(), back = foe(0, -20, 50), front = foe(0, -10, 50), side = foe(3.5, -10, 50);
    b.zombies = [back, front, side];
    run(b, 30);
    expect(front.hp).toBeLessThan(50);
    expect(back.hp).toBe(50);
    expect(side.hp).toBe(50);
  });
  it('destruir a carga sobe a arma; deixar passar nao', () => {
    const b = quiet();
    b.crates = [{ x: 0, z: -12, hp: 2, max: 2, flash: 0 }, { x: 4, z: -12, hp: 2, max: 2, flash: 0 }];
    run(b, 60 * 6);
    expect(b.weaponLevel).toBe(1);
    expect(b.crates.filter((c) => c.max === 2)).toHaveLength(0);
  });
  it('mesma semente, mesma partida', () => {
    expect(play(3, player(4), 5)).toEqual(play(3, player(4), 5));
  });
});

describe('dificuldade', () => {
  const rate = (l: number, bot = player(4)) => { let w = 0; for (let s = 0; s < 15; s++) w += play(l, bot, s + 1, 0.4).won ? 1 : 0; return w / 15; };
  it('fase 1 e vencivel; ficar parado perde; fase 7 e mais dura', () => {
    expect(rate(1)).toBeGreaterThan(0.6);
    expect(rate(1, still)).toBeLessThan(0.2);
    expect(rate(7)).toBeLessThan(rate(1));
  }, 60000);
  it('cada fase tem mais zumbis, vida e chefe mais forte', () => {
    for (let l = 1; l < 8; l++) {
      const a = levelSpec(l), b = levelSpec(l + 1);
      expect(b.density).toBeGreaterThan(a.density); expect(b.zombieHp).toBeGreaterThan(a.zombieHp); expect(b.bossHp).toBeGreaterThan(a.bossHp);
    }
  });
  it('nunca passa dos limites de desempenho', () => {
    const b = new Battle(30);
    for (let i = 0; i < 60 * 120; i++) { b.count = 60; b.x = Math.sin(i / 40) * 4; b.step(1 / 60); expect(b.zombies.length).toBeLessThanOrEqual(CONFIG.maxZombies + 1); expect(b.bullets.length).toBeLessThanOrEqual(CONFIG.maxBullets); b.events.length = 0; }
  });
});

describe('chefes', () => {
  const arena = (l: number) => { const b = new Battle(l); b.distance = b.spec.length; b.step(1 / 60); b.zombies = [...b.bosses]; return b; };
  it('cada uma das quatro primeiras fases tem um chefe diferente; depois vem dupla', () => {
    expect(new Set([1, 2, 3, 4].map((l) => levelSpec(l).bosses[0])).size).toBe(4);
    for (let l = 5; l <= 20; l++) { const k = levelSpec(l).bosses; expect(k).toHaveLength(2); expect(k[0]).not.toBe(k[1]); }
  });
  it('golpe anunciado acerta quem fica e poupa quem desvia', () => {
    for (const dodge of [false, true]) {
      const b = arena(1); b.count = 1; b.spots = formation(1); b.zombies = [];
      for (let i = 0; i < 600 && !b.hazards.length; i++) { b.zombies = [...b.bosses]; b.bosses[0].hp = 1e9; b.step(1 / 60); }
      expect(b.hazards).toHaveLength(1);
      if (dodge) b.x = b.hazards[0].x + 3;
      for (let i = 0; i < 70; i++) b.step(1 / 60);
      expect(b.phase).toBe(dodge ? 'arena' : 'lost');
    }
  });
  it('blindado quase nao sente com o nucleo fechado', () => {
    const b = arena(4), o = b.bosses[0]; o.z = -8; b.x = o.x; o.boss!.clock = -1; const hp = o.hp;
    for (let i = 0; i < 30; i++) b.step(1 / 60);
    expect(o.boss!.open).toBe(false); expect(hp - o.hp).toBeLessThan(hp * 0.01);
  });
  it('matriarca chama reforcos', () => {
    const b = arena(3); for (let i = 0; i < 60 * 6; i++) { b.bosses[0].hp = 1e9; b.count = 20; b.step(1 / 60); }
    expect(b.kills + b.zombies.length).toBeGreaterThan(4);
  });
});

describe('movimento e tela', () => {
  it('ninguem sai da ponte', () => {
    const b = quiet(); b.count = 40; b.spots = formation(36);
    for (const x of [-b.limit, b.limit]) { b.x = x; b.spots.forEach((_, i) => expect(Math.abs(b.spotX(i))).toBeLessThanOrEqual(CONFIG.laneHalfWidth)); }
  });
  it('lugares da formacao nao se sobrepoem', () => {
    const f = formation(36);
    f.forEach((a, i) => f.slice(i + 1).forEach((c) => expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(0.5)));
  });
  it('limite, quadros por segundo e arrasto', () => {
    const a = new LaneMotion(4, 18), c = new LaneMotion(4, 18);
    a.move(99); c.move(99); a.move(NaN);
    for (let i = 0; i < 6; i++) a.update(1 / 30);
    for (let i = 0; i < 12; i++) c.update(1 / 60);
    expect(a.x).toBeCloseTo(c.x, 6); expect(a.x).toBeLessThanOrEqual(4);
    expect(dragToMeters(100, 390, 844, 9, 0.8, 1, false)).toBeCloseTo(dragToMeters(100, 844, 390, 9, 0.8, 1, false));
  });
  it.each([9 / 20, 9 / 16, 16 / 9, 20 / 9])('formato %f mostra a heroina nas bordas e a ponte inteira a 12 m', (aspect) => {
    const p = runPose(aspect), cam = new PerspectiveCamera(p.fov, aspect, 0.1, 300);
    for (const x of [-4.3, 0, 4.3]) {
      cam.position.set(x * p.followX, p.height, p.back); cam.lookAt(x * p.followX, 0.8, -p.lookAhead); cam.updateMatrixWorld();
      const pts = [new Vector3(x - 0.4, 0, 0), new Vector3(x + 0.4, 2.3, 0)];
      if (!x) pts.push(new Vector3(-4.7, 0, -12), new Vector3(4.7, 0, -12));
      for (const v of pts) { v.project(cam); expect(Math.abs(v.x)).toBeLessThan(1); expect(Math.abs(v.y)).toBeLessThan(1); }
    }
  });
  it('medidor separa media e engasgo', () => {
    const s = new FrameStats();
    for (let i = 0; i < 990; i++) s.add(16);
    for (let i = 0; i < 10; i++) s.add(100);
    expect(s.fps).toBeGreaterThan(55); expect(s.lowFps).toBeCloseTo(10, 0);
  });
});
