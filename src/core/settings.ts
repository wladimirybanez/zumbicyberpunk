export type Quality = 'baixa' | 'media' | 'alta';
export interface Settings { sensitivity: number; inverted: boolean; quality: Quality; shake: boolean; music: number; sfx: number }

const KEY = 'deadrun.settings.v1', PROGRESS = 'deadrun.progress.v1';
const DEFAULTS: Settings = { sensitivity: 1, inverted: false, quality: 'media', shake: true, music: 0.6, sfx: 0.8 };

function read(key: string): Record<string, unknown> {
  try { const v = JSON.parse(localStorage.getItem(key) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* navegador sem armazenamento */ }
}
const range = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);

/** Dado ausente, bloqueado ou corrompido nunca impede o jogo de abrir. */
export function loadSettings(): Settings {
  const s = read(KEY);
  return {
    sensitivity: range(s.sensitivity, 0.5, 2, DEFAULTS.sensitivity), inverted: s.inverted === true, shake: s.shake !== false,
    quality: s.quality === 'baixa' || s.quality === 'alta' ? s.quality : DEFAULTS.quality,
    music: range(s.music, 0, 1, DEFAULTS.music), sfx: range(s.sfx, 0, 1, DEFAULTS.sfx),
  };
}
export const saveSettings = (s: Settings): void => write(KEY, s);
export const loadUnlocked = (): number => Math.floor(range(read(PROGRESS).level, 1, 999, 1));
export const saveUnlocked = (level: number): void => write(PROGRESS, { level });
