import { it } from 'vitest';
import { type Bot, onlyGates, play, player, still } from './bots';

// Relatorio de dificuldade:  npm run balance
it('tabela', () => {
  const R = 40, bots: [string, Bot, number][] = [['craque', player(3), 0.12], ['medio', player(4), 0.4], ['lento', player(7), 0.75], ['erra escolha', player(2, false), 0.35], ['so +1', onlyGates, 1], ['parado', still, 1]];
  for (let l = 1; l <= 8; l++)
    console.log(`fase ${l} | ` + bots.map(([n, b, r]) => {
      const x = Array.from({ length: R }, (_, i) => play(l, b, 1000 + i, r)), w = x.filter((k) => k.won), m = (f: (k: typeof x[0]) => number, a = x) => a.length ? a.reduce((s, k) => s + f(k), 0) / a.length : 0;
      return `${n} ${Math.round((100 * w.length) / R)}% (${Math.round(m((k) => k.count, w))}p arma${m((k) => k.weapon).toFixed(1)} ${Math.round(m((k) => k.time))}s)`;
    }).join(' | '));
}, 200000);
