// Every surface is painted in code on a canvas: no image files. Flat, clean toy colours.
import * as THREE from 'three';
import { BASE, BED, YARD, DRIVE, ROAD, FRONT_WALK, GARDEN, PIT_STONES, abovePatioWall } from './plan.js';
import { rng } from './builder.js';
import { FLAGS } from './flags.js';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const GRASS = '#5c9444', GRASS_2 = '#659e4b', WALK = '#d6d6d0';

export function groundTexture() {
  const w = BASE.x1 - BASE.x0, h = BASE.y1 - BASE.y0, H = 3600, s = H / h, r = rng(7);
  const c = canvas(Math.round(w * s), H), g = c.getContext('2d');
  g.setTransform(s, 0, 0, -s, -BASE.x0 * s, H + BASE.y0 * s); // draw in plan feet
  const rect = (a, b, dx, dy, f) => { g.fillStyle = f; g.fillRect(a, b, dx, dy); };
  const round = (a, b, dx, dy, rad, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(a, b, dx, dy, rad); g.fill(); };

  rect(BASE.x0, BASE.y0, w, h, GRASS);
  // Mown stripes front and back.
  g.save(); g.beginPath(); g.rect(YARD.left, 43, 68.4, 45); g.rect(17, YARD.street, 47.6, -YARD.street); g.clip();
  for (let x = -60; x < 130; x += 8) { g.save(); g.translate(x, 0); g.transform(1, 0, 0.35, 1, 0, 0); rect(0, -30, 4, 130, GRASS_2); g.restore(); }
  g.restore();

  const pavers = (inside, ax, ay, bx, by, pw, ph, colors, joint) => {
    g.save(); g.beginPath(); g.rect(ax, ay, bx - ax, by - ay); g.clip();
    for (let y = ay, row = 0; y < by; y += ph, row++) for (let x = ax - (row % 2) * (pw / 2); x < bx; x += pw) {
      if (!inside(x + pw / 2, y + ph / 2)) continue;
      rect(x, y, pw + 0.02, ph + 0.02, joint);
      round(Math.max(ax, x) + 0.06, y + 0.06, pw - 0.12, ph - 0.12, 0.12, pick(r, colors));
    }
    g.restore();
  };
  pavers((x) => x < DRIVE.x1 + 0.6, DRIVE.x0, YARD.street, DRIVE.x1, 0.2, 2, 1, ['#b96a54', '#b0614c', '#c2745d', '#b5664f'], '#95503e');
  pavers(() => true, YARD.left, DRIVE.wideTo, DRIVE.x0, 0.2, 2, 1, ['#b96a54', '#b0614c', '#c2745d', '#b5664f'], '#95503e');
  // The front garden's mulch bed, then the brick walk along the house (red and tan pavers).
  g.fillStyle = '#5f4130'; g.beginPath(); GARDEN.forEach(([x, y]) => g.lineTo(x, y)); g.fill();
  g.save(); g.clip(); for (let i = 0; i < 900; i++) { g.fillStyle = pick(r, ['#6b4a33', '#74503a', '#4f3526', '#7d5a3f']); g.beginPath(); g.ellipse(18.9 + r() * 16.2, -20.5 + r() * 15.3, 0.18, 0.1, r() * 3, 0, 7); g.fill(); } g.restore();
  for (const [x0, y0, x1, y1] of FRONT_WALK) pavers(() => true, x0, y0, x1, y1 + 0.2, 0.8, 0.45, ['#c98a76', '#bca393', '#d1b49f', '#b77563', '#c9b7a3'], '#9c8576');
  pavers((x, y) => !abovePatioWall(x, y) && (x < 17.4 || y > 47), YARD.left, 0, 17.4, 52, 1.7, 1.2, ['#e0b29c', '#d8c4b2', '#d99e88', '#e4d2c0', '#d3b5a4'], '#b08f80');
  rect(17, 47, 47.6, 5.4, '#d8d0c2'); rect(60, 0, 4.6, 52.4, '#d8d0c2');
  for (let i = 0; i < 1300; i++) { const side = r() < 0.5; g.fillStyle = pick(r, ['#c4bba9', '#e8e2d6', '#b8ae9b']); g.beginPath(); g.ellipse(side ? 60 + r() * 4.6 : 17 + r() * 47, side ? r() * 52 : 48 + r() * 4, 0.2, 0.15, 0, 0, 7); g.fill(); }

  // (The brick walk and porch are FRONT_WALK, painted above.)
  round(40.8, -2.9, 19, 3.2, 0.8, '#7d5236');

  // Road, curbs, sidewalks.
  rect(BASE.x0, ROAD.y0, w, ROAD.y1 - ROAD.y0, '#3d434b');
  rect(BASE.x0, ROAD.y1, w, YARD.street - ROAD.y1, WALK); rect(BASE.x0, ROAD.y0 - 5.5, w, 5.5, WALK);
  g.strokeStyle = '#bdbdb6'; g.lineWidth = 0.14;
  for (let x = BASE.x0; x < BASE.x1; x += 5) for (const y of [ROAD.y1, ROAD.y0 - 5.5]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5.5); g.stroke(); }
  for (const y of [ROAD.y1 - 0.1, ROAD.y0 - 0.5]) rect(BASE.x0, y, w, 0.6, '#f2f2ec');
  for (let x = BASE.x0 + 2; x < BASE.x1; x += 12) round(x, (ROAD.y0 + ROAD.y1) / 2 - 0.25, 6, 0.5, 0.2, '#ffffff');
  for (const y of [ROAD.y1 - 1.8, ROAD.y0 + 1.5]) rect(BASE.x0, y, w, 0.28, '#ffffff');
  rect(DRIVE.x0 - 1, ROAD.y1 - 0.1, 18.4, YARD.street - ROAD.y1 + 0.2, '#e8e6df');

  g.save(); g.translate(22.5, YARD.street - 2.9); g.scale(1, -1);
  g.fillStyle = '#20262c'; g.beginPath(); g.roundRect(-3.2, -1.3, 6.4, 2.6, 0.4); g.fill();
  g.fillStyle = '#fff'; g.font = '700 2.2px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('123', 0, 0.1); g.restore();

  g.fillStyle = '#7a5537'; g.beginPath(); g.arc(BED.x, BED.y, BED.r, 0, 7); g.fill(); // bare dirt round the patio pecan
  for (let i = 0; i < 160; i++) { g.fillStyle = pick(r, ['#6b482d', '#8a6443', '#5f3f27']); g.beginPath(); const a = r() * 7, d = Math.sqrt(r()) * (BED.r - 0.5); g.ellipse(BED.x + Math.cos(a) * d, BED.y + Math.sin(a) * d, 0.16, 0.12, 0, 0, 7); g.fill(); }

  // Stepping stones round the fire pit.
  for (const [x, y, a] of PIT_STONES) { g.fillStyle = pick(r, ['#e9e4d8', '#dcd5c6', '#f1ede3']); g.beginPath(); g.ellipse(x, y, 0.85, 0.66, a, 0, 7); g.fill(); }
  // Soft shade at the foot of the house.
  g.strokeStyle = 'rgba(20,30,20,.06)';
  for (let k = 0.5; k < 4.5; k += 0.5) { g.lineWidth = k; g.strokeRect(0, 0, 60.2, 29); g.strokeRect(17, 29, 43.2, 19.3); }
  return texture(c, false);
}

export function stoneTexture() { // 8 ft x 4 ft, chunky blocks
  const c = canvas(1024, 512), g = c.getContext('2d'), r = rng(21);
  g.fillStyle = '#c9ae7c'; g.fillRect(0, 0, 1024, 512);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 5; k++) {
    const w = 1024 / 5, x = k * w + (row % 2) * (w / 2);
    g.fillStyle = pick(r, ['#f3dfb4', '#ecd5a5', '#f7e7c4', '#e8cd98']);
    for (const dx of [0, -1024]) { g.beginPath(); g.roundRect(x + dx + 6, row * 128 + 6, w - 12, 116, 18); g.fill(); }
  }
  return texture(c);
}

export function roofTexture() { // 12 ft x 12 ft, one seam every 2 ft
  const c = canvas(768, 64), g = c.getContext('2d');
  for (let p = 0; p < 6; p++) {
    g.fillStyle = p % 2 ? '#93a1ad' : '#9aa8b4'; g.fillRect(p * 128, 0, 128, 64);
    g.fillStyle = '#c9d4dc'; g.fillRect(p * 128, 0, 13, 64); g.fillStyle = '#6f7d89'; g.fillRect(p * 128 + 13, 0, 9, 64);
  }
  return texture(c);
}

export function plankTexture() { // 6 ft x 6 ft fence boards
  const c = canvas(512, 64), g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#bd9268', '#b4885e', '#c49a71', '#b88d63'][i % 4]; g.fillRect(i * 64, 0, 64, 64); g.fillStyle = '#8a6443'; g.fillRect(i * 64, 0, 6, 64); }
  return texture(c);
}

export function wireTexture() { // 2 ft square
  const c = canvas(256, 256), g = c.getContext('2d');
  g.strokeStyle = '#eef1ef'; g.lineWidth = 12;
  for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.moveTo(0, i * 128); g.lineTo(256, i * 128); g.stroke(); }
  return texture(c);
}

export function floorTexture(kind) { // 8 ft x 8 ft
  const c = canvas(512, 512), g = c.getContext('2d'), r = rng(kind.length);
  const fill = (f) => { g.fillStyle = f; g.fillRect(0, 0, 512, 512); };
  if (kind === 'wood') {
    fill('#b87f4b');
    for (let i = 0; i < 12; i++) { const y = i * (512 / 12); let x = -r() * 200; while (x < 512) { const w = 190 + r() * 120; g.fillStyle = pick(r, ['#d79c62', '#dfa66c', '#d0945a', '#e3ad76']); g.fillRect(x + 2, y + 2, w - 3, 512 / 12 - 3); x += w; } }
  } else if (kind === 'tile') {
    fill('#c3d3d8');
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { g.fillStyle = (i + k) % 2 ? '#f5f8f8' : '#e3eef1'; g.fillRect(i * 85.33 + 2, k * 85.33 + 2, 81, 81); }
  } else {
    fill('#c5cacd'); g.strokeStyle = '#aeb4b8'; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
  }
  return texture(c);
}

// ---- Inside the house: rugs, posters and pictures ----

// Persian rugs painted to size (w x h ft): fringe on the short ends, a wide border of diamonds, a patterned field and maybe a medallion.
const RUGS = {
  office: { field: '#a8463b', border: '#24335c', guard: '#e3d5b5', motif: ['#e3d5b5', '#4a6fa0', '#d39a4a', '#24335c'] },
  entry: { field: '#b5443a', border: '#1f2b55', guard: '#e8dcc0', motif: ['#e8dcc0', '#2f4f86', '#d9a04e', '#1f2b55'], medallion: true },
  red: { field: '#8f1e2c', border: '#1b2246', guard: '#d8b38a', motif: ['#d8b38a', '#2a3770', '#c5543c', '#e8dcc0'] },
};
export function rugTexture(kind, w, h) {
  const P = RUGS[kind], s = 40, c = canvas(Math.round(w * s), Math.round(h * s)), g = c.getContext('2d'), r = rng(Math.round(w * 13 + h));
  g.scale(s, s);
  const rect = (x, y, dx, dy, f) => { g.fillStyle = f; g.fillRect(x, y, dx, dy); };
  const diamond = (x, y, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - ry); g.lineTo(x + rx, y); g.lineTo(x, y + ry); g.lineTo(x - rx, y); g.fill(); };
  const long = w >= h, fr = 0.2; // fringe on the short ends
  rect(0, 0, w, h, '#efe6d2');
  const [x0, y0, x1, y1] = long ? [fr, 0, w - fr, h] : [0, fr, w, h - fr];
  const band = (k, f) => rect(x0 + k, y0 + k, x1 - x0 - 2 * k, y1 - y0 - 2 * k, f);
  const bw = Math.min(0.75, Math.min(w, h) * 0.11);
  band(0, P.border); band(0.1, P.guard); band(0.18, P.border);
  for (const [ax, ay, bx, by] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]]) {
    const len = Math.hypot(bx - ax, by - ay), n = Math.floor(len / 0.5), inward = ay === by ? [0, ay === y0 ? 1 : -1] : [ax === x0 ? 1 : -1, 0];
    for (let i = 1; i < n; i++) { const t = i / n, px = ax + (bx - ax) * t + inward[0] * (0.18 + bw / 2), py = ay + (by - ay) * t + inward[1] * (0.18 + bw / 2); diamond(px, py, 0.17, 0.17, P.motif[i % 3]); diamond(px, py, 0.07, 0.07, P.field); }
  }
  band(0.18 + bw, P.guard); band(0.28 + bw, P.field);
  const fx0 = x0 + 0.28 + bw, fy0 = y0 + 0.28 + bw, fx1 = x1 - 0.28 - bw, fy1 = y1 - 0.28 - bw;
  for (let y = fy0 + 0.35, row = 0; y < fy1 - 0.2; y += 0.6, row++) for (let x = fx0 + 0.35 + (row % 2) * 0.35; x < fx1 - 0.2; x += 0.7) {
    const f = P.motif[Math.floor(r() * P.motif.length)]; diamond(x, y, 0.16, 0.2, f); if (r() < 0.5) rect(x - 0.03, y - 0.28, 0.06, 0.56, f);
  }
  if (P.medallion) {
    const cx = (fx0 + fx1) / 2, cy = (fy0 + fy1) / 2, rx = (fx1 - fx0) * 0.34, ry = (fy1 - fy0) * 0.36;
    for (const [px, py] of [[fx0, fy0], [fx1, fy0], [fx0, fy1], [fx1, fy1]]) diamond(px, py, rx * 0.7, ry * 0.7, P.border);
    diamond(cx, cy, rx, ry, P.border); diamond(cx, cy, rx - 0.15, ry - 0.15, P.guard); diamond(cx, cy, rx - 0.3, ry - 0.3, P.field);
    diamond(cx, cy, rx * 0.45, ry * 0.45, P.motif[1]); diamond(cx, cy, rx * 0.3, ry * 0.3, P.guard); diamond(cx, cy, rx * 0.12, ry * 0.12, P.motif[2]);
  }
  g.strokeStyle = '#d8cbb0'; g.lineWidth = 0.035; g.beginPath();
  if (long) for (let y = 0.05; y < h; y += 0.12) { g.moveTo(0, y); g.lineTo(fr, y); g.moveTo(w - fr, y); g.lineTo(w, y); }
  else for (let x = 0.05; x < w; x += 0.12) { g.moveTo(x, 0); g.lineTo(x, fr); g.moveTo(x, h - fr); g.lineTo(x, h); }
  g.stroke();
  return texture(c, false);
}

// South by San José posters: bold title, a big drawing, small print below. Each seed gets its own colors.
const POSTER_INKS = [['#f3ead6', '#c8202c', '#2b6cb0'], ['#d9283a', '#f6e9d0', '#1d1d1f'], ['#f6e2e6', '#d12b5b', '#2f7a46'], ['#1e5aa8', '#ffd84a', '#f7f0e0'],
  ['#f1e7c9', '#3c7d3a', '#d4342b'], ['#e94d36', '#fbe8c8', '#18315e'], ['#f9f4e6', '#d43a2c', '#111111'], ['#2c2c2c', '#ff6b4a', '#f5d9a8']];
export function posterTexture(seed) {
  const c = canvas(180, 250), g = c.getContext('2d'), r = rng(seed * 31 + 7), [bg, ink, art] = POSTER_INKS[seed % POSTER_INKS.length];
  g.fillStyle = bg; g.fillRect(0, 0, 180, 250);
  g.fillStyle = ink; g.textAlign = 'center'; g.font = '800 27px Rubik, sans-serif'; g.fillText('SOUTH BY', 90, 36); g.fillText('SAN JOSÉ', 90, 64);
  g.fillStyle = art;
  const kind = seed % 4;
  if (kind === 0) { g.beginPath(); g.arc(90, 140, 48, 0, Math.PI * 2); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(90, 128, 16, 0, Math.PI * 2); g.fill(); g.fillRect(70, 148, 40, 34); }
  else if (kind === 1) { g.beginPath(); g.moveTo(90, 80); g.lineTo(140, 190); g.lineTo(40, 190); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(90, 112, 15, 0, Math.PI * 2); g.fill(); }
  else if (kind === 2) { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.beginPath(); g.ellipse(90 + Math.cos(a) * 30, 138 + Math.sin(a) * 30, 22, 10, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = ink; g.beginPath(); g.arc(90, 138, 16, 0, Math.PI * 2); g.fill(); }
  else { g.fillRect(38, 100, 104, 70); g.fillStyle = bg; for (const x of [62, 118]) { g.beginPath(); g.arc(x, 135, 22, 0, Math.PI * 2); g.fill(); } g.fillStyle = art; for (const x of [62, 118]) { g.beginPath(); g.arc(x, 135, 9, 0, Math.PI * 2); g.fill(); } }
  g.fillStyle = ink; for (let i = 0; i < 4; i++) g.fillRect(28 + r() * 10, 206 + i * 9, 100 + r() * 24, 4);
  return texture(c, false);
}

// What the Frame TV shows. For now a landscape in a white mat; one day it can follow the real TV.
export function frameArtTexture() {
  const c = canvas(640, 364), g = c.getContext('2d');
  g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 640, 364);
  const x = 70, y = 44, w = 500, h = 276, sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#8fb3cf'); sky.addColorStop(0.6, '#f1dcb4'); g.fillStyle = sky; g.fillRect(x, y, w, h);
  g.fillStyle = '#f6c56b'; g.beginPath(); g.arc(x + 370, y + 120, 30, 0, Math.PI * 2); g.fill();
  for (const [k, color] of [[0, '#7c9a6a'], [1, '#5d7f50'], [2, '#3f6140']]) { g.fillStyle = color; g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 20; i++) g.lineTo(x + (i / 20) * w, y + 150 + k * 40 + Math.sin(i * 0.7 + k * 2) * 18); g.lineTo(x + w, y + h); g.fill(); }
  g.fillStyle = '#2f3b2a'; g.fillRect(x + 120, y + 170, 8, 50); g.beginPath(); g.arc(x + 124, y + 160, 30, 0, Math.PI * 2); g.fill();
  return texture(c, false);
}

// The framed flag over the office bookcase: an old, faded flag in a cream mat.
export function framedFlagTexture() {
  const c = canvas(600, 420), g = c.getContext('2d'), r = rng(59);
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 600, 420);
  g.save(); g.translate(60, 60); FLAGS.usa(g, 480, 300); g.restore();
  g.fillStyle = 'rgba(236, 214, 170, 0.32)'; g.fillRect(60, 60, 480, 300);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(250, 240, 220, ${0.2 + r() * 0.4})`; g.fillRect(60 + r() * 478, 60 + r() * 298, 2, 2); }
  return texture(c, false);
}

// The tall framed print leaning by the front door: pale paper, soft washes, a dark figure.
export function leaningArtTexture() {
  const c = canvas(200, 430), g = c.getContext('2d'), r = rng(151);
  g.fillStyle = '#ebe6dc'; g.fillRect(0, 0, 200, 430);
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${150 + r() * 60}, ${140 + r() * 50}, ${120 + r() * 40}, 0.25)`; g.beginPath(); g.ellipse(40 + r() * 120, 60 + r() * 310, 30 + r() * 40, 50 + r() * 60, r(), 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#3a3633'; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(100 + (r() - 0.5) * 30, 380); g.quadraticCurveTo(70 + r() * 60, 250, 50 + r() * 100, 90 + r() * 80); g.stroke(); }
  return texture(c, false);
}

// The big painting by the front door : a figure in a white robe holding a mirror on an olive panel,
// inside a pale green border of flowers, with a bird in each top corner.
export function paintingTexture() {
  const c = canvas(300, 440), g = c.getContext('2d'), r = rng(151);
  const fill = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const oval = (f, x, y, rx, ry) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  fill('#c8cea4', 0, 0, 300, 440);
  for (const y of [110, 200, 290, 370]) for (const x of [26, 274]) { oval('#d9c592', x, y, 17, 38); for (let i = 0; i < 3; i++) oval('#f3efe0', x + (r() - 0.5) * 14, y + (i - 1) * 20, 4, 4); }
  oval('#d9c592', 150, 30, 46, 15);
  for (const [x, s] of [[48, 1], [252, -1]]) { g.fillStyle = '#3d4a52'; g.beginPath(); g.ellipse(x, 40, 16, 8, s * 0.4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x + s * 12, 44); g.lineTo(x + s * 30, 52); g.lineTo(x + s * 12, 36); g.fill(); oval('#2a3035', x - s * 12, 34, 6, 6); }
  fill('#1d2433', 52, 62, 196, 340); fill('#6e7c43', 62, 72, 176, 320);
  for (let i = 0; i < 40; i++) oval('#e8ecd8', 66 + r() * 168, 76 + r() * 312, 1.6, 1.6);
  g.fillStyle = '#ece6cf'; g.beginPath(); g.moveTo(150, 205); g.lineTo(205, 350); g.lineTo(95, 350); g.fill(); // robe
  fill('#ece6cf', 128, 160, 44, 60); fill('#b5913f', 128, 215, 44, 8);
  oval('#d9b48a', 152, 140, 15, 18); oval('#a9c48a', 150, 124, 19, 11); // face and turban
  g.strokeStyle = '#d9b48a'; g.lineWidth = 7; g.beginPath(); g.moveTo(132, 175); g.lineTo(108, 150); g.stroke();
  oval('#b5913f', 102, 138, 12, 12); oval('#dfe6e8', 102, 138, 8, 8); // the mirror
  fill('#cbb98a', 128, 350, 16, 10); fill('#cbb98a', 156, 350, 16, 10);
  return texture(c, false);
}
