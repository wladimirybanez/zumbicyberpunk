/** Mede quadros por orientacao, para comparar paisagem e retrato no aparelho real. */
export class FrameStats {
  private readonly buckets = new Uint32Array(201); // histograma de 0 a 200 ms
  frames = 0;
  seconds = 0;

  add(ms: number): void {
    if (!(ms > 0) || ms > 1000) return; // aba em segundo plano nao conta
    this.frames++;
    this.seconds += ms / 1000;
    this.buckets[Math.min(200, Math.round(ms))]++;
  }
  get fps(): number { return this.seconds > 0 ? this.frames / this.seconds : 0; }

  /** FPS do 1% de quadros mais lentos: revela os engasgos que a media esconde. */
  get lowFps(): number {
    let left = Math.max(1, Math.floor(this.frames * 0.01));
    for (let ms = 200; ms > 0; ms--) {
      left -= this.buckets[ms];
      if (left <= 0) return Math.min(this.fps, 1000 / ms);
    }
    return 0;
  }
}
