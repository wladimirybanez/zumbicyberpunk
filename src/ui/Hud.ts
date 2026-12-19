import { BOSSES } from '../config';
import type { Game, Orientation, State } from '../core/Game';
import { type Quality, type Settings, saveSettings } from '../core/settings';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const set = (id: string, v: string | number) => { const e = $(id), s = String(v); if (e.textContent !== s) e.textContent = s; };
const pulse = (id: string, cls: string) => { const e = $(id); e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };

/** Telas e textos. So le o jogo e chama suas acoes; nao conhece regras. */
export class Hud {
  private squad = -1;

  constructor(private readonly game: Game, private readonly settings: Settings) {
    const on = (id: string, f: () => void) => { $(id).onclick = () => { game.sound.unlock(); game.sound.click(); f(); }; };
    on('start', () => game.start()); on('pause', () => game.pause()); on('resume', () => game.resume());
    on('restart', () => game.start()); on('quit', () => game.menu()); on('again', () => game.start());
    on('next', () => game.next()); on('home', () => game.menu());
    on('prev', () => { game.pickLevel(game.level - 1); this.levels(); }); on('succ', () => { game.pickLevel(game.level + 1); this.levels(); });
    $('copy').onclick = () => void this.copy();
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      if (game.state === 'playing') game.pause(); else if (game.state === 'paused') game.resume();
    });

    const changed = () => { game.applySettings(); saveSettings(settings); };
    const slider = (id: 'sensitivity' | 'music' | 'sfx', show: (n: number) => string) => {
      const i = $<HTMLInputElement>(id), draw = () => set(`${id}Value`, show(settings[id]));
      i.value = String(settings[id]); draw();
      i.oninput = () => { settings[id] = Number(i.value); draw(); changed(); };
    };
    slider('sensitivity', (n) => `${n.toFixed(1).replace('.', ',')}x`);
    slider('music', (n) => `${Math.round(n * 100)}%`); slider('sfx', (n) => `${Math.round(n * 100)}%`);
    for (const id of ['inverted', 'shake'] as const) { const c = $<HTMLInputElement>(id); c.checked = settings[id]; c.onchange = () => { settings[id] = c.checked; changed(); }; }
    document.querySelectorAll<HTMLInputElement>('input[name=quality]').forEach((r) => {
      r.checked = r.value === settings.quality;
      r.onchange = () => { settings.quality = r.value as Quality; changed(); };
    });

    game.onState = (s) => this.show(s);
    game.onTick = () => this.tick();
    game.onNotice = (n) => {
      if (n.kind === 'hurt') return pulse('hurt', 'on');
      set('toast', n.text);
      $('toast').dataset.kind = n.kind;
      pulse('toast', 'on');
    };
    this.show('menu');
  }

  private levels(): void {
    const { level, unlocked } = this.game;
    set('levelName', `Fase ${level}`);
    set('levelBoss', `Chefe: ${this.game.battle.spec.bosses.map((k) => BOSSES[k].name).join(' e ')}`);
    $<HTMLButtonElement>('prev').disabled = level <= 1;
    $<HTMLButtonElement>('succ').disabled = level >= unlocked;
    $('picker').hidden = unlocked < 2;
  }

  private show(s: State): void {
    document.body.dataset.state = s;
    const b = this.game.battle;
    if (s === 'menu') this.levels();
    if (s === 'playing') { set('phase', `Fase ${this.game.level}`); $('toast').classList.remove('on'); this.squad = -1; $('hint').classList.toggle('on', b.distance < 1); }
    if (s === 'paused') { this.report(); $('panel').scrollTop = 0; }
    if (s === 'won' || s === 'lost') {
      const won = s === 'won';
      set('endTitle', won ? 'Horda contida' : 'O esquadrão caiu');
      set('endText', won ? `Fase ${this.game.level} concluída com ${b.weapon.name}.` : b.bosses.length ? BOSSES[b.bosses[0].boss!.kind].tip : b.weaponLevel === 0 ? 'Destrua as cargas da direita para melhorar a arma.' : 'Volte ao centro quando a horda chegar perto.');
      set('endKills', b.kills); set('endSquad', b.count); set('endWeapon', b.weaponLevel + 1);
      $('next').hidden = !won;
      $('again').className = won ? 'quiet' : 'main';
    }
  }

  private tick(): void {
    const g = this.game, b = g.battle;
    if (g.state !== 'playing') return;
    if (b.count !== this.squad) { if (this.squad >= 0 && b.count > this.squad) pulse('squadBox', 'pop'); this.squad = b.count; set('squad', b.count); }
    set('weapon', b.weapon.name + (b.damageBonus > 1 ? ` +${Math.round((b.damageBonus - 1) * 100)}%` : ''));
    const boss = b.bosses.length > 0, full = b.bosses.reduce((s, k) => s + k.max, 0), hp = b.bosses.reduce((s, k) => s + Math.max(0, k.hp), 0);
    $('bar').style.transform = `scaleX(${boss ? hp / full : b.progress})`;
    $('track').dataset.boss = boss ? '1' : '';
    set('barName', boss ? b.bosses.map((k) => BOSSES[k.boss!.kind].name).join(' e ') : `${Math.max(0, Math.ceil(b.spec.length - b.distance))} m até a arena`);
    if (b.distance > 16) $('hint').classList.remove('on');
  }

  private report(): void {
    for (const o of ['retrato', 'paisagem'] as Orientation[]) {
      const s = this.game.stats[o], enough = s.seconds >= 5;
      set(`${o}Fps`, enough ? Math.round(s.fps) : '–'); set(`${o}Low`, enough ? Math.round(s.lowFps) : '–'); set(`${o}Time`, `${Math.round(s.seconds)} s`);
    }
    set('tech', `Resolução: ${this.game.resolution} · Desenhos: ${this.game.drawCalls} · Triângulos: ${Math.round(this.game.triangles / 1000)} mil`);
    set('copy', 'Copiar resultado');
  }

  private async copy(): Promise<void> {
    const t = (id: string) => $(id).textContent, line = (o: Orientation) => `${o}: ${t(`${o}Fps`)} FPS, pior 1% ${t(`${o}Low`)}, ${t(`${o}Time`)}`;
    const text = ['DEAD RUN 0.3', line('retrato'), line('paisagem'), t('tech'), `Fase ${this.game.level} · Qualidade: ${this.settings.quality}`, navigator.userAgent].join('\n');
    try { await navigator.clipboard.writeText(text); set('copy', 'Copiado'); } catch {
      const out = $<HTMLTextAreaElement>('manual');
      out.hidden = false; out.value = text; out.select();
      set('copy', 'Copie o texto abaixo');
    }
  }
}
