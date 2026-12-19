/**
 * Regra do movimento lateral. Sem Three.js e sem tela, para ser testada sozinha.
 * O arrasto e RELATIVO: o grupo anda o quanto o dedo andou, nunca pula ate o dedo.
 */
export class LaneMotion {
  x = 0;
  velocity = 0;
  private target = 0;

  constructor(private readonly limit: number, private readonly follow: number) {}

  /** Desloca o alvo em metros. O limite vale para o alvo: ao voltar da borda, a resposta e imediata. */
  move(meters: number): void {
    if (!Number.isFinite(meters)) return;
    this.target = Math.max(-this.limit, Math.min(this.limit, this.target + meters));
  }

  /** Aproximacao exponencial: da o mesmo resultado a 30 ou 60 quadros por segundo. */
  update(dt: number): void {
    if (dt <= 0) return;
    const before = this.x;
    this.x += (this.target - this.x) * (1 - Math.exp(-this.follow * dt));
    this.velocity = (this.x - before) / dt;
  }

  reset(): void {
    this.x = this.target = this.velocity = 0;
  }
}

/** Converte pixels arrastados em metros na pista. */
export function dragToMeters(
  pixels: number, viewWidth: number, viewHeight: number,
  trackWidth: number, dragSpan: number, sensitivity: number, inverted: boolean,
): number {
  const reference = Math.max(1, Math.min(viewWidth, viewHeight)) * dragSpan;
  return (pixels / reference) * trackWidth * sensitivity * (inverted ? -1 : 1);
}
