import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/protest-revolution/latin-400.css';
import './ui/style.css';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Game } from './core/Game';
import { loadSettings } from './core/settings';
import { Hud } from './ui/Hud';

async function boot() {
  // Os numeros 3D usam esta fonte; se falhar, segue com a fonte do sistema.
  await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const settings = loadSettings();
  const game = new Game(document.getElementById('view') as HTMLCanvasElement, settings);
  new Hud(game, settings);
  if (import.meta.env.DEV) (window as unknown as { __game: Game }).__game = game; // so na oficina
  if (Capacitor.isNativePlatform()) void App.addListener('backButton', () => { // botao Voltar do Android
    if (game.state === 'playing') game.pause();
    else if (game.state === 'menu') void App.exitApp();
    else game.menu();
  });
  document.body.classList.add('ready');
}
boot().catch((e) => { console.error(e); document.body.classList.add('failed'); });
