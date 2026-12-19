import { beforeAll, expect, it } from 'vitest';
import { DragInput } from '../src/player/DragInput';

beforeAll(() => { (globalThis as Record<string, unknown>).addEventListener = () => {}; });
const ev = (type: string, pointerId: number, clientX: number) =>
  Object.assign(new Event(type), { pointerId, clientX, pointerType: 'touch', button: 0 });

it('segundo dedo nao causa salto', () => {
  const s = new EventTarget() as unknown as HTMLElement, d = new DragInput(s);
  s.dispatchEvent(ev('pointerdown', 1, 100));
  s.dispatchEvent(ev('pointermove', 1, 130));
  s.dispatchEvent(ev('pointerdown', 2, 700));
  s.dispatchEvent(ev('pointermove', 2, 900));
  s.dispatchEvent(ev('pointermove', 1, 140));
  expect(d.takePixels()).toBe(40);
  s.dispatchEvent(ev('pointerup', 1, 140));
  s.dispatchEvent(ev('pointerdown', 3, 600)); // novo toque longe: relativo, nao pula
  expect(d.takePixels()).toBe(0);
});
