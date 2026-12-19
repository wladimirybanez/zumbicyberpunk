import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// O jogo vira um unico index.html: facil de abrir, hospedar e, depois, empacotar como APK.
export default defineConfig({ assetsInclude: ['**/*.bin'], base: './', plugins: [viteSingleFile()] });
