// Furniture in the office (77) and the front room (65), placed by eye from photos.
// Plan feet; Z is the floor. Things are built at the origin facing -Y and stood in place with `put` where they turn.
import * as THREE from 'three';
import { Builder, V, put, tag, rng } from './builder.js';
import { rugTexture, posterTexture, frameArtTexture, framedFlagTexture, leaningArtTexture, paintingTexture } from './textures.js';
import { decoration, christmasTree } from './christmas.js';

const Z = -0.12;
const S = -Math.PI / 2, N = Math.PI / 2, E = 0, W = Math.PI; // facing street, back, right, left
const BLACK = '#25282c', WALNUT = '#a8733f', DARK = '#4a2e1e', CREAM = '#dcd0bb', LEATHER = '#8b5232', TAN = '#c99a62', GOLD = '#c9a54a', LINEN = '#f1e4c4';
const glowing = new THREE.MeshBasicMaterial({ vertexColors: true });
const mirror = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.85 });
const ball = (r, x, y, z, d = 1) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z);

// Pictures, mirrors and the TV. With the roof off the walls are cut below them, so app.js hides each one while you look at its back.
export const wallArt = [];

// A flat picture with a frame, hung on a wall at (x, y) (the wall's surface), centred at height z, facing `phi`.
function hang(item, out, { x, y, z, phi, w, h, map, frame = BLACK, border = 0.08, depth = 0.1, glass, lean = 0 }) {
  const m = put(x, y, phi, Z + z).multiply(new THREE.Matrix4().makeRotationX(-lean)), b = new Builder(), d = -depth;
  const W2 = w / 2 + border, H2 = h / 2 + border;
  b.box(-W2, d, -H2, W2, 0, -h / 2, frame).box(-W2, d, h / 2, W2, 0, H2, frame).box(-W2, d, -h / 2, -w / 2, 0, h / 2, frame).box(w / 2, d, -h / 2, W2, 0, h / 2, frame);
  b.box(-w / 2, d * 0.4, -h / 2, w / 2, 0, h / 2, '#2a2d31');
  const g = new THREE.Group(); out.add(g); wallArt.push({ g, x, y, nx: Math.cos(phi), ny: Math.sin(phi) });
  g.add(new Builder().add(b, m).mesh(item));
  if (glass) { g.add(new Builder().add(new Builder().box(-w / 2, d * 0.7, -h / 2, w / 2, d * 0.4, h / 2, glass), m).mesh(item, mirror)); return; }
  const plane = new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2).translate(0, d * 0.5, 0).applyMatrix4(m);
  const p = tag(new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map, roughness: 0.6 })), item, false); p.receiveShadow = true; g.add(p);
}

function rug(item, out, x0, y0, x1, y1, kind) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, Z + 0.07);
  const m = tag(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rugTexture(kind, x1 - x0, y1 - y0), roughness: 0.9 })), item, false); m.receiveShadow = true; out.add(m);
}

// Round-backed upholstered chair: a curved shell round the back, a deep seat, a pillow. `legs` null = a swivel base.
function barrel(fabric, legs, { r = 1.3, back = 2.55, arm = 1.95, ribs = 0 } = {}) {
  const b = new Builder(), n = 18, a0 = -0.2, a1 = Math.PI + 0.2, z0 = 0.5, ri = r - 0.42;
  const at = (a, rad, z) => V(Math.cos(a) * rad, Math.sin(a) * rad + 0.1, z), top = (a) => arm + (back - arm) * Math.max(0, Math.sin(a)) ** 1.5;
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, c = a0 + ((a1 - a0) * (i + 1)) / n, ro = (t) => r + (ribs ? 0.05 * Math.abs(Math.cos(t * ribs)) : 0);
    const na = V(Math.cos(a), Math.sin(a), 0), nc = V(Math.cos(c), Math.sin(c), 0);
    b.quad(at(a, ro(a), z0), at(c, ro(c), z0), at(c, ro(c), top(c)), at(a, ro(a), top(a)), fabric, [na, nc, nc, na])
      .quad(at(c, ri, z0), at(a, ri, z0), at(a, ri, top(a)), at(c, ri, top(c)), fabric, [nc.clone().negate(), na.clone().negate(), na.clone().negate(), nc.clone().negate()])
      .quad(at(a, ri, top(a)), at(a, ro(a), top(a)), at(c, ro(c), top(c)), at(c, ri, top(c)), fabric);
  }
  for (const a of [a0, a1]) b.quad(at(a, r, z0), at(a, ri, z0), at(a, ri, top(a)), at(a, r, top(a)), fabric);
  b.box(-r + 0.1, -r + 0.15, z0, r - 0.1, 0.4, 1.05, fabric, 0.15).box(-ri, -r + 0.1, 1.0, ri, 0.5, 1.5, fabric, 0.2)
    .box(-0.6, 0.35, 1.4, 0.6, 0.8, 2.35, fabric, 0.22);
  if (legs) for (const [x, y] of [[-0.85, -0.8], [0.85, -0.8], [-0.85, 0.9], [0.85, 0.9]]) b.limb(V(x, y, z0 + 0.05), V(x * 1.12, y * 1.1, 0), 0.1, 0.06, legs, 6);
  else b.post(0, 0.05, 0, z0, 0.9, '#3b2a20', 16);
  return b;
}

function office(out) {
  // 120 Desk, lowered to sitting height, under the small front window: lamp on the left, a light bar on the monitor.
  const desk = new Builder(), top = 2.42, mx = 19.7, my = 1.3, zt = Z + top, bar = zt + 1.72;
  desk.box(17.95, 0.75, zt - 0.12, 21.45, 3.15, zt, WALNUT, 0.04);
  for (const x of [18.25, 21.15]) desk.box(x - 0.11, 1.3, Z + 0.14, x + 0.11, 2.6, zt - 0.12, BLACK).box(x - 0.14, 0.9, Z, x + 0.14, 3.0, Z + 0.14, BLACK);
  desk.box(18.25, 1.9, zt - 0.4, 21.15, 2.0, zt - 0.14, BLACK);
  desk.box(mx - 0.35, my - 0.3, zt, mx + 0.35, my + 0.2, zt + 0.05, BLACK).box(mx - 0.06, my - 0.2, zt, mx + 0.06, my - 0.08, zt + 0.8, BLACK)
    .box(mx - 1.05, my - 0.08, zt + 0.45, mx + 1.05, my + 0.02, zt + 1.65, BLACK, 0.03).box(mx - 1.0, my + 0.02, zt + 0.5, mx + 1.0, my + 0.04, zt + 1.6, '#34495c')
    .box(mx - 0.12, my - 0.1, zt + 1.62, mx + 0.12, my + 0.12, bar, BLACK).limb(V(mx - 0.8, my + 0.12, bar), V(mx + 0.8, my + 0.12, bar), 0.07, 0.07, '#2c2f33', 8);
  desk.box(mx - 0.5, 2.1, zt, mx + 0.5, 2.55, zt + 0.04, '#e9e9e6', 0.02).box(mx + 0.75, 2.2, zt, mx + 1.0, 2.6, zt + 0.03, '#d8d8d4', 0.02); // keyboard, trackpad
  const lx = 21.1, ly = 1.15, elbow = V(21.15, 1.05, zt + 1.75), head = V(20.95, 1.95, zt + 1.6); // desk lamp on the left, on the back edge beside the monitor, reaching over the desk
  desk.post(lx, ly, zt, zt + 0.06, 0.24, BLACK, 16).limb(V(lx, ly, zt + 0.06), elbow, 0.04, 0.04, BLACK, 6)
    .limb(elbow, head, 0.04, 0.04, BLACK, 6).limb(head, head.clone().add(V(-0.08, 0.12, -0.3)), 0.07, 0.22, BLACK, 10);
  out.add(desk.mesh(120));
  const light = new Builder().box(mx - 0.75, my + 0.14, bar - 0.08, mx + 0.75, my + 0.2, bar - 0.06, '#fff4d6').geo(ball(0.13, head.x - 0.07, head.y + 0.11, head.z - 0.3), '#fff4d6');
  const lit = light.mesh(120, glowing); lit.castShadow = false; out.add(lit);
  const pool = tag(new THREE.Mesh(new THREE.CircleGeometry(1, 32).scale(1.25, 0.7, 1).translate(mx, 2.05, zt + 0.006),
    new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.4, depthWrite: false })), 120, false); // the light bar shining on the desk
  pool.raycast = () => {}; out.add(pool);

  // 121 Desk chair, black mesh, pulled up to the desk.
  const chair = new Builder();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, f = V(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.12); chair.limb(V(0, 0, 0.25), f, 0.07, 0.05, BLACK, 5).geo(ball(0.1, f.x, f.y, 0.08), BLACK); }
  chair.post(0, 0, 0.2, 1.4, 0.08, '#6b7178', 8).box(-0.85, -0.85, 1.35, 0.85, 0.75, 1.62, BLACK, 0.12).box(-0.12, 0.65, 1.5, 0.12, 0.85, 2.05, BLACK)
    .box(-0.8, 0.72, 1.95, 0.8, 0.95, 3.7, '#33373c', 0.15);
  for (const s of [-1, 1]) chair.box(s * 0.82, -0.1, 1.6, s * 0.92, 0.1, 2.25, BLACK).box(s * 0.98, -0.45, 2.2, s * 0.78, 0.4, 2.32, BLACK, 0.05);
  out.add(new Builder().add(chair, put(19.8, 4.5, S, Z)).mesh(121));

  // 122 Low black bookcase on the west wall, cubbies full of papers, the orange lamp on top.
  const bc = new Builder(), r = rng(122), bx0 = 17.8, bx1 = 19.15, by0 = 4.4, by1 = 9.9, bh = 2.75;
  bc.box(bx0, by0, Z, bx1, by1, Z + 0.15, BLACK).box(bx0, by0, Z + bh - 0.12, bx1 + 0.03, by1, Z + bh, BLACK).box(bx0, by0, Z, bx0 + 0.08, by1, Z + bh, BLACK).box(bx0, by0, Z + 1.38, bx1, by1, Z + 1.48, BLACK);
  for (let k = 0; k <= 3; k++) { const y = by0 + 0.06 + (k * (by1 - by0 - 0.12)) / 3; bc.box(bx0, y - 0.06, Z, bx1, y + 0.06, Z + bh, BLACK); }
  for (let k = 0; k < 3; k++) for (const [z0, z1] of [[Z + 0.15, Z + 1.38], [Z + 1.48, Z + bh - 0.12]]) {
    let y = by0 + 0.2 + (k * (by1 - by0)) / 3; const end = by0 + ((k + 1) * (by1 - by0)) / 3 - 0.15;
    while (y < end - 0.15) { const t = 0.1 + r() * 0.25, hgt = (z1 - z0) * (0.55 + r() * 0.35); bc.box(bx0 + 0.15, y, z0, bx0 + 0.95, Math.min(end, y + t), z0 + hgt, ['#f2f0ea', '#d8d2c2', '#9aa7b4', '#c9b48a', '#e7e2d6'][Math.floor(r() * 5)]); y += t + 0.03; }
  }
  const ol = V(18.45, 4.85, Z + bh), oh = V(18.85, 5.35, Z + bh + 1.65);
  bc.post(ol.x, ol.y, ol.z, ol.z + 0.08, 0.25, BLACK, 12).limb(ol, V(18.3, 5.1, Z + bh + 1.3), 0.035, 0.035, '#c88a2a', 6).limb(V(18.3, 5.1, Z + bh + 1.3), oh, 0.035, 0.035, '#c88a2a', 6).geo(ball(0.3, oh.x, oh.y + 0.1, oh.z - 0.1, 2), '#f08a1c');
  for (const [y, w, c] of [[6.4, 0.7, '#3a3a3a'], [7.3, 0.55, '#b57a4a'], [8.6, 0.45, '#d9c9a8']]) bc.box(18.25, y, Z + bh, 18.4, y + w, Z + bh + w * 0.8, c);
  out.add(bc.mesh(122));

  // 123 The framed flag over the bookcase.
  hang(123, out, { x: 17.75, y: 7.15, z: 4.45, phi: E, w: 3.5, h: 2.45, map: framedFlagTexture(), frame: GOLD, border: 0.18, depth: 0.14 });

  // 124 Book tower in the northwest corner, a football on top.
  const tower = new Builder(), tr = rng(124), tx = 18.4, ty = 11.25;
  tower.post(tx, ty, Z, Z + 6.2, 0.045, BLACK, 6).box(tx - 0.3, ty - 0.3, Z, tx + 0.3, ty + 0.3, Z + 0.05, BLACK);
  for (let z = Z + 0.3; z < Z + 5.9;) {
    const stack = 2 + Math.floor(tr() * 4);
    for (let i = 0; i < stack; i++) { if (z + 0.26 > Z + 2.94 && z < Z + 3.72) z = Z + 3.72; const t = 0.1 + tr() * 0.16, w = 0.35 + tr() * 0.15, d = 0.28 + tr() * 0.08, dx = (tr() - 0.5) * 0.1; tower.box(tx - w + dx, ty - d, z, tx + w + dx, ty + d, z + t, ['#c0392b', '#e8e2d0', '#2d4a7a', '#d9a441', '#1f1f1f', '#6c8f6a', '#b5523b'][Math.floor(tr() * 7)]); z += t; }
    z += 0.12;
  }
  tower.box(tx - 0.36, ty - 0.36, Z + 2.92, tx + 0.36, ty + 0.36, Z + 3.0, BLACK); // a shelf for the Sonos rear (134), level with the chest top
  tower.geo(new THREE.SphereGeometry(0.28, 14, 10).scale(1.6, 1, 1).translate(tx, ty, Z + 6.5), '#f0e9dc').box(tx - 0.18, ty - 0.03, Z + 6.76, tx + 0.18, ty + 0.03, Z + 6.8, '#bf5700');
  out.add(tower.mesh(124));

  // 125 Two cream armchairs facing the fireplace; 126 the leather ottoman.
  const chairs = new Builder(), cream = barrel(CREAM, '#d8b27a');
  for (const [x, y, fx, fy] of [[22.7, 7.7, 24.0, 1.8], [26.3, 7.7, 24.9, 1.8]]) chairs.add(cream, put(x, y, Math.atan2(fy - y, fx - x), Z));
  out.add(chairs.mesh(125));
  const ott = new Builder().box(23.3, 3.55, Z + 0.22, 25.6, 5.65, Z + 1.45, LEATHER, 0.28); // between the chairs and the fireplace
  for (const [x, y] of [[23.5, 3.75], [25.4, 3.75], [23.5, 5.45], [25.4, 5.45]]) ott.post(x, y, Z, Z + 0.24, 0.1, '#3a2418', 8);
  out.add(ott.mesh(126));

  // 127 The office rug.
  rug(127, out, 20.6, 3.3, 27.8, 10.5, 'office');

  // 128 Frame TV over the fireplace; 129 the fireplace screen and tools.
  hang(128, out, { x: 24.45, y: 1.8, z: 5.15, phi: N, w: 3.9, h: 2.2, map: frameArtTexture(), frame: '#1d1f22', border: 0.06, depth: 0.12 });
  const fire = new Builder(), iron = '#2b2a28', sz = Z + 0.24;
  const panel = (a, b) => { // one panel of the folding screen: frame and a lattice
    for (const [p, q] of [[V(a.x, a.y, sz), V(b.x, b.y, sz)], [V(a.x, a.y, sz + 2.3), V(b.x, b.y, sz + 2.3)], [V(a.x, a.y, sz), V(a.x, a.y, sz + 2.3)], [V(b.x, b.y, sz), V(b.x, b.y, sz + 2.3)]]) fire.limb(p, q, 0.04, 0.04, iron, 5);
    for (let i = 1; i < 5; i++) { const t = i / 5, p = a.clone().lerp(b, t); fire.limb(V(p.x, p.y, sz), V(p.x, p.y, sz + 2.3), 0.015, 0.015, iron, 4); }
    for (let i = 1; i < 5; i++) fire.limb(V(a.x, a.y, sz + i * 0.46), V(b.x, b.y, sz + i * 0.46), 0.015, 0.015, iron, 4);
  };
  panel(V(22.0, 2.2, 0), V(22.7, 2.75, 0)); panel(V(22.7, 2.75, 0), V(26.2, 2.75, 0)); panel(V(26.2, 2.75, 0), V(26.9, 2.2, 0));
  const st = V(21.6, 2.45, sz);
  fire.post(st.x, st.y, sz, sz + 0.08, 0.3, iron, 10).limb(st, V(st.x, st.y, sz + 2.7), 0.04, 0.04, iron, 6).geo(ball(0.08, st.x, st.y, sz + 2.75), iron);
  for (const [dx, dy] of [[0.18, 0], [-0.1, 0.15], [-0.1, -0.15]]) fire.limb(V(st.x + dx, st.y + dy, sz + 2.4), V(st.x + dx * 1.2, st.y + dy * 1.2, sz + 0.25), 0.025, 0.025, iron, 4);
  out.add(fire.mesh(129));
  // 156 Three needlepoint stockings hung off the rail of the fireplace screen (Christmas only).
  const socks = new Builder(), rail = sz + 2.3, sy = 2.8;
  for (const [x, body, pattern, toe] of [[23.25, '#efe6cf', '#2f6b3a', '#b8202c'], [24.4, '#b8202c', '#efe6cf', '#2f6b3a'], [25.55, '#22335c', '#f4f1ea', '#b8202c']]) {
    socks.box(x - 0.24, sy, rail - 0.3, x + 0.24, sy + 0.16, rail + 0.02, '#f7f3ea', 0.04) // cuff
      .box(x - 0.2, sy + 0.02, rail - 1.45, x + 0.2, sy + 0.14, rail - 0.3, body, 0.05) // leg
      .box(x - 0.2, sy + 0.02, rail - 1.75, x + 0.42, sy + 0.14, rail - 1.35, body, 0.12) // foot, toes pointing east
      .box(x + 0.22, sy + 0.01, rail - 1.73, x + 0.44, sy + 0.15, rail - 1.37, toe, 0.06)
      .box(x - 0.1, sy - 0.01, rail - 1.05, x + 0.1, sy + 0.15, rail - 0.55, pattern, 0.04) // the picture on the front
      .limb(V(x - 0.12, sy + 0.08, rail + 0.02), V(x - 0.12, sy + 0.08, rail + 0.12), 0.02, 0.02, '#2b2a28', 4);
  }
  out.add(decoration(socks.mesh(156)));

  // 130 The painted chest by the kitchen door; 131 the mirror above it.
  const chest = new Builder(), cx0 = 23.7, cx1 = 27.7, cy = 10.4;
  chest.box(cx0, cy, Z + 0.25, cx1, 11.88, Z + 2.85, '#b9cfae').box(cx0 - 0.06, cy - 0.06, Z + 2.85, cx1 + 0.06, 11.9, Z + 3.0, '#1f2023', 0.03).box(cx0, cy, Z, cx1, 11.88, Z + 0.25, '#1f2023');
  for (let k = 0; k < 3; k++) {
    const z0 = Z + 0.4 + k * 0.82;
    chest.box(cx0 + 0.15, cy - 0.03, z0, cx1 - 0.15, cy, z0 + 0.68, '#1f2023');
    for (let i = 0; i < 4; i++) chest.box(cx0 + 0.6 + i * 0.95, cy - 0.05, z0 + 0.25 + (i % 2) * 0.12, cx0 + 0.85 + i * 0.95, cy - 0.02, z0 + 0.38 + (i % 2) * 0.12, '#d4b05a');
    for (const x of [cx0 + 1.2, cx1 - 1.2]) chest.geo(ball(0.06, x, cy - 0.07, z0 + 0.34), '#d4b05a');
  }
  out.add(chest.mesh(130));
  hang(131, out, { x: 25.7, y: 11.9, z: 4.85, phi: S, w: 2.2, h: 2.7, frame: '#1d1f22', border: 0.1, depth: 0.1, glass: '#e4edf0' });
}

function frontRoom(out) {
  // 140 Console table on the west wall: drawers, a low shelf of records, two lamps and the record player.
  const con = new Builder(), x0 = 28.75, x1 = 30.2, y0 = 13.3, y1 = 19.7, zt = Z + 2.75;
  con.box(x0 + 0.02, y0, zt - 0.15, x1 + 0.05, y1, zt, DARK, 0.03).box(x0 + 0.05, y0 + 0.1, zt - 0.7, x1, y1 - 0.1, zt - 0.15, '#56362a');
  for (let i = 1; i < 3; i++) con.box(x1, y0 + i * ((y1 - y0) / 3) - 0.02, zt - 0.68, x1 + 0.02, y0 + i * ((y1 - y0) / 3) + 0.02, zt - 0.17, '#2e1c13');
  for (let i = 0; i < 3; i++) con.geo(ball(0.06, x1 + 0.05, y0 + (i + 0.5) * ((y1 - y0) / 3), zt - 0.42), '#c9a54a');
  for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15]) for (const x of [x0 + 0.15, x1 - 0.15]) con.post(x, y, Z, zt - 0.7, 0.09, DARK, 8);
  con.box(x0 + 0.1, y0 + 0.1, Z + 0.35, x1 - 0.05, y1 - 0.1, Z + 0.45, DARK);
  for (let i = 0; i < 14; i++) con.box(x0 + 0.3, 16.6 + i * 0.07, Z + 0.45, x0 + 1.25, 16.64 + i * 0.07, Z + 1.4, ['#1f2a44', '#c23b2e', '#e0d4b8', '#2b2b2b', '#4d7a9c'][i % 5]);
  for (const [y, base] of [[13.95, GOLD], [19.05, '#1e1e1e']]) {
    const lx = 29.45;
    if (base === GOLD) con.limb(V(lx, y, zt), V(lx, y, zt + 0.9), 0.3, 0.12, base, 6); else con.geo(ball(0.36, lx, y, zt + 0.36, 2), base);
    con.post(lx, y, zt + 0.7, zt + 0.95, 0.04, '#8a7a5a', 6).post(lx, y, zt + 0.95, zt + 1.85, 0.62, LINEN, 20, 0.48);
  }
  con.box(29.0, 15.85, zt, 30.0, 17.15, zt + 0.28, '#2a2a2d', 0.04).post(29.5, 16.45, zt + 0.28, zt + 0.32, 0.44, '#8d9399', 24).post(29.5, 16.45, zt + 0.32, zt + 0.33, 0.4, '#1b1b1b', 24)
    .limb(V(29.85, 17.0, zt + 0.36), V(29.55, 16.6, zt + 0.36), 0.025, 0.025, '#c9ccd0', 4);
  for (const [y, c] of [[14.7, '#c9a54a'], [15.2, '#5a3a28'], [18.0, '#c9a54a']]) con.box(29.3, y, zt, 29.42, y + 0.4, zt + 0.5, c);
  out.add(con.mesh(140));

  // 141 Mirror over the console; 142 four South by San José posters round it.
  hang(141, out, { x: 28.75, y: 16.5, z: 4.75, phi: E, w: 3.1, h: 2.3, frame: '#2b2b2b', border: 0.06, depth: 0.08, glass: '#e4edf0' });
  let k = 0;
  for (const y of [13.25, 19.75]) for (const z of [4.2, 6.7]) hang(142, out, { x: 28.75, y, z, phi: E, w: 1.7, h: 2.35, map: posterTexture(k++), border: 0.06 });

  // 143 The poster wall on the east side: more South by San José posters in a mosaic.
  const mosaic = [[16.9, 6.6, 1.7, 2.3], [19.0, 6.7, 1.7, 2.4], [21.1, 6.6, 1.7, 2.3], [23.2, 6.7, 1.7, 2.4], [25.4, 6.5, 2.1, 1.7],
    [16.9, 4.3, 1.6, 1.8], [18.9, 4.2, 1.7, 2.0], [20.9, 4.3, 1.6, 1.8], [23.0, 4.2, 1.7, 2.0], [25.3, 4.2, 1.9, 1.6]];
  for (const [y, z, w, h] of mosaic) hang(143, out, { x: 40.2, y, z, phi: W, w, h, map: posterTexture(k++), border: 0.06 });

  // 144 Love seat against the east wall; 145 the brown coffee table in front of it; 146 the leather chair north of the table.
  const seat = new Builder(), fab = '#9e9686';
  seat.box(-2.6, -1.45, 0.3, 2.6, 1.45, 1.3, fab, 0.2).box(-2.15, -1.4, 1.2, -0.02, 0.85, 1.75, fab, 0.2).box(0.02, -1.4, 1.2, 2.15, 0.85, 1.75, fab, 0.2)
    .box(-2.6, 0.75, 1.2, 2.6, 1.45, 3.0, fab, 0.32).box(-2.6, -1.45, 1.2, -2.12, 1.45, 2.35, fab, 0.2).box(2.12, -1.45, 1.2, 2.6, 1.45, 2.35, fab, 0.2)
    .box(-1.85, 0.4, 1.7, -0.35, 0.85, 2.85, '#ece3d2', 0.22).box(0.35, 0.4, 1.7, 1.85, 0.85, 2.85, '#ece3d2', 0.22);
  for (const [x, y] of [[-2.4, -1.25], [2.4, -1.25], [-2.4, 1.25], [2.4, 1.25]]) seat.post(x, y, 0, 0.3, 0.1, '#3a2a20', 8);
  out.add(new Builder().add(seat, put(38.75, 20.6, W, Z)).mesh(144));
  const table = new Builder();
  table.box(33.9, 16.5, Z + 1.18, 36.1, 20.7, Z + 1.42, '#5a3b27', 0.05).box(34.2, 16.95, Z, 35.8, 17.25, Z + 1.18, '#4b3020').box(34.2, 19.95, Z, 35.8, 20.25, Z + 1.18, '#4b3020')
    .box(34.6, 18.2, Z + 1.42, 35.4, 19.0, Z + 1.5, '#2f3a4a').geo(new THREE.CylinderGeometry(0.22, 0.18, 0.5, 12).rotateX(Math.PI / 2).translate(35.1, 19.6, Z + 1.67), '#cfe3d2').geo(ball(0.32, 35.1, 19.6, Z + 2.05), '#8fbf6a');
  out.add(new Builder().add(table, new THREE.Matrix4().makeTranslation(0, 2, 0)).mesh(145)); // moved north to make room for the chair
  out.add(new Builder().add(barrel(TAN, null, { r: 1.35, back: 2.5, arm: 2.2, ribs: 7 }), put(35.0, 16.4, N, Z)).mesh(146)); // south of the coffee table, facing north

  // 147 Square table with four chairs; 148 the red rug under it, the love seat, coffee table and chair.
  const dine = new Builder(), tx = 36.4, ty = 26.5, half = 1.65, wood = '#3e2a1d';
  dine.box(tx - half, ty - half, Z + 2.35, tx + half, ty + half, Z + 2.5, wood, 0.04).box(tx - half + 0.2, ty - half + 0.2, Z + 2.05, tx + half - 0.2, ty + half - 0.2, Z + 2.35, wood);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = tx + sx * (half - 0.3), y = ty + sy * (half - 0.3);
    dine.post(x, y, Z, Z + 2.05, 0.13, wood, 8).geo(ball(0.2, x, y, Z + 0.9), wood);
  }
  dine.box(tx - 1.2, ty - 1.2, Z + 2.5, tx + 1.2, ty + 0.4, Z + 2.52, '#c9b48a').post(tx - 0.4, ty - 0.2, Z + 2.52, Z + 3.1, 0.25, '#efe9dc', 12);
  const side = new Builder(), rush = '#b59b6b';
  side.box(-0.75, -0.7, 1.45, 0.75, 0.7, 1.62, rush, 0.05);
  for (const [x, y, h] of [[-0.65, -0.6, 1.5], [0.65, -0.6, 1.5], [-0.65, 0.62, 3.5], [0.65, 0.62, 3.5]]) side.post(x, y, 0, h, 0.07, wood, 6);
  for (let i = 0; i < 4; i++) side.box(-0.6, 0.58, 2.0 + i * 0.4, 0.6, 0.66, 2.2 + i * 0.4, wood);
  for (const [dx, dy, phi] of [[0, -2.3, N], [0, 2.3, S], [-2.3, 0, E], [2.3, 0, W]]) dine.add(side, put(tx + dx, ty + dy, phi, Z));
  out.add(dine.mesh(147));
  rug(148, out, 32.4, 14.9, 39.95, 28.7, 'red');

  // 149 The big rug by the front door.
  rug(149, out, 29.5, 1.9, 39.3, 10.7, 'entry');

  // 150 Small table by the front window, a little framed picture leaning on it.
  const st = new Builder(), sz = Z + 2.45;
  st.box(32.6, 0.75, sz - 0.1, 34.4, 1.95, sz, DARK, 0.03); // between the window and the door
  for (const [x, y] of [[32.75, 0.9], [34.25, 0.9], [32.75, 1.8], [34.25, 1.8]]) { st.post(x, y, Z, sz - 0.1, 0.06, DARK, 6); for (let i = 0; i < 6; i++) st.geo(ball(0.09, x, y, Z + 0.25 + i * 0.36, 1), DARK); }
  st.box(32.75, 0.9, Z + 0.4, 34.25, 1.8, Z + 0.47, DARK);
  out.add(st.mesh(150));
  hang(150, out, { x: 33.5, y: 0.85, z: 3.3, phi: N, w: 1.2, h: 1.35, map: leaningArtTexture(), frame: GOLD, border: 0.12, depth: 0.08, lean: 0.12 });

  // 151 The big painting leaning on the east wall between the hallway door and the closet; 154 the upholstered bench in front of it.
  hang(151, out, { x: 40.05, y: 8.1, z: 4.3, phi: W, w: 3.6, h: 5.5, map: paintingTexture(), frame: '#9a7a3c', border: 0.2, depth: 0.15, lean: 0.05 });
  const bench = new Builder(), bx0 = 38.2, bx1 = 39.95, by0 = 5.45, by1 = 10.75, oat = '#e9e1d0';
  bench.box(bx0, by0, Z + 0.55, bx1, by1, Z + 1.05, oat, 0.12).box(bx0 + 0.04, by0 + 0.04, Z + 1.0, bx1 - 0.04, by1 - 0.04, Z + 1.5, '#efe8d9', 0.2);
  for (const [x, y] of [[bx0 + 0.2, by0 + 0.25], [bx1 - 0.2, by0 + 0.25], [bx0 + 0.2, by1 - 0.25], [bx1 - 0.2, by1 - 0.25]]) bench.post(x, y, Z, Z + 0.58, 0.06, '#2e2620', 6);
  out.add(bench.mesh(154));

  // 152 Blue patterned chair at the north end of the console.
  const blue = new Builder();
  blue.box(-0.8, -0.8, 1.2, 0.8, 0.75, 1.65, '#2f4f86', 0.12).box(-0.75, 0.55, 1.6, 0.75, 0.85, 3.3, '#2f4f86', 0.12);
  for (let i = 0; i < 4; i++) blue.box(-0.55 + i * 0.36, -0.82, 1.3, -0.45 + i * 0.36, 0.7, 1.67, '#e8e2d4').box(-0.55 + i * 0.36, 0.52, 1.8, -0.45 + i * 0.36, 0.87, 3.1, '#e8e2d4');
  for (const [x, y] of [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]]) blue.post(x, y, 0, 1.2, 0.07, DARK, 6);
  out.add(new Builder().add(blue, put(29.85, 21.1, E, Z)).mesh(152));

  // 153 Christmas on the console: a paper chain swagged across the front, two poinsettias.
  const chain = new Builder(), cr = rng(153), colors = ['#c8202c', '#2f8f45', '#f2c230'], link = new THREE.TorusGeometry(0.085, 0.025, 4, 8);
  const swag = (a, b, sag) => { const n = Math.round(a.distanceTo(b) / 0.13); for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.z -= Math.sin(t * Math.PI) * sag; chain.geo(link.clone().rotateZ(i % 2 ? 0 : Math.PI / 2).rotateY(i % 2 ? Math.PI / 2 : 0).translate(p.x, p.y, p.z), colors[i % 3]); } };
  const fx = x1 + 0.12, hz = zt - 0.2;
  for (let i = 0; i < 4; i++) swag(V(fx, y0 + 0.2 + i * 1.55, hz), V(fx, y0 + 0.2 + (i + 1) * 1.55, hz), 0.75);
  swag(V(fx, y0 + 0.2, hz), V(fx, y0 + 0.2, Z + 0.6), 0); swag(V(fx, y1 - 0.1, hz), V(fx, y1 - 0.1, Z + 0.6), 0);
  for (const y of [15.15, 17.85]) {
    chain.post(29.45, y, zt, zt + 0.45, 0.22, '#d9a83a', 12, 0.27);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + cr(), d = 0.25 + cr() * 0.1; chain.limb(V(29.45, y, zt + 0.75), V(29.45 + Math.cos(a) * d * 1.8, y + Math.sin(a) * d * 1.8, zt + 0.75 + cr() * 0.25), 0.16, 0.03, i % 3 ? '#c4142a' : '#2f6b34', 4); }
    chain.geo(ball(0.08, 29.45, y, zt + 0.85), '#f2c230');
  }
  out.add(decoration(chain.mesh(153)));

  // 155 The Christmas tree at the office corner, in front of the end of the painted chest, its skirt on the edge of the entry rug.
  out.add(christmasTree(155, 29.4, 10.3, Z));
}

export function furniture() {
  const out = new THREE.Group();
  office(out); frontRoom(out);
  return out;
}
