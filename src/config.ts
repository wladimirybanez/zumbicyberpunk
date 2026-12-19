/** Numeros ajustaveis da jogabilidade. Distancias em metros, tempos em segundos. */
export const CONFIG = {
  laneHalfWidth: 4.7, // metade da ponte em que se joga
  follow: 18,
  dragSpan: 0.8,
  runSpeed: 4.2,
  sight: 62, // distancia em que as coisas aparecem
  // faixas: +1 a esquerda, horda no meio, carga a direita
  gateX: -3.45, gateHalf: 1.2, gateSpacing: 5, gateGroup: 5, gateGap: 17, // cinco +1 seguidos, depois uma pausa
  crateX: 3.4, crateHalf: 1.15, crateSpacing: 34,
  hordeHalf: 1.9,
  bulletSpeed: 42, range: 34, maxBullets: 420,
  maxZombies: 130, maxVisibleSquad: 36,
  bossContactTime: 1.5, bossBite: 3,
} as const;

export interface Weapon { name: string; damage: number; rate: number; pellets: number; pierce: number; color: number }
/** Cada carga destruida sobe um nivel, para o esquadrao inteiro. Depois do ultimo: +20% de dano. */
export const WEAPONS: Weapon[] = [
  { name: 'Fuzil neon', damage: 1, rate: 4.5, pellets: 1, pierce: 0, color: 0x2be8f0 },
  { name: 'Fuzil de pulso', damage: 1.5, rate: 5, pellets: 1, pierce: 0, color: 0x5cf0ff },
  { name: 'Cano duplo', damage: 1.5, rate: 5, pellets: 2, pierce: 0, color: 0xc77dff },
  { name: 'Leque de arco', damage: 1.7, rate: 5.5, pellets: 3, pierce: 0, color: 0xd94dff },
  { name: 'Lança-prisma', damage: 2.4, rate: 6, pellets: 3, pierce: 1, color: 0xff7bf2 },
];

export function levelSpec(level: number) {
  const n = level - 1;
  return {
    length: Math.min(330, 190 + n * 22), // m ate a arena
    startCount: Math.min(6, 1 + Math.floor(level / 2)),
    zombieHp: 2 * (1 + n * 0.12),
    zombieSpeed: 1.5 * Math.min(1.6, 1 + n * 0.05),
    density: level === 1 ? 0.5 : Math.min(2.6, 0.7 + n * 0.115), // zumbis por metro no inicio
    densityGrowth: 3, // quantas vezes mais densa no fim da fase
    runners: level < 3 ? 0 : Math.min(0.35, 0.1 + (level - 3) * 0.05),
    crateHp: 22 * (1 + n * 0.25), crateGrowth: 2.1,
    finalHorde: Math.min(115, 40 + n * 14),
    bossHp: 750 * (1 + n * 0.75),
    choices: level === 1 ? 1 : 2, // linhas "escolha um"
  };
}
