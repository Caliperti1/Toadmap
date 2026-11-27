// Generate both storage modes from one application bundle; never hand-edit output HTML.
import { build } from 'esbuild';
import { copyFile, writeFile, mkdir } from 'node:fs/promises';
await mkdir('dist', {
  recursive: true
});
const result = await build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  format: 'iife',
  outfile: 'dist/app.js',
  write: false,
  minify: true,
  jsx: 'automatic',
  target: 'es2022',
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});
const css = result.outputFiles.find(f => f.path.endsWith('.css')).text;
const js = result.outputFiles.find(f => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
for (const [mode, name] of [['server', 'index.html'], ['standalone', 'Toadmap-Demo.html']]) {
  await writeFile('dist/' + name, `<!doctype html><html lang="en" data-mode="${mode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toadmap · Product roadmap</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`);
}
await copyFile('dist/Toadmap-Demo.html', 'Toadmap-Demo.html');
