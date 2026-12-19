import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/protest-revolution/latin-400.css';
import './ui/style.css';
import { Game } from './core/Game';
import { loadSettings } from './core/settings';
import { Hud } from './ui/Hud';

async function boot() {
  // Os numeros 3D usam esta fonte; se falhar, segue com a fonte do sistema.
  await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const settings = loadSettings();
  new Hud(new Game(document.getElementById('view') as HTMLCanvasElement, settings), settings);
  document.body.classList.add('ready');
}
boot().catch((e) => { console.error(e); document.body.classList.add('failed'); });
