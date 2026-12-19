import { Color, PCFShadowMap, Scene, WebGLRenderer } from 'three';
import { Sound } from '../audio/Sound';
import { BOSSES, CONFIG } from '../config';
import { PALETTE } from '../art/palette';
import { Battle } from '../domain/battle';
import { FrameStats } from '../domain/frameStats';
import { LaneMotion, dragToMeters } from '../domain/laneMotion';
import { DragInput } from '../player/DragInput';
import { addAtmosphere } from '../world/atmosphere';
import { BattleView } from '../world/BattleView';
import { Bridge } from '../world/bridge';
import { CameraRig } from './CameraRig';
import { type Settings, loadUnlocked, saveUnlocked } from './settings';

export type State = 'menu' | 'playing' | 'paused' | 'won' | 'lost';
export type Orientation = 'retrato' | 'paisagem';
export type Notice = { kind: 'upgrade'; text: string } | { kind: 'arena'; text: string } | { kind: 'hurt' };
const STEP = 1 / 60;

/** Liga os sistemas e controla o estado. As regras ficam em domain/; a interface, em ui/. */
export class Game {
  state: State = 'menu';
  level = loadUnlocked();
  unlocked = this.level;
  battle = new Battle(this.level);
  readonly stats: Record<Orientation, FrameStats> = { retrato: new FrameStats(), paisagem: new FrameStats() };
  readonly sound = new Sound();
  onState: (s: State) => void = () => {};
  onTick: () => void = () => {};
  onNotice: (n: Notice) => void = () => {};

  private last = 0;
  private rest = 0;
  private ending = 0;
  private width = 1;
  private height = 1;
  private scale = 1; // resolucao adaptativa: cai sozinha se o aparelho nao acompanha
  private slow = 0;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly rig = new CameraRig();
  private readonly lane = new LaneMotion(this.battle.limit, CONFIG.follow);
  private readonly view = new BattleView();
  private readonly bridge = new Bridge();
  private readonly air: ReturnType<typeof addAtmosphere>;
  private readonly input: DragInput;

  constructor(private readonly canvas: HTMLCanvasElement, readonly settings: Settings) {
    this.renderer = new WebGLRenderer({ canvas, antialias: settings.quality !== 'baixa', powerPreference: 'high-performance' });
    this.renderer.setClearColor(new Color(PALETTE.haze));
    this.renderer.shadowMap.type = PCFShadowMap;
    this.air = addAtmosphere(this.scene);
    this.scene.add(this.bridge.root, this.view.root);
    this.input = new DragInput(canvas);
    this.applySettings();
    new ResizeObserver(() => this.resize()).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.sound.suspend(); } });
    requestAnimationFrame((t) => this.frame(t));
  }

  get orientation(): Orientation { return this.height > this.width ? 'retrato' : 'paisagem'; }
  get drawCalls(): number { return this.renderer.info.render.calls; }
  get triangles(): number { return this.renderer.info.render.triangles; }
  get resolution(): string { return `${this.canvas.width} x ${this.canvas.height}`; }

  pickLevel(n: number): void { this.level = Math.max(1, Math.min(this.unlocked, n)); this.battle = new Battle(this.level); }
  start(): void {
    this.battle = new Battle(this.level);
    this.lane.reset();
    this.view.reset();
    this.rest = this.ending = 0;
    this.sound.stopMusic();
    this.resume();
  }
  next(): void { this.level = Math.min(this.unlocked, this.level + 1); this.start(); }
  resume(): void { this.input.clear(); this.sound.unlock(); this.sound.startMusic(); this.set('playing'); }
  pause(): void { if (this.state === 'playing') { this.sound.stopMusic(); this.set('paused'); } }
  menu(): void { this.sound.stopMusic(); this.pickLevel(this.level); this.lane.reset(); this.view.reset(); this.set('menu'); }
  private set(s: State): void { this.state = s; this.onState(s); }

  applySettings(): void {
    const { quality, music, sfx } = this.settings;
    this.renderer.shadowMap.enabled = this.air.key.castShadow = quality !== 'baixa';
    this.view.softShadows = quality !== 'alta';
    this.view.shadowAllies(quality === 'alta');
    this.scale = 1;
    this.sound.setVolumes(music, sfx);
    this.resize();
  }

  private resize(): void {
    this.width = Math.max(1, this.canvas.clientWidth);
    this.height = Math.max(1, this.canvas.clientHeight);
    const cap = { baixa: 0.8, media: 1.5, alta: 2 }[this.settings.quality];
    this.renderer.setPixelRatio(Math.max(0.8, Math.min(devicePixelRatio || 1, cap) * this.scale));
    this.renderer.setSize(this.width, this.height, false);
    this.rig.resize(this.width / this.height);
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    const ms = this.last ? now - this.last : 0;
    this.last = now;
    if (this.state === 'paused') return; // congela tudo e poupa bateria
    const dt = Math.min(0.066, ms / 1000), playing = this.state === 'playing', b = this.battle;
    if (playing) {
      this.stats[this.orientation].add(ms);
      this.adapt(ms);
      if (!this.ending) this.simulate(dt);
      else if ((this.ending += dt) > 1.5) this.finish();
    } else this.input.takePixels();

    const fighting = this.state !== 'menu';
    this.view.update(b, dt, this.lane.velocity, !fighting);
    this.bridge.update(b.distance);
    this.air.update(dt, !fighting);
    this.rig.update(dt, fighting, b.x, b.count, this.settings.shake);
    this.renderer.render(this.scene, this.rig.camera);
    this.onTick();
  }

  /** Mais de 1,5 s abaixo de 45 FPS: baixa a resolucao um degrau e, no limite, desliga as sombras. */
  private adapt(ms: number): void {
    this.slow = ms > 22 && ms < 250 ? this.slow + ms / 1000 : Math.max(0, this.slow - ms / 500);
    if (this.slow < 1.5) return;
    this.slow = 0;
    if (this.scale > 0.6) { this.scale *= 0.85; this.resize(); }
    else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = this.air.key.castShadow = false; this.view.softShadows = true; }
  }

  private simulate(dt: number): void {
    const { sensitivity, inverted } = this.settings, b = this.battle;
    this.lane.move(dragToMeters(this.input.takePixels(), this.width, this.height, CONFIG.laneHalfWidth * 2, CONFIG.dragSpan, sensitivity, inverted));
    this.lane.move(this.input.axis * 15 * dt * (inverted ? -1 : 1));
    this.lane.update(dt);
    // Passos fixos: a mesma partida em celular lento ou rapido.
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) { b.x = this.lane.x; b.step(STEP); }
    this.sound.setIntensity(b.phase === 'arena' ? 1 : b.progress);
    if (b.zombies.some((z) => z.z > -18)) this.sound.groan();
    for (const e of b.events) {
      this.view.handle(e);
      if (e.type === 'shot') this.sound.shot(b.count);
      else if (e.type === 'hit') this.sound.hit(e.crate);
      else if (e.type === 'kill') this.sound.kill();
      else if (e.type === 'gate') this.sound.gate(e.after >= e.before, e.gate.pair > 0);
      else if (e.type === 'crate') { this.sound.upgrade(); this.rig.kick(0.12); this.onNotice({ kind: 'upgrade', text: e.weapon }); }
      else if (e.type === 'lost') { this.sound.lost(); this.rig.kick(0.1); this.onNotice({ kind: 'hurt' }); }
      else if (e.type === 'warn') this.sound.warn();
      else if (e.type === 'strike') { this.sound.bite(); this.rig.kick(0.22); }
      else if (e.type === 'summon') this.sound.groan();
      else if (e.type === 'bossDown') { this.sound.upgrade(); this.rig.kick(0.35); }
      else if (e.type === 'bite' || e.type === 'crush') { this.sound.bite(); this.rig.kick(0.3); }
      else if (e.type === 'arena') { this.sound.boss(); this.onNotice({ kind: 'arena', text: b.bosses.map((k) => BOSSES[k.boss!.kind].name).join(' e ') }); }
      else if (e.type === 'win' || e.type === 'lose') { this.ending = 0.001; this.sound.end(e.type === 'win'); }
    }
    b.events.length = 0;
  }

  private finish(): void {
    const won = this.battle.phase === 'won';
    if (won && this.level >= this.unlocked) { this.unlocked = this.level + 1; saveUnlocked(this.unlocked); }
    this.set(won ? 'won' : 'lost');
  }
}
