/** Numeros ajustaveis da jogabilidade. Distancias em metros, tempos em segundos. */
export const CONFIG = {
  laneHalfWidth: 4.7, // metade da ponte em que se joga
  follow: 22,
  dragSpan: 0.72,
  runSpeed: 8,
  sight: 72, // distancia em que as coisas aparecem
  // faixas: +1 a esquerda, horda no meio, carga a direita
  gateX: -3.45, gateHalf: 1.2, gateSpacing: 6.5, gateGroup: 5, gateGap: 24, // cinco portoes seguidos, depois uma pausa
  crateX: 3.4, crateHalf: 1.15, crateSpacing: 46,
  hordeHalf: 2.1,
  bulletSpeed: 62, range: 42, maxBullets: 620,
  maxZombies: 130, maxVisibleSquad: 30,
  bossReach: -2.1, bossContactTime: 1.1, bossBite: 4,
} as const;

export interface Weapon { name: string; damage: number; rate: number; pellets: number; pierce: number; color: number }
/** Cada carga destruida sobe um nivel, para o esquadrao inteiro. Depois do ultimo: +20% de dano. */
export const WEAPONS: Weapon[] = [
  { name: 'Fuzil neon', damage: 1, rate: 6.5, pellets: 1, pierce: 0, color: 0x2be8f0 },
  { name: 'Fuzil de pulso', damage: 1.5, rate: 7, pellets: 1, pierce: 0, color: 0x5cf0ff },
  { name: 'Cano duplo', damage: 1.5, rate: 7, pellets: 2, pierce: 0, color: 0xc77dff },
  { name: 'Leque de arco', damage: 1.7, rate: 7.5, pellets: 3, pierce: 0, color: 0xd94dff },
  { name: 'Lança-prisma', damage: 2.4, rate: 8, pellets: 3, pierce: 1, color: 0xff7bf2 },
];

export type BossKind = 'butcher' | 'alpha' | 'matriarch' | 'armored';
export interface BossSpec { name: string; tip: string; hp: number; speed: number; from: number; radius: number; scale: number; every: number }
/** Um chefe por fase, nesta ordem. Da fase 5 em diante eles vem em dupla. */
export const BOSS_ORDER: BossKind[] = ['butcher', 'alpha', 'matriarch', 'armored'];
export const BOSSES: Record<BossKind, BossSpec> = {
  butcher: { name: 'O Açougueiro', tip: 'Saia da faixa vermelha antes do golpe.', hp: 1, speed: 1.35, from: -40, radius: 1.25, scale: 3.1, every: 2.5 },
  alpha: { name: 'O Alfa', tip: 'Ele troca de lado e salta. Siga-o com a mira.', hp: 0.95, speed: 1.1, from: -34, radius: 0.95, scale: 2.6, every: 2.3 },
  matriarch: { name: 'A Matriarca', tip: 'Ela chama reforços sem parar. Derrube-a rápido.', hp: 1.05, speed: 0.75, from: -36, radius: 1.1, scale: 2.8, every: 3 },
  armored: { name: 'O Blindado', tip: 'Só sente dano quando o núcleo do peito acende.', hp: 0.72, speed: 1.25, from: -40, radius: 1.35, scale: 2.9, every: 2.9 },
};

/** Pressao do meio para o fim da fase. Calibrada com `npm run balance`. */
export const LATE = { hp: 4.2, hpN: 0.25, crate: 5.5, boss: 9000, bossN: 0.5, dens: 0.02, hit: 0.05 };

export function levelSpec(level: number) {
  const n = level - 1, first = BOSS_ORDER[n % 4];
  return {
    length: Math.min(620, 380 + n * 34), // m ate a arena
    startCount: Math.min(5, 1 + Math.floor(level / 2)),
    zombieHp: 2 * (1 + n * LATE.hit),
    zombieSpeed: 2.5 * Math.min(1.7, 1 + n * 0.035),
    density: level === 1 ? 0.62 : Math.min(1.8, 0.68 + n * LATE.dens), // zumbis por metro no inicio
    hpGrowth: LATE.hp + n * LATE.hpN,
    densityGrowth: 3.4, // quantas vezes mais densa no fim da fase
    runners: Math.min(0.4, 0.1 + n * 0.035),
    bruteEvery: level === 1 ? 150 : Math.max(60, 115 - n * 7), // m entre brutamontes
    redGates: Math.min(0.4, 0.06 + n * 0.05), // chance de um +1 virar -2
    crateHp: 34 * (1 + n * 0.2), crateGrowth: LATE.crate,
    finalHorde: Math.min(110, 36 + n * 11),
    bossHp: LATE.boss * (1 + n * LATE.bossN),
    bosses: level < 5 ? [first] : [first, BOSS_ORDER[(n + 1 + (Math.floor(n / 4) % 3)) % 4]],
    choices: level === 1 ? 1 : 2, // linhas "escolha um"
  };
}
