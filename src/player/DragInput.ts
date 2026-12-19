/** Um dedo controla; os outros sao ignorados. Setas e A/D funcionam no computador. */
export class DragInput {
  private pointer: number | null = null;
  private lastX = 0;
  private pixels = 0;
  private readonly keys = new Set<string>();

  constructor(surface: HTMLElement) {
    surface.addEventListener('pointerdown', (e) => {
      if (this.pointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.pointer = e.pointerId;
      this.lastX = e.clientX;
      try { surface.setPointerCapture(e.pointerId); } catch { /* ponteiro ja encerrado */ }
    });
    surface.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      this.pixels += e.clientX - this.lastX;
      this.lastX = e.clientX;
    });
    const end = (e: PointerEvent) => { if (e.pointerId === this.pointer) this.pointer = null; };
    surface.addEventListener('pointerup', end);
    surface.addEventListener('pointercancel', end);
    surface.addEventListener('lostpointercapture', end);
    addEventListener('keydown', (e) => this.keys.add(e.code));
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.clear());
  }

  takePixels(): number { const p = this.pixels; this.pixels = 0; return p; }
  get axis(): number {
    const on = (...c: string[]) => (c.some((k) => this.keys.has(k)) ? 1 : 0);
    return on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA');
  }
  clear(): void { this.pointer = null; this.pixels = 0; this.keys.clear(); }
}
