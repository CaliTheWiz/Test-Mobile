// Bundles src/ into the single index.html that GitHub Pages serves from the repository root.
import { build } from 'esbuild';
import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/index.html', 'utf8').replace('<!--JS-->', () => '<script>\n' + js + '</script>');
fs.writeFileSync('index.html', html);
console.log('built index.html', (html.length / 1024).toFixed(0) + ' KB');
