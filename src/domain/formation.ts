const ROWS = [2, 3, 4, 5, 6, 7, 8];
export interface Spot { x: number; z: number }

/** Lugar 0 e o da heroina, na ponta. Os aliados abrem em cunha atras dela. */
export function formation(count: number): Spot[] {
  const out: Spot[] = [{ x: 0, z: 0 }];
  let left = count - 1;
  for (let r = 0; left > 0; r++) {
    const n = Math.min(left, ROWS[Math.min(r, ROWS.length - 1)]);
    const gap = Math.min(0.82, 4.4 / ROWS[Math.min(r, ROWS.length - 1)]);
    for (let i = 0; i < n; i++) out.push({ x: (i - (n - 1) / 2) * gap + (n === 1 ? 0.45 : 0), z: 0.78 * (r + 1) });
    left -= n;
  }
  return out;
}
export const halfWidth = (spots: Spot[]): number => spots.reduce((m, s) => Math.max(m, Math.abs(s.x)), 0) + 0.35;
