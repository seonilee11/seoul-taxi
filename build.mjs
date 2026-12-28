// npm install 뒤에 npm run build 를 실행하면 game.html 이 새로 만들어진다
import { build } from 'esbuild';
import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'inline', loader: { '.bin': 'binary', '.mp3': 'binary', '.jpg': 'dataurl', '.webp': 'dataurl' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync('game.html', fs.readFileSync('src/page.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('game.html', Math.round(js.length / 1024), 'KB');
