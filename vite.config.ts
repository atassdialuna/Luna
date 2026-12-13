import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';

/**
 * Génère le service worker (dist/sw.js) avec la liste exacte des fichiers construits,
 * pour que l'application fonctionne hors ligne dès la première visite.
 */
function serviceWorker(): Plugin {
  return {
    name: 'luna-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const assets = ['./', './index.html', './manifest.webmanifest', ...Object.keys(bundle).map((f) => './' + f)];
      const version = Date.now().toString(36);
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__ASSETS__', JSON.stringify([...new Set(assets)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Chemins relatifs : fonctionne quel que soit le nom du dépôt GitHub Pages.
  base: '/Luna/',
  plugins: [react(), tailwindcss(), serviceWorker()],
});
