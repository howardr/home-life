// UT Austin, condensed onto the tile east of home. Laid out like the real one: the Tower and South Mall west of
// Speedway, the stadium east of it, Moody Center to the south. Not to scale with home or itself: the Tower and stadium
// are the stars, so they are blown up (BIG) and everything else stays small. Local feet: origin at the tile's center, X east, Y north, Z up.
import * as THREE from 'three';
import { HEX, UT } from './plan.js';
import { Builder, V, rng, tag, plastic } from './builder.js';
import { tree } from './garden.js';

const ORANGE = '#bf5700', STONE = '#eadfc6', STONE_2 = '#d9cbac', TILE = '#b4583e', GLASS = '#4b6f7c', WHITE = '#ffffff';
const TOWER = { x: -40, y: 16 }, FIELD = { x: 35, y: 14 }, ARENA = { x: 33, y: -44 }, MALL = { x: -40, y: -26 }, SPEEDWAY = [-11, -1];
const BIG = { tower: 1.35, stadium: [1.2, 1.2, 1.4], arena: 0.8 };
const scaled = (g, { x, y }, s) => { const [a, b, c] = [s].flat().length === 3 ? s : [s, s, s]; g.scale.set(a, b, c); g.position.set(x * (1 - a), y * (1 - b), 0); return g; };
const hexAt = (k, r = HEX) => { const a = Math.PI / 6 + (k * Math.PI) / 3; return [Math.cos(a) * r, Math.sin(a) * r]; };

function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const matte = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.85 });

// A longhorn's head, centered, horns `r` wide each side. Canvas y points down.
function longhorn(g, x, y, r, color) {
  g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = color; g.beginPath(); g.moveTo(0, -0.14);
  for (const s of [1, -1]) {
    const q = (...a) => g.quadraticCurveTo(a[0] * s, a[1], a[2] * s, a[3]), l = (a, b) => g.lineTo(a * s, b);
    if (s === 1) { q(0.35, -0.12, 0.62, -0.18); q(0.88, -0.24, 1, -0.46); q(1.0, -0.12, 0.7, -0.01); q(0.45, 0.06, 0.24, 0.02); l(0.42, 0.1); q(0.36, 0.2, 0.2, 0.15); l(0.13, 0.56); q(0.14, 0.74, 0, 0.76); }
    else { q(0.14, 0.74, 0.13, 0.56); l(0.2, 0.15); q(0.36, 0.2, 0.42, 0.1); l(0.24, 0.02); q(0.45, 0.06, 0.7, -0.01); q(1.0, -0.12, 1, -0.46); q(0.88, -0.24, 0.62, -0.18); q(0.35, -0.12, 0, -0.14); }
  }
  g.fill(); g.restore();
}

function groundMap() {
  const span = HEX * 2, N = 2688, s = N / span, r = rng(12);
  return paint(N, N, (g) => {
    g.setTransform(s, 0, 0, -s, N / 2, N / 2); // draw in local feet
    const rect = (x0, y0, x1, y1, f) => { g.fillStyle = f; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
    const disc = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
    const round = (x, y, hw, hh, rad, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x - hw, y - hh, hw * 2, hh * 2, rad); g.fill(); };
    const WALK = '#e2dccd';
    rect(-84, -84, 84, 84, '#5c9444');
    for (let y = -84; y < 84; y += 12) rect(-84, y, 84, y + 6, '#62994a');
    // Plazas and walks.
    round(FIELD.x, FIELD.y, 32.5, 41.5, 24, WALK); disc(ARENA.x, ARENA.y, 18, 17, WALK);
    round(TOWER.x, TOWER.y, 24, 20, 3, WALK);
    rect(-72, -3.5, 14, 1.5, WALK); rect(-11, -42, 18, -36, WALK); rect(-62, 40, 0, 44.5, WALK);
    round(MALL.x, MALL.y - 6, 15, 27, 3, WALK); round(MALL.x, MALL.y - 1, 8.5, 17, 2, '#6aa550'); // South Mall lawn
    rect(MALL.x - 1.2, MALL.y - 18, MALL.x + 1.2, MALL.y + 16, WALK);
    disc(MALL.x, MALL.y - 26, 8, 6.5, '#d3c9b4');
    // Speedway: the brick mall through the middle of campus.
    const [a, b] = SPEEDWAY;
    rect(a - 1.6, -84, b + 1.6, 84, '#d8cfbd');
    for (let y = -84, row = 0; y < 84; y += 0.9, row++) for (let x = a - (row % 2) * 0.9; x < b; x += 1.8) {
      g.fillStyle = ['#b4664f', '#a95c47', '#c0745b', '#b96d57'][Math.floor(r() * 4)]; const x0 = Math.max(a, x), x1 = Math.min(b, x + 1.7); g.fillRect(x0, y, x1 - x0, 0.8);
    }
    for (let y = -78; y < 84; y += 26) rect(a, y, b, y + 1.1, '#e7ddc8');
    g.save(); g.translate((a + b) / 2, -28); g.rotate(Math.PI / 2); g.scale(1, -1);
    g.fillStyle = '#fff6e6'; g.font = '800 5.4px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SPEEDWAY', 0, 0.3); g.restore();
  });
}

function base() {
  const shape = new THREE.Shape(Array.from({ length: 6 }, (_, k) => new THREE.Vector2(...hexAt(k)))), g = new THREE.ShapeGeometry(shape), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / (HEX * 2) + 0.5, p.getY(i) / (HEX * 2) + 0.5);
  const top = tag(new THREE.Mesh(g, matte(groundMap())), 0); top.castShadow = false; top.userData.ground = true;
  const edge = new Builder();
  for (let k = 0; k < 6; k++) { const a = hexAt(k), b = hexAt(k + 1); edge.quad(V(...a, -8), V(...b, -8), V(...b, -0.9), V(...a, -0.9), '#f3f1ec').quad(V(...a, -0.9), V(...b, -0.9), V(...b, 0), V(...a, 0), '#477f37'); }
  return [top, edge.mesh(0)];
}

// Speedway itself: an invisible-thin strip so it can be tapped and numbered like everything else.
function speedway() {
  const [a, b] = SPEEDWAY, m = tag(new THREE.Mesh(new THREE.PlaneGeometry(b - a, 128).translate((a + b) / 2, 0, 0.06), new THREE.MeshStandardMaterial({ map: null, transparent: true, opacity: 0, depthWrite: false })), 103, false);
  m.userData.hotspot = true;
  return m;
}

function hipRoof(b, x0, y0, x1, y1, z, rise, color, o = 0.9) {
  const X0 = x0 - o, X1 = x1 + o, Y0 = y0 - o, Y1 = y1 + o, half = Math.min(X1 - X0, Y1 - Y0) / 2, wide = X1 - X0 > Y1 - Y0;
  const A = V(X0, Y0, z), B = V(X1, Y0, z), C = V(X1, Y1, z), D = V(X0, Y1, z), cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
  const p = wide ? V(X0 + half, cy, z + rise) : V(cx, Y0 + half, z + rise), q = wide ? V(X1 - half, cy, z + rise) : V(cx, Y1 - half, z + rise);
  b.box(X0, Y0, z - 0.5, X1, Y1, z, '#f6efdf');
  if (wide) b.quad(A, B, q, p, color).quad(C, D, p, q, color).tri(D, A, p, color).tri(B, C, q, color); else b.quad(B, C, q, p, color).quad(D, A, p, q, color).tri(A, B, p, color).tri(C, D, q, color);
}
function windows(b, x0, y0, x1, y1, z0, z1, step = 3.4, w = 1.5, lit) {
  const row = (from, to, put) => { const n = Math.max(1, Math.floor((to - from - 1.5) / step)), pad = (to - from - (n - 1) * step) / 2; for (let i = 0; i < n; i++) put(from + pad + i * step); };
  if (lit) { const [into, r] = lit, on = (...box) => { if (r() < 0.38) into.box(...box, r() < 0.7 ? '#ffd68f' : '#fff0cc'); }; row(x0, x1, (x) => on(x - w / 2, y0 - 0.17, z0, x + w / 2, y0, z1)); row(y0, y1, (y) => { on(x0 - 0.17, y - w / 2, z0, x0, y + w / 2, z1); on(x1, y - w / 2, z0, x1 + 0.17, y + w / 2, z1); }); }
  row(x0, x1, (x) => b.box(x - w / 2, y0 - 0.12, z0, x + w / 2, y0 + 0.1, z1, GLASS).box(x - w / 2, y1 - 0.1, z0, x + w / 2, y1 + 0.12, z1, GLASS));
  row(y0, y1, (y) => b.box(x0 - 0.12, y - w / 2, z0, x0 + 0.1, y + w / 2, z1, GLASS).box(x1 - 0.1, y - w / 2, z0, x1 + 0.12, y + w / 2, z1, GLASS));
}

// Night on campus. The Tower's floodlight is baked per vertex from photos of the real thing: brightest at the foot of each
// stage and fading upward, the carved band left dark, amber just above it, clock faces white. `cool` is the white-lit shaft
// (orange top only), `warm` the all-orange one; the top is orange in both.
const floodlit = plastic.clone(), uGlow = { value: 0 }, uWarm = { value: 0 }, atNight = [];
floodlit.onBeforeCompile = (s) => {
  s.uniforms.uGlow = uGlow; s.uniforms.uWarm = uWarm;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cool; attribute vec3 warm; varying vec3 vFlood; uniform float uWarm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = mix(cool, warm, uWarm);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlood; uniform float uGlow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.9 * uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFlood * uGlow;');
};
const ramp = (stops) => { const at = stops.map(([z, c, k = 1]) => [z, new THREE.Color(c).multiplyScalar(k)]); return (z, out) => { let i = 1; while (i < at.length - 1 && z > at[i][0]) i++; const [a, ca] = at[i - 1], [b, cb] = at[i]; return out.copy(ca).lerp(cb, Math.min(1, Math.max(0, (z - a) / (b - a)))); }; };
const WHITE_SHAFT = ramp([[10, '#fffaf0', 1.05], [22, '#e9e6e4'], [34, '#a9a8b0'], [46, '#74747f']]), ORANGE_SHAFT = ramp([[10, '#ff8420', 1.1], [22, '#f56a12'], [34, '#dc5208'], [46, '#b84204']]);
const ORANGE_TOP = ramp([[48.8, '#ffc24a', 1.1], [50.6, '#ff9a2e'], [52.2, '#f26c16'], [53, '#ffa435'], [55.2, '#f57a1c'], [57, '#e2560f'], [61.4, '#c94408'], [61.5, '#f0701a'], [64, '#ff9a3a']]);
function flood(mesh) {
  const { position: p, normal: n, color: c } = mesh.geometry.attributes, cool = new Float32Array(p.count * 3), warm = new Float32Array(p.count * 3), w = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i), up = n.getZ(i), stone = Math.min(1, (c.getX(i) + c.getY(i) + c.getZ(i)) / 2.1);
    let k = (0.62 + 0.38 * n.getY(i) ** 2) * (up > 0 ? 1 - 0.75 * up : 1) * (stone < 0.35 ? 0.02 : stone);
    if (z > 46.45 && z < 48.79) k *= 0.07; // carved band
    else if (z >= 46 && z <= 46.45) k *= 1.5; // the lip that catches the light
    for (const [out, shaft] of [[cool, WHITE_SHAFT], [warm, ORANGE_SHAFT]]) { (z < 48.79 ? shaft : ORANGE_TOP)(z, w); out[i * 3] = w.r * k; out[i * 3 + 1] = w.g * k; out[i * 3 + 2] = w.b * k; }
  }
  mesh.geometry.setAttribute('cool', new THREE.BufferAttribute(cool, 3)); mesh.geometry.setAttribute('warm', new THREE.BufferAttribute(warm, 3));
  return mesh;
}
// Lit windows and lamps: campus ones follow the night, the Tower's follow its own lights.
const CREAM = new THREE.Color('#fffbea'), AMBER = new THREE.Color('#ffc83d');
function lamps(b, amount = (s) => s.night, word) {
  const m = b.mesh(0, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 })); m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.visible = false;
  atNight.push((s) => { const k = amount(s); m.material.opacity = k; m.visible = k > 0.01; if (word) m.material.color.copy(AMBER).lerp(CREAM, s.warm * s.glow); });
  return m; // words are amber against white stone, cream against orange
}

// What the Tower's windows spell. Each side is 3 windows wide and 12 tall, so two characters stack: the year (its last two
// digits) unless it is a 1 or U over T. Rows run top to bottom, 3 columns each.
const GLYPHS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111',
  6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', U: '101101101101111', T: '111010010010010',
};
const stacked = ([top, bottom]) => (row, col) => { const up = row >= 7, r = (up ? 11 : 4) - row; return r >= 0 && r < 5 && GLYPHS[up ? top : bottom][r * 3 + col] === '1'; }; // row 0 is the lowest window
const SPELL = {
  year: stacked(String(new Date().getFullYear()).slice(-2)), ut: stacked('UT'),
  one: (row, col) => row === 1 || (col === 1 && row > 1 && row < 11) || (col === 0 && row === 9), // the windows UT itself lights
};

// Each 0 to 1. night: dark out. glow: the Tower's lights are on (day or night). warm: shaft orange, not white. one, ut: what the windows spell instead of the year.
export function campusLights(s) { uGlow.value = s.glow; uWarm.value = s.warm; for (const f of atNight) f(s); }

function halo() {
  const map = paint(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); });
  const g = new THREE.Group(), glow = (z, w, h, amount, shaft) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#ff7a20', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
    s.position.set(TOWER.x, TOWER.y + 4.7, z); s.scale.set(w, h, 1); s.raycast = () => {}; s.visible = false; g.add(s);
    atNight.push(({ night, glow: on, warm }) => { s.visible = on > 0.01; s.material.opacity = on * amount * (0.45 + 0.55 * night) * (shaft ? warm : 1); });
  };
  glow(78, 50, 54, 0.4); glow(44, 64, 104, 0.3, true);
  // Spill: floodlight on the roofs round the Tower, and the stadium under its lights.
  const lamp = (color, x, y, z, reach, power, tint) => { const l = new THREE.PointLight(color, 0, reach, 2); l.position.set(x, y, z); g.add(l); atNight.push(({ night, warm }) => { l.intensity = power * night; if (tint) l.color.set('#fff0dc').lerp(tintTo, warm); }); }, tintTo = new THREE.Color('#ff7420');
  lamp('#fff0dc', TOWER.x - 16, TOWER.y - 24, 42, 80, 1500, true); lamp('#fff4de', FIELD.x, FIELD.y, 44, 95, 5200);
  return g;
}

// Proportions measured from photos of the real one: shaft 12 wide, belfry about half that, flat top.
// The clock is a touch bigger than life (a quarter of the shaft) so it still reads on a phone.
function tower() {
  let b = new Builder();
  const g = new THREE.Group(), main = b, shaft = new Builder(), top = new Builder(), { x, y } = TOWER, ty = y + 3.5, PALE = '#f3ead6', DARK = '#3f5660', GOLD = '#d9a441';
  const front = y - 11, night = new Builder(), words = { year: new Builder(), one: new Builder(), ut: new Builder() }, r = rng(7), lit = [night, r];

  // Main Building: arches at street level, tall windows above, a terracotta top floor under the tile roof.
  b.box(x - 16.4, front - 0.4, 0, x + 16.4, y - 2, 0.8, STONE_2).box(x - 16, front, 0.8, x + 16, y - 2, 11.2, STONE).box(x - 16.2, front - 0.2, 5, x + 16.2, y - 2, 5.5, PALE);
  b.box(x - 16.6, front - 0.6, 11.2, x + 16.6, y - 1.6, 11.8, PALE).box(x - 16.2, front - 0.2, 12.7, x + 16.2, front + 0.2, 13, PALE);
  for (let i = 0; i < 25; i++) b.box(x - 16.1 + i * 1.325, front - 0.15, 11.8, x - 15.7 + i * 1.325, front + 0.15, 12.7, PALE);
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 4.2;
    b.box(u - 1.15, front - 0.08, 0.8, u + 1.15, front + 0.2, 3, DARK).geo(new THREE.CylinderGeometry(1.15, 1.15, 0.28, 24).translate(u, front + 0.06, 3), DARK);
    b.box(u - 0.95, front - 0.16, 6.3, u + 0.95, front + 0.1, 10, PALE).box(u - 0.7, front - 0.24, 6.5, u + 0.7, front + 0.1, 9.8, GLASS);
    b.box(u - 0.85, y - 10.1, 13.1, u + 0.85, y - 9.7, 15, GLASS);
    night.box(u - 1.15, front - 0.13, 0.8, u + 1.15, front, 3, '#ffb95e').geo(new THREE.CylinderGeometry(1.15, 1.15, 0.28, 24).translate(u, front + 0.01, 3), '#ffb95e'); // lamplight in the arches
    if (i % 2) night.box(u - 0.7, front - 0.3, 6.5, u + 0.7, front, 9.8, '#ffd68f');
    if (i < 3) b.box(u + 1.75, front - 0.25, 5.5, u + 2.45, front + 0.1, 11.2, PALE);
  }
  b.box(x - 6, front - 1.1, 5.9, x + 6, front, 6.15, '#4a4f52').box(x - 6, front - 1.1, 6.9, x + 6, front - 0.98, 7.05, '#4a4f52');
  for (let i = 0; i <= 16; i++) b.box(x - 6 + i * 0.74, front - 1.08, 6.1, x - 5.86 + i * 0.74, front - 1, 6.95, '#4a4f52');
  b.box(x - 14.6, y - 9.9, 11.8, x + 14.6, y - 2, 15.4, '#b5674f');
  hipRoof(b, x - 14.6, y - 9.9, x + 14.6, y - 1, 16, 2.5, TILE);
  for (let i = 0; i < 4; i++) b.box(x - 13 - i * 0.6, front - 1 - i * 0.85, 0, x + 13 + i * 0.6, front, 0.8 - i * 0.2, STONE_2);
  // Wings behind.
  b.box(x - 14, y - 2, 0, x + 14, y + 11, 10, STONE); windows(b, x - 14, y - 2, x + 14, y + 11, 2, 4.4, 3.4, 1.5, lit); windows(b, x - 14, y - 2, x + 14, y + 11, 6, 8.6, 3.4, 1.5, lit); hipRoof(b, x - 14, y - 2, x + 14, y + 11, 10.5, 2.8, TILE);

  // The Tower. on(k, …) puts a box on side k: u along the wall, d outward from the center.
  const on = (k, u0, u1, d0, d1, z0, z1, color) => {
    const [cx, sx] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], at = (u, d) => [x + u * cx + d * sx, ty + u * sx - d * cx], p = at(u0, d0), q = at(u1, d1);
    b.box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0, Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1, color);
  };
  const block = (hw, z0, z1, color = STONE, hd = hw) => b.box(x - hw, ty - hd, z0, x + hw, ty + hd, z1, color);
  b = shaft;
  block(7, 0, 18); block(7.15, 18, 18.6, PALE); block(6, 18, 46);
  block(6.25, 46, 46.5, PALE); block(6.1, 46.5, 48.3, STONE_2); block(6.3, 48.3, 48.8, PALE); // carved band
  b = top;
  block(5, 48.8, 52, STONE); block(5.15, 51.7, 52.1, PALE); // clock stage
  for (let k = 0; k < 4; k++) {
    b = shaft;
    for (const u of [-2.25, 0, 2.25]) {
      on(k, u - 0.5, u + 0.5, 5.9, 6.04, 20, 45, '#cfa75c');
      for (let i = 0; i < 12; i++) {
        const z = 20.4 + i * 2.08, col = Math.round(u / 2.25) + 1;
        on(k, u - 0.5, u + 0.5, 5.9, 6.1, z, z + 1.4, DARK);
        for (const [word, spells] of Object.entries(SPELL)) if (spells(i, col)) { b = words[word]; on(k, u - 0.7, u + 0.7, 6, 6.26, z - 0.05, z + (i < 11 && spells(i + 1, col) ? 2.08 : 1.45), '#ffffff'); if (col < 2 && spells(i, col + 1)) on(k, u + 0.7, u + 1.55, 6, 6.26, z - 0.05, z + 1.45, '#ffffff'); b = shaft; } // strokes run on from window to window
      }
    }
    for (const u of [-3.3, -1.125, 1.125, 3.3]) on(k, u - 0.42, u + 0.42, 5.9, 6.2, 19, 45.6, PALE); // ribs between the window strips
    for (const u of [-4.6, -2.3, 0, 2.3, 4.6]) on(k, u - 0.8, u + 0.8, 6, 6.2, 46.8, 48, PALE);
    b = top;
    // Surround for the clock: a small peaked hood standing up past the clock stage.
    on(k, -2.5, 2.5, 4.4, 5.2, 48.8, 53, PALE);
    b.geo(new THREE.ExtrudeGeometry(new THREE.Shape([[-3, 52.9], [3, 52.9], [3, 53.3], [0, 54.7], [-3, 53.3]].map(([u, z]) => new THREE.Vector2(u, z))), { depth: 1.5, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, -4.2, 0).rotateZ((k * Math.PI) / 2).translate(x, ty, 0), PALE);
    // Belfry: a four-column porch on every side of a solid-cornered core.
    on(k, -2.1, 2.1, 0, 3.15, 52, 55, STONE); on(k, -2.25, 2.25, 0, 3.3, 54.7, 55.1, PALE);
    on(k, -2.25, 2.25, 0, 3.3, 61.4, 62.6, PALE); on(k, -2.45, 2.45, 0, 3.5, 62.6, 63, PALE);
    for (const u of [-1.8, -0.6, 0.6, 1.8]) { const [cx, sx] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; b.post(x + u * cx + 2.9 * sx, ty + u * sx - 2.9 * cx, 55.1, 61.4, 0.27, PALE, 10, 0.23); }
  }
  block(2.65, 52, 55.1, STONE); block(2.75, 61.4, 63, PALE);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(x + s * 2.2 - 0.42, ty + t * 2.2 - 0.42, 55.1, x + s * 2.2 + 0.42, ty + t * 2.2 + 0.42, 61.4, STONE);
  b.geo(new THREE.CylinderGeometry(2.7, 2.9, 1.1, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(x, ty, 63.5), STONE).post(x, ty, 64, 68.5, 0.1, '#8d959b', 6, 0.05); // flat top
  const R = 1.75, face = 5.5, cz = 51.1, spin = (geo, k) => geo.rotateZ((k * Math.PI) / 2).translate(x, ty, 0);
  for (let k = 0; k < 4; k++) b.geo(spin(new THREE.CylinderGeometry(R, R, 0.5, 36).translate(0, -face + 0.2, cz), k), GOLD).geo(spin(new THREE.TorusGeometry(R - 0.08, 0.17, 8, 36).rotateX(Math.PI / 2).translate(0, -face - 0.06, cz), k), GOLD);
  g.add(main.mesh(100), flood(shaft.mesh(100, floodlit)), flood(top.mesh(100, floodlit)), lamps(night), 
    lamps(words.year, (s) => (0.6 + 0.4 * s.glow) * Math.max(0, 1 - s.one - s.ut), true), lamps(words.one, (s) => s.glow * s.one, true), lamps(words.ut, (s) => s.glow * s.ut, true)); // the year still shows, faintly, with the lights off

  const clock = paint(256, 256, (c) => {
    c.translate(128, 128); c.fillStyle = '#c3d3c6'; c.fillRect(-128, -128, 256, 256); c.strokeStyle = c.fillStyle = '#7a4a1e'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * Math.PI) / 6); c.fillRect(-6, -112, 12, i % 3 ? 22 : 32); c.restore(); }
    c.strokeStyle = '#4a2c12';
    for (const [a, l, w] of [[(10.17 * Math.PI) / 6, 56, 15], [(10 * Math.PI) / 30, 86, 11]]) { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * l, -Math.cos(a) * l); c.stroke(); }
  });
  const dial = new THREE.MeshStandardMaterial({ map: clock, emissiveMap: clock, emissive: '#fff6e0', emissiveIntensity: 0, roughness: 0.5 }); atNight.push((s) => { dial.emissiveIntensity = s.glow * 1.7; });
  for (let k = 0; k < 4; k++) { const m = tag(new THREE.Mesh(spin(new THREE.CircleGeometry(R - 0.16, 36).rotateX(Math.PI / 2).translate(0, -face - 0.08, cz), k), dial), 100); m.castShadow = false; g.add(m); }
  const core = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#bf5700', emissiveIntensity: 0.55 }); atNight.push((s) => { core.emissiveIntensity = 0.55 - 0.45 * s.glow; core.color.setScalar(1 - 0.8 * s.glow); }); // dark behind the lit columns
  g.add(new Builder().box(x - 1.7, ty - 1.7, 55.1, x + 1.7, ty + 1.7, 61.4, '#d9681a').mesh(100, core));
  return g;
}

// Closed loop round a rounded rectangle, the same number of points at every size so rings can be joined.
function loop(hw, hh, rad, n = 18) {
  const pts = [];
  for (const [cx, cy, a0] of [[hw - rad, hh - rad, 0], [-(hw - rad), hh - rad, 1], [-(hw - rad), -(hh - rad), 2], [hw - rad, -(hh - rad), 3]])
    for (let i = 0; i <= n; i++) { const a = ((a0 + i / n) * Math.PI) / 2; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
  return pts;
}
// Seats: a ring of steps from `inner` up to `outer`; height(x, y, t) lets the sides climb higher than the ends.
function bowl(b, o, inner, outer, rows, height, colors, wall) {
  const ring = (t) => loop(...inner.map((v, i) => v + (outer[i] - v) * t)), P = ([x, y], z) => V(o.x + x, o.y + y, z);
  for (let k = 0; k < rows; k++) {
    const A = ring(k / rows), B = ring((k + 1) / rows), n = A.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, z0 = (p) => (k ? height(...p, k / rows) : 0.1), z1 = (p) => height(...p, (k + 1) / rows), color = i % 6 === 0 ? '#efe6d6' : colors[k % colors.length];
      b.quad(P(A[j], z0(A[j])), P(A[i], z0(A[i])), P(A[i], z1(A[i])), P(A[j], z1(A[j])), colors[(k + 1) % colors.length]);
      b.quad(P(A[i], z1(A[i])), P(B[i], z1(A[i])), P(B[j], z1(A[j])), P(A[j], z1(A[j])), color);
    }
  }
  const A = ring(1), n = A.length, C = loop(outer[0] + 0.9, outer[1] + 0.9, outer[2] + 0.9);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, zi = height(...A[i], 1) + 1.1, zj = height(...A[j], 1) + 1.1;
    b.quad(P(C[i], 0), P(C[j], 0), P(C[j], zj), P(C[i], zi), wall(i)).quad(P(A[j], zj - 2.4), P(A[i], zi - 2.4), P(A[i], zi), P(A[j], zj), '#f6efdf').quad(P(A[i], zi), P(C[i], zi), P(C[j], zj), P(A[j], zj), WHITE);
  }
}

function stadium() {
  const g = new THREE.Group(), o = FIELD, b = new Builder(), bulbs = new Builder();
  const climb = (x, y, t) => 1.2 + t * (9.5 + 7.5 * Math.min(1, Math.max(0, Math.abs(x) - 9) / 10)); // tall east and west stands
  bowl(b, o, [10.4, 21.4, 3], [24, 31.5, 15], 11, climb, [ORANGE, '#cf6a1c'], (i) => (i % 3 ? STONE : STONE_2));
  for (const s of [-1, 1]) for (const t of [-1, 1]) { // light towers
    const x = o.x + s * 21.5, y = o.y + t * 24.5; b.post(x, y, 0, 31, 0.5, '#e9edf0', 8, 0.3).box(x - 2.4, y - 0.4, 29.5, x + 2.4, y + 0.4, 33.5, '#f8fafb', 0.15);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) for (const f of [-0.5, 0.42]) { b.box(x - 2.05 + i * 1.1, y + f, 30 + k * 1.7, x - 1.25 + i * 1.1, y + f + 0.1, 31.3 + k * 1.7, '#fff4c4'); bulbs.box(x - 2.05 + i * 1.1, y + f - 0.06, 30 + k * 1.7, x - 1.25 + i * 1.1, y + f + 0.16, 31.3 + k * 1.7, '#fffbe6'); }
  }
  for (const s of [-1, 1]) { const y = o.y + s * 20.6; b.post(o.x, y, 0, 2.6, 0.2, '#ffd23c', 8).box(o.x - 2, y - 0.14, 2.5, o.x + 2, y + 0.14, 2.8, '#ffd23c').box(o.x - 2, y - 0.14, 2.6, o.x - 1.7, y + 0.14, 7.4, '#ffd23c').box(o.x + 1.7, y - 0.14, 2.6, o.x + 2, y + 0.14, 7.4, '#ffd23c'); }
  b.box(o.x - 11.5, o.y - 32, 8, o.x - 10.3, o.y - 30.8, 16, '#8d959b').box(o.x + 10.3, o.y - 32, 8, o.x + 11.5, o.y - 30.8, 16, '#8d959b').box(o.x - 13, o.y - 32.4, 14.5, o.x + 13, o.y - 30.4, 26, '#2a3036', 0.2);
  g.add(b.mesh(101), lamps(bulbs));

  const turf = paint(860, 1780, (c, w, h) => {
    const ez = h / 12;
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#3f8a3a' : '#489643'; c.fillRect(0, i * ez, w, ez); }
    c.fillStyle = ORANGE; c.fillRect(0, 0, w, ez); c.fillRect(0, h - ez, w, ez);
    c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10);
    for (let i = 1; i < 12; i++) c.fillRect(0, i * ez - 3, w, 6);
    for (let i = 4; i < 44; i++) for (const x of [w * 0.36, w * 0.62]) c.fillRect(x, ez + (i * ez) / 4, 18, 4);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 62px Rubik, Arial';
    for (let i = 2; i < 11; i++) { const n = String(50 - Math.abs(6 - i) * 10); for (const [x, a] of [[w * 0.13, Math.PI / 2], [w * 0.87, -Math.PI / 2]]) { c.save(); c.translate(x, i * ez); c.rotate(a); c.fillText(n, 0, 0); c.restore(); } }
    c.font = '900 128px Rubik, Arial'; c.fillText('LONGHORNS', w / 2, h - ez / 2 + 6); c.save(); c.translate(w / 2, ez / 2 - 6); c.rotate(Math.PI); c.font = '900 138px Rubik, Arial'; c.fillText('TEXAS', 0, 0); c.restore();
    longhorn(c, w / 2, h / 2 - 22, 235, '#ffffff'); longhorn(c, w / 2, h / 2 - 22, 218, ORANGE);
  });
  const field = tag(new THREE.Mesh(new THREE.PlaneGeometry(19, 39.4).translate(o.x, o.y, 0.22), matte(turf)), 101); field.castShadow = false; g.add(field);
  g.add(tag(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(loop(10.6, 21.6, 3).map(([x, y]) => new THREE.Vector2(x, y)))).translate(o.x, o.y, 0.12), new THREE.MeshStandardMaterial({ color: '#3b7f37', roughness: 0.9 })), 101));
  const screen = paint(1040, 440, (c, w, h) => { c.fillStyle = ORANGE; c.fillRect(0, 0, w, h); longhorn(c, 215, 205, 165, '#ffffff'); c.fillStyle = '#fff'; c.font = '900 190px Rubik, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TEXAS', 705, h / 2 + 10); });
  const lit = new THREE.MeshStandardMaterial({ map: screen, emissiveMap: screen, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.4 }); atNight.push((s) => { lit.emissiveIntensity = 0.25 + 0.6 * s.night; });
  for (const s of [-1, 1]) { const p = new THREE.PlaneGeometry(24.8, 10.4).rotateX(Math.PI / 2); if (s > 0) p.rotateZ(Math.PI); g.add(tag(new THREE.Mesh(p.translate(o.x, o.y - 31.4 + s * 1.03, 20.25), lit), 101)); }
  return g;
}

// Moody Center, with its roof left open in the middle so the basketball court shows.
function arena() {
  const g = new THREE.Group(), o = ARENA, b = new Builder();
  const climb = (x, y, t) => 0.8 + t * 8;
  bowl(b, o, [5.6, 8.6, 1.5], [13.2, 13.4, 8], 8, climb, ['#3b4249', ORANGE], () => GLASS);
  const at = (p, z) => V(o.x + p[0], o.y + p[1], z), ring = (A, B, za, zb, color) => A.forEach((_, i) => { const j = (i + 1) % A.length; b.quad(at(A[i], za), at(B[i], zb), at(B[j], zb), at(A[j], za), color); });
  const lip = loop(17.4, 16.6, 11), hole = loop(10.4, 11, 6);
  ring(hole, lip, 12.6, 11.6, '#f4f5f3'); ring(lip, lip, 11.6, 10.5, ORANGE); ring(lip, hole, 10.5, 11.2, '#b98a5c'); ring(hole, hole, 11.2, 12.6, '#d8dcdc');
  ring(lip, lip, 10.5, 11.6, ORANGE);
  for (let i = 0; i < 24; i++) { const p = loop(15.2, 15, 9.6)[Math.floor((i / 24) * 76)]; b.post(o.x + p[0], o.y + p[1], 0, 10.9, 0.28, '#f6efdf', 8); }
  for (const s of [-1, 1]) { const y = o.y + s * 7.3; b.post(o.x, y, 0.2, 3.4, 0.14, '#8d959b', 6).box(o.x - 0.9, y - s * 0.5 - 0.08, 2.9, o.x + 0.9, y - s * 0.5 + 0.08, 4.2, '#ffffff').geo(new THREE.TorusGeometry(0.4, 0.08, 6, 16).translate(o.x, y - s * 1, 3.2), '#ff5a36'); }
  g.add(b.mesh(102, Object.assign(plastic.clone(), { side: THREE.DoubleSide })));
  const court = paint(560, 900, (c, w, h) => {
    for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#dda868' : '#e4b276'; c.fillRect((i * w) / 20, 0, w / 20 + 1, h); }
    c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(28, 28, w - 56, h - 56); c.beginPath(); c.moveTo(28, h / 2); c.lineTo(w - 28, h / 2); c.stroke();
    for (const t of [0, 1]) { c.save(); if (t) { c.translate(w, h); c.rotate(Math.PI); } c.fillStyle = ORANGE; c.fillRect(w / 2 - 78, 28, 156, 190); c.strokeRect(w / 2 - 78, 28, 156, 190); c.beginPath(); c.arc(w / 2, 218, 78, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(w / 2, 70, 220, 0, Math.PI); c.stroke(); c.restore(); }
    longhorn(c, w / 2, h / 2 - 14, 150, ORANGE);
  });
  const floor = tag(new THREE.Mesh(new THREE.PlaneGeometry(10.6, 16.6).translate(o.x, o.y, 0.2), matte(court)), 102); floor.castShadow = false; g.add(floor);
  return g;
}

export function campus() {
  const out = new THREE.Group(); out.position.set(UT.x, UT.y, UT.z);
  out.add(...base(), speedway(), scaled(tower(), TOWER, BIG.tower), halo(), scaled(stadium(), FIELD, BIG.stadium), scaled(arena(), ARENA, BIG.arena));

  // Littlefield Fountain at the foot of the South Mall.
  const f = new Builder(), fx = MALL.x, fy = MALL.y - 26;
  f.geo(new THREE.CylinderGeometry(6, 6.3, 1.2, 36).rotateX(Math.PI / 2).translate(fx, fy, 0.6), STONE).geo(new THREE.CylinderGeometry(5.3, 5.3, 0.2, 36).rotateX(Math.PI / 2).translate(fx, fy, 1.15), '#58b2cf')
    .geo(new THREE.CylinderGeometry(2.8, 3, 1.5, 28).rotateX(Math.PI / 2).translate(fx, fy + 1, 1.6), STONE).geo(new THREE.CylinderGeometry(2.4, 2.4, 0.2, 28).rotateX(Math.PI / 2).translate(fx, fy + 1, 2.32), '#6cc3dd').post(fx, fy + 1, 2, 4.4, 0.8, '#8a7a5e', 10, 0.5);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; f.limb(V(fx + Math.cos(a) * 4.3, fy + Math.sin(a) * 4.3, 1.2), V(fx + Math.cos(a) * 3.4, fy + Math.sin(a) * 3.4, 4), 0.22, 0.06, '#e8f7fb', 6); }
  out.add(f.mesh(105));

  // Limestone halls with red tile roofs: the Six Pack along the mall, and a few to the north.
  const halls = new Builder(), hallLamps = new Builder(), lit = [hallLamps, rng(21)];
  for (const [x0, y0, x1, y1, h] of [[-68, -15, -57, -6, 9], [-68, -29, -57, -20, 9], [-23.5, -15, -14.5, -6, 9], [-23.5, -29, -14.5, -20, 9], [-62, 47, -30, 56, 10], [-24, 48, -14.5, 60, 11], [2, 58, 20, 66, 9]]) {
    halls.box(x0, y0, 0, x1, y1, h, STONE).box(x0 - 0.3, y0 - 0.3, 0, x1 + 0.3, y1 + 0.3, 0.9, STONE_2); windows(halls, x0, y0, x1, y1, 1.8, 4.3, 2.9, 1.3, lit); windows(halls, x0, y0, x1, y1, 5.6, h - 1.3, 2.9, 1.3, lit); hipRoof(halls, x0, y0, x1, y1, h + 0.5, 2.8, TILE);
  }
  out.add(halls.mesh(106), lamps(hallLamps));

  const oaks = new Builder(), green = [['#37753a', '#78b055'], ['#295f40', '#57965a'], ['#517f37', '#98bb58']];
  const spots = [[-52, -14], [-52, -26], [-52, -38], [-28, -14], [-28, -26], [-28, -38]];
  for (const y of [-64, -50, -20, -8, 8, 22, 36, 50, 64]) spots.push([-14.2, y], ...(y === -20 || y === -50 || y === 50 || y === 8 ? [] : [[2.2, y]]));
  spots.push([-66, 8], [-67, 22], [-64, 34], [-44, 62], [-30, 64], [32, 60], [64, -12], [66, 4], [60, -30], [54, -47], [8, -56], [12, -22], [-60, -44], [-24, -58], [-56, -46], [66, 34]);
  spots.forEach(([x, y], i) => { const k = 3.1 + ((i * 7) % 5) * 0.22; tree(0, x, y, { z: 0, seed: i + 300, h: k * 2.4, r: k, arms: 3, trunk: 0.45, colors: green[i % 3], into: oaks }); });
  out.add(oaks.mesh(107));
  return out;
}
