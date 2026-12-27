// Builds dist/ for any static host: the page, the three.js files it imports, the font, and a marker that makes it view only.
// Serve it from the root of a domain: the page asks for /vendor and /fonts.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname)), out = path.join(ROOT, 'dist');
const copy = (from, to) => { fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); fs.cpSync(path.join(ROOT, from), path.join(out, to), { recursive: true }); };

fs.rmSync(out, { recursive: true, force: true });
copy('public', '.');
const three = 'node_modules/three';
for (const f of ['build/three.module.js', 'build/three.core.js', 'LICENSE']) copy(`${three}/${f}`, `vendor/three/${f}`);
for (const f of ['controls/OrbitControls.js', 'environments/RoomEnvironment.js', 'geometries/RoundedBoxGeometry.js']) copy(`${three}/examples/jsm/${f}`, `vendor/three/examples/jsm/${f}`);
copy('node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2', 'fonts/rubik-latin-wght-normal.woff2');

const page = path.join(out, 'index.html'), html = fs.readFileSync(page, 'utf8');
if (!html.includes('<meta charset="utf-8">')) throw new Error('index.html: no charset line to put the marker after');
fs.writeFileSync(page, html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="home-life" content="public">'));
console.log('dist/ ready');
