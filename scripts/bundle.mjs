// Packs the cast preview into one HTML file that opens without a server.
import fs from 'node:fs';
const web = new URL('../web/', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, web), 'utf8');
const files = ['engine/ink.js', 'engine/rig.js', 'engine/player.js', 'engine/hall.js', 'engine/moods.js', 'casts/mahabharata/looks.js', 'casts/mahabharata/cast.js', 'preview.js'];
const js = files.map((f) => `{const __f=${JSON.stringify(f)};}\n` + read(f).replace(/^import .*?;$/gm, '').replace(/^export (const|let|function|class|async)/gm, '$1')).join('\n');
const html = read('preview.html')
  .replace('<link rel="stylesheet" href="./preview.css">', () => `<style>${read('preview.css')}</style>`)
  .replace('<script type="module" src="./preview.js"></script>', () => `<script type="module">${js}</script>`);
const out = process.argv[2] || 'preview.bundle.html';
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
