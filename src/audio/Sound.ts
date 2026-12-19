type Wave = OscillatorType;

/** Todos os sons sao sintetizados aqui: nenhum arquivo, nenhuma duvida de licenca. */
export class Sound {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private music!: GainNode;
  private duck!: GainNode; // separado do volume escolhido pelo jogador
  private noise!: AudioBuffer;
  private readonly last: Record<string, number> = {};
  private timer = 0;
  private step = 0;
  private nextNote = 0;
  private intensity = 0;
  private volumes = { music: 0.6, sfx: 0.8 };

  /** So pode ser chamado a partir de um toque: regra dos navegadores. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const c = this.ctx = new AudioContext(), comp = c.createDynamicsCompressor();
        comp.connect(c.destination);
        this.sfx = c.createGain(); this.music = c.createGain(); this.duck = c.createGain();
        this.sfx.connect(comp); this.music.connect(this.duck).connect(comp);
        this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.setVolumes(this.volumes.music, this.volumes.sfx);
      }
      void this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }
  setVolumes(music: number, sfx: number): void {
    this.volumes = { music, sfx };
    if (this.ctx) { this.music.gain.value = music * 0.5; this.sfx.gain.value = sfx * 0.7; }
  }
  suspend(): void { void this.ctx?.suspend().catch(() => {}); }

  private ready(id: string, gap: number): boolean { // evita parede de som com 30 pessoas atirando
    const t = this.ctx?.currentTime ?? 0;
    if (!this.ctx || t - (this.last[id] ?? -9) < gap) return false;
    this.last[id] = t;
    return true;
  }
  private tone(wave: Wave, f0: number, f1: number, len: number, vol: number, at = 0, out: AudioNode = this.sfx): void {
    const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  private hiss(freq: number, q: number, len: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass', out: AudioNode = this.sfx): void {
    const c = this.ctx!, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, len + 0.02);
  }

  shot(squad: number): void {
    if (!this.ready('shot', 0.07)) return;
    const v = 0.94 + Math.random() * 0.12, loud = Math.min(1, 0.6 + squad / 60);
    this.tone('square', 900 * v, 170, 0.075, 0.06 * loud); this.hiss(2300 * v, 0.8, 0.05, 0.16 * loud);
    if (squad > 8) this.hiss(1500 * v, 0.6, 0.07, 0.1, 0.03);
  }
  hit(crate: boolean): void { if (this.ready('hit', 0.05)) crate ? this.tone('triangle', 620 + Math.random() * 90, 300, 0.05, 0.14) : this.hiss(650, 1.4, 0.04, 0.16); }
  kill(): void { if (!this.ready('kill', 0.07)) return; this.tone('sine', 150 + Math.random() * 40, 48, 0.14, 0.26); this.hiss(420, 1, 0.09, 0.13); }
  groan(): void { if (!this.ready('groan', 0.8)) return; const f = 72 + Math.random() * 40; this.tone('sawtooth', f, f * 0.7, 0.6, 0.05); this.tone('sawtooth', f * 1.49, f, 0.5, 0.03); }
  gate(good: boolean, big: boolean): void {
    if (!this.ctx) return;
    if (good) (big ? [523, 659, 784, 1047] : [659, 988]).forEach((f, i) => this.tone('triangle', f, f * 1.01, 0.16, 0.2, i * 0.055));
    else [233, 165].forEach((f, i) => this.tone('sawtooth', f, f * 0.8, 0.22, 0.13, i * 0.12));
  }
  upgrade(): void { if (!this.ctx) return; this.hiss(900, 0.5, 0.3, 0.35, 0, 'lowpass'); [440, 554, 659, 880, 1109].forEach((f, i) => this.tone('square', f, f, 0.14, 0.07, 0.05 + i * 0.06)); this.lower(0.5); }
  lost(): void { if (this.ready('lost', 0.12)) { this.tone('sawtooth', 420, 70, 0.32, 0.15); this.hiss(300, 1, 0.14, 0.2); } }
  boss(): void { if (!this.ctx) return; this.lower(1.6); [0, 0.5].forEach((t) => { this.tone('sawtooth', 98, 92, 0.42, 0.22, t); this.tone('sawtooth', 138, 130, 0.42, 0.16, t); }); this.tone('sawtooth', 70, 38, 1.2, 0.2, 1); }
  bite(): void { if (!this.ctx) return; this.tone('sine', 110, 32, 0.4, 0.5); this.hiss(240, 0.7, 0.25, 0.4, 0, 'lowpass'); }
  end(win: boolean): void {
    if (!this.ctx) return;
    this.stopMusic();
    if (win) [392, 523, 659, 784, 1047].forEach((f, i) => { this.tone('triangle', f, f, i > 3 ? 0.9 : 0.2, 0.2, i * 0.12); this.tone('square', f / 2, f / 2, 0.2, 0.05, i * 0.12); });
    else [330, 294, 247, 165].forEach((f, i) => this.tone('triangle', f, f * 0.98, 0.5, 0.18, i * 0.26));
  }
  warn(): void { if (!this.ready('warn', 0.25)) return; [0, 0.13].forEach((t) => this.tone('square', 740, 700, 0.09, 0.12, t)); this.lower(0.4); }
  click(): void { if (this.ctx) this.hiss(1800, 1.5, 0.025, 0.25); }

  private lower(seconds: number): void {
    const g = this.duck.gain, t = this.ctx!.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.35, t, 0.03); g.setTargetAtTime(1, t + seconds, 0.25);
  }

  /** Synthwave em 138 BPM; camadas entram conforme a tensao sobe (0 a 1). */
  setIntensity(v: number): void { this.intensity = v; }
  startMusic(): void {
    if (!this.ctx || this.timer) return;
    this.step = 0; this.nextNote = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 60);
  }
  stopMusic(): void { clearInterval(this.timer); this.timer = 0; }
  private schedule(): void {
    const c = this.ctx!, len = 60 / 138 / 4;
    if (c.state !== 'running') return;
    if (this.nextNote < c.currentTime - 0.3) this.nextNote = c.currentTime; // voltou de pausa
    for (; this.nextNote < c.currentTime + 0.16; this.nextNote += len, this.step++) {
      const at = Math.max(0, this.nextNote - c.currentTime), s = this.step % 16, root = [55, 55, 43.65, 49][Math.floor(this.step / 16) % 4], i = this.intensity;
      if (s % 4 === 0) this.tone('sine', 130, 42, 0.16, 0.6, at, this.music);
      if (s % 8 === 4) this.hiss(1700, 0.6, 0.12, 0.3, at, 'bandpass', this.music);
      if (i > 0.15 && s % 2 === 0) this.hiss(7500, 1, 0.03, s % 4 === 2 ? 0.14 : 0.07, at, 'highpass', this.music);
      if (s % 2 === 0 || i > 0.6) this.tone('sawtooth', root * (s % 8 === 6 ? 2 : 1), root, 0.12, 0.2, at, this.music);
      if (i > 0.35) { const a = [4, 4.76, 6, 8, 6, 4.76, 7.13, 6][s % 8]; this.tone('square', root * a, root * a, 0.09, 0.045, at, this.music); }
    }
  }
}
