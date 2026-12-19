import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

export const BONES = ['hips', 'chest', 'head', 'pony', 'armLU', 'armLL', 'handL', 'armRU', 'armRL', 'handR', 'legLU', 'legLL', 'footL', 'legRU', 'legRL', 'footR', 'gun'] as const;
export type Bone = (typeof BONES)[number];
export interface Model { geometry: BufferGeometry; joints: Partial<Record<Bone, Vector3>>; triangles: number }

/** Le o formato compacto gerado por Tools/models/sew.py. `data` e um data: URI embutido pelo Vite. */
export function readModel(data: string, joints: Partial<Record<string, number[]>>): Model {
  const text = atob(data.slice(data.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  const head = new DataView(bytes.buffer), n = head.getUint32(0, true), m = head.getUint32(4, true);
  let at = 8;
  const take = (size: number) => { const b = bytes.buffer.slice(at, at + size); at += size; return b; };
  const q = new Int16Array(take(n * 6)), pos = new Float32Array(n * 3);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] / 8000;
  if (n % 2) at += 2;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  const ng = new Int8Array(take(n * 4)), normal = new Int8Array(n * 4), glow = new Float32Array(n);
  for (let i = 0; i < n; i++) { normal[i * 4] = ng[i * 4]; normal[i * 4 + 1] = ng[i * 4 + 1]; normal[i * 4 + 2] = ng[i * 4 + 2]; glow[i] = ng[i * 4 + 3] / 127; }
  g.setAttribute('normal', new BufferAttribute(normal, 4, true));
  g.setAttribute('glow', new BufferAttribute(glow, 1)); // positivo = neon; negativo = couro brilhante
  const c = new Uint8Array(take(n * 4)), color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) color[i * 3 + k] = (c[i * 4 + k] / 255) ** 2.2;
  g.setAttribute('color', new BufferAttribute(color, 3));
  g.setAttribute('bones', new BufferAttribute(new Uint8Array(take(n * 4)), 4));
  g.setAttribute('weights', new BufferAttribute(new Uint8Array(take(n * 4)), 4, true));
  g.setIndex(new BufferAttribute(new Uint16Array(take(m * 2)), 1));
  const out: Partial<Record<Bone, Vector3>> = {};
  for (const b of BONES) if (joints[b]) out[b] = new Vector3(...(joints[b] as [number, number, number]));
  return { geometry: g, joints: out, triangles: m / 3 };
}
