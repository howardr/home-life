import * as THREE from 'three';
import { BED, insideHex, ground } from './plan.js';
import { Builder, V, rng, tag, put } from './builder.js';
import { suv } from './cars.js';
import { treeLights, stringLights } from './christmas.js';
import { DRIVE, YARD, STONES, GARDEN, FRONT_WALK, inside } from './plan.js';

const BARK = '#8a5a3a', LEAF = [['#37753a', '#78b055'], ['#30694a', '#66a35c'], ['#517f37', '#98bb58']], DEEP = ['#295f40', '#57965a'], OLIVE = ['#647f38', '#a9ba5c'];

// Toy tree: a fat trunk, a few arms and a puff of leaves on the end of each.
export function tree(item, x, y, { seed, h, r: R, arms = 4, colors = LEAF[0], trunk = 1, reach = 0.75, low = 0.5, into, limbs, z = ground(x, y) }) {
  const rand = rng(seed), b = into || new Builder(), fork = V(x, y, z + h * low);
  b.limb(V(x, y, z - 0.6), V(x, y, z + 1), trunk * 1.5, trunk, BARK).limb(V(x, y, z + 1), fork, trunk, trunk * 0.75, BARK);
  const turn = rand() * 6;
  for (let i = 0; i < arms; i++) {
    const a = turn + (i / arms) * Math.PI * 2, d = R * reach * (0.85 + rand() * 0.3), top = V(x + Math.cos(a) * d, y + Math.sin(a) * d, z + h * (0.74 + rand() * 0.1));
    limbs?.push([fork.clone().add(V(0, 0, -0.4)), top]);
    b.limb(fork.clone().add(V(0, 0, -0.4)), top, trunk * 0.6, trunk * 0.35, BARK, 6).puff(top.x, top.y, top.z, R * (0.5 + rand() * 0.1), ...colors, rand);
  }
  b.puff(x, y, z + h - R * 0.45, R * 0.6, ...colors, rand);
  return into ? null : b.mesh(item);
}
function shrubs(item, spots, r, colors, seed) {
  const rand = rng(seed), b = new Builder();
  for (const [x, y, k = 1] of spots) for (let i = 0; i < 3; i++) b.puff(x + (rand() - 0.5) * r, y + (rand() - 0.5) * r, ground(x, y) + r * 0.45 * k, r * k * (0.5 + rand() * 0.22), ...colors, rand);
  return b.mesh(item);
}
function blades(item, spots, { seed, h, n, colors, flop, w }) {
  const r = rng(seed), b = new Builder();
  for (const [x, y] of spots) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(), f = flop * (0.3 + r() * 0.9), z = ground(x, y);
    b.limb(V(x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, z - 0.1), V(x + Math.cos(a) * f * h, y + Math.sin(a) * f * h, z + h * (0.75 + r() * 0.4)), w, 0.02, colors[i % colors.length], 5);
  }
  return b.mesh(item);
}

// The front garden. The walk and the mulch are painted on the ground (textures.js);
// here are the stepping stones, the plants and invisible tap targets. Back row along the walk, west to east: boxwood, yucca,
// an unidentified shrub, boxwood, Texas sage.
function pot(b, x, y, k = 1) { const z = ground(x, y); b.post(x, y, z - 0.1, z + 1.25 * k, 0.55 * k, '#c4724a', 16, 0.75 * k).post(x, y, z + 1.15 * k, z + 1.35 * k, 0.8 * k, '#b5653f', 16).post(x, y, z + 1.3 * k, z + 1.33 * k, 0.68 * k, '#5a3f2c', 16); return z + 1.33 * k; }
function hotspot(item, keep) { // an invisible skin over the ground, so a painted area can be tapped
  const b = new Builder(), s = 0.5;
  for (let x = -4; x < 66; x += s) for (let y = -21; y < 0; y += s) if (keep(x + s / 2, y + s / 2)) { const p = (a, c) => V(a, c, ground(a, c) + 0.03); b.quad(p(x, y), p(x + s, y), p(x + s, y + s), p(x, y + s), '#000000'); }
  const m = b.mesh(item, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.userData.hotspot = true; m.castShadow = m.receiveShadow = false; return m;
}
function frontGarden() {
  const out = [], r = rng(160), { door, turn, gate } = STONES;
  // 160 Stepping stones: from the door straight toward the street, then on a diagonal to the front gate, and one outside it.
  const path = new Builder(), stone = ['#e4e2da', '#dcdad1', '#e9e7e0'], d = V(gate[0] - turn[0], gate[1] - turn[1], 0), len = d.length(), phi = Math.atan2(d.y, d.x);
  const slab = (x, y, a, k) => { const z = ground(x, y); path.add(new Builder().box(-1.6, -0.75, z - 0.2, 1.6, 0.75, z + 0.12, stone[k % 3], 0.06), put(x, y, a)); };
  [door[1], (door[1] + turn[1]) / 2, turn[1]].forEach((y, k) => slab(door[0], y, -Math.PI / 2, k));
  const n = Math.round(len / 2.25); d.normalize();
  for (let k = 1; k <= n + 1; k++) slab(turn[0] + d.x * len * (k / n) + (k > n ? d.x * 0.4 : 0), turn[1] + d.y * len * (k / n) + (k > n ? d.y * 0.4 : 0), phi, k);
  out.push(path.mesh(160));
  // 161 The mulch bed and 172 the brick walk: tap targets over the painted ground.
  out.push(hotspot(161, (x, y) => inside(GARDEN, x, y)), hotspot(172, (x, y) => FRONT_WALK.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1) && !(x > 21.5 && x < 27.4 && y > -2.1)));
  // 162 and 165 Boxwoods; 163 the yucca; 164 the unidentified shrub; 166 Texas sage.
  const box = (item, x, y) => { const b = new Builder(), z = ground(x, y), q = rng(item); b.puff(x, y, z + 0.85, 0.95, '#26502f', '#3f7a45', q, 0.9).puff(x + 0.3, y - 0.2, z + 1.25, 0.6, '#2c5934', '#4a8a4e', q, 0.9); return b.mesh(item); };
  out.push(box(162, 20.3, -6.5), box(165, 28.4, -6.4));
  const [yx, yy] = [22.7, -6.9], yucca = new Builder(), yz = ground(yx, yy), yr = rng(163);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, up = 0.25 + yr() * 0.75, l = 1.8 + yr() * 0.9; yucca.limb(V(yx, yy, yz + 0.3), V(yx + Math.cos(a) * l * (1 - up * 0.7), yy + Math.sin(a) * l * (1 - up * 0.7), yz + 0.4 + l * up * 1.1), 0.09, 0.01, i % 3 ? '#3d6b4c' : '#5c8a5f', 4); }
  out.push(yucca.mesh(163));
  const [ux, uy] = [25.4, -6.7], shrub = new Builder(), sz = ground(ux, uy), sr = rng(164);
  for (const [dx, dy, h, rad] of [[0, 0, 1.6, 0.85], [0.5, 0.2, 2.5, 0.7], [-0.4, 0.1, 2.3, 0.65], [0.1, -0.3, 3.1, 0.5]]) shrub.limb(V(ux, uy, sz), V(ux + dx, uy + dy, sz + h - rad), 0.06, 0.04, BARK, 5).puff(ux + dx, uy + dy, sz + h, rad, '#2f6a2a', '#5f9e46', sr, 0.95);
  out.push(shrub.mesh(164));
  const [gx, gy] = [31.6, -6.8], sage = new Builder(), gz = ground(gx, gy), gr = rng(166);
  for (let i = 0; i < 13; i++) { const a = i * 2.2, dd = 0.3 + gr() * 0.8, h = 2.4 + gr() * 1.8, tip = V(gx + Math.cos(a) * dd * 1.3, gy + Math.sin(a) * dd, gz + h); sage.limb(V(gx, gy, gz), tip, 0.05, 0.03, '#7d7a6e', 4).puff(tip.x, tip.y, tip.z - 0.3, 0.45 + gr() * 0.2, '#8e9c8c', '#c3ccbd', gr, 1.2, 1); }
  out.push(sage.mesh(166));
  // 167 Grass tufts along the garden side of the diagonal stones.
  const side = V(d.y, -d.x, 0); // the garden is to the right of the stones walking toward the gate
  out.push(blades(167, Array.from({ length: 6 }, (_, k) => { const t = (k + 0.6) / 6.4; return [turn[0] + d.x * len * t + side.x * 2.3, turn[1] + d.y * len * t + side.y * 2.3]; }), { seed: 167, h: 1.1, n: 22, colors: ['#6f8f3e', '#88a64c', '#5e7d36'], flop: 0.7, w: 0.07 }));
  // 168 Bougainvillea in a pot against the drive fence, draped over the top of it.
  const boug = new Builder(), br = rng(168), [px, py] = [19.75, -12.9], top = pot(boug, px, py), fz = ground(18.9, py) + 4.05;
  for (const [x, y, z, rad] of [[px + 0.05, py, top + 0.9, 0.7], [px - 0.15, py + 0.5, top + 1.7, 0.6], [19.2, py - 0.4, fz + 0.4, 0.55], [18.7, py + 0.3, fz + 0.2, 0.6], [18.2, py - 0.5, fz - 0.4, 0.5], [17.9, py + 0.7, fz - 0.8, 0.45], [18.5, py + 1.3, fz - 0.1, 0.45]]) {
    boug.limb(V(px, py, top), V(x, y, z), 0.05, 0.03, '#5d4a33', 4).puff(x, y, z, rad, '#3f7a3a', '#5e9a48', br, 0.9, 1);
    for (let i = 0; i < 5; i++) boug.geo(new THREE.IcosahedronGeometry(0.16 + br() * 0.1, 0).translate(x + (br() - 0.5) * rad * 1.6, y + (br() - 0.5) * rad * 1.6, z + (br() - 0.2) * rad), i % 2 ? '#d61f7a' : '#ef4f9c');
  }
  out.push(boug.mesh(168));
  // 169 The same terracotta pot by the door, with white flowers.
  const white = new Builder(), wr = rng(169), wt = pot(white, 39.55, -0.95, 0.85);
  white.puff(39.55, -0.95, wt + 0.35, 0.6, '#3f6b3a', '#5f8f4c', wr, 0.7, 1);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, dd = 0.15 + wr() * 0.4; white.geo(new THREE.IcosahedronGeometry(0.13, 0).translate(39.55 + Math.cos(a) * dd, -0.95 + Math.sin(a) * dd, wt + 0.55 + wr() * 0.35), '#fbfaf4'); }
  out.push(white.mesh(169));
  return out;
}

function trampoline(x, y) {
  const b = new Builder(), z = ground(x, y), R = 6.2, g = new THREE.Group(), N = 8;
  b.geo(new THREE.CylinderGeometry(R, R, 0.2, 32).rotateX(Math.PI / 2).translate(x, y, z + 2.6), '#2a3036');
  b.geo(new THREE.TorusGeometry(R, 0.55, 8, 36).translate(x, y, z + 2.7), '#2b7fd0').geo(new THREE.TorusGeometry(R, 0.2, 6, 36).translate(x, y, z + 8.6), '#2b7fd0');
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; b.post(x + Math.cos(a) * R, y + Math.sin(a) * R, z - 0.2, z + 8.7, 0.22, '#f2f4f5', 8); }
  b.box(x - 1.7, y + R - 0.1, z + 8, x + 1.7, y + R + 0.2, z + 10.6, '#ffffff', 0.1).geo(new THREE.TorusGeometry(0.85, 0.13, 6, 18).translate(x, y + R - 1.1, z + 8.5), '#ff5a36');
  for (const s of [-0.8, 0.8]) b.limb(V(x + s, y - R - 1.2, z), V(x + s, y - R, z + 2.6), 0.13, 0.13, '#f2f4f5');
  for (let i = 0; i < 3; i++) b.box(x - 0.8, y - R - 1 + i * 0.35, z + 0.5 + i * 0.75, x + 0.8, y - R - 0.65 + i * 0.35, z + 0.65 + i * 0.75, '#f2f4f5');
  const net = tag(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 5.6, 32, 1, true).rotateX(Math.PI / 2).translate(x, y, z + 5.7), new THREE.MeshStandardMaterial({ color: '#1f2a33', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })), 51, false);
  g.add(b.mesh(51), net);
  return g;
}

function patio() {
  const out = [], Z = -0.4;
  const smoker = new Builder().geo(new THREE.CapsuleGeometry(1.3, 2.4, 6, 16).rotateZ(Math.PI / 2).translate(0.8, 39.5, Z + 3.6), '#d5dadd').box(-1.2, 38.2, Z + 2.1, 2.8, 40.8, Z + 3.3, '#2a3036', 0.2).box(2.8, 38.4, Z + 1.5, 4.6, 40.6, Z + 3.2, '#2a3036', 0.2)
    .post(-0.8, 39.5, Z + 4.4, Z + 6.6, 0.3, '#2a3036').box(-1, 37.2, Z + 2.6, 2.6, 38.2, Z + 2.85, '#d9a566');
  for (const [a, c] of [[-1, 38.5], [2.5, 38.5], [-1, 40.5], [2.5, 40.5]]) smoker.post(a, c, Z, Z + 2.3, 0.17, '#2a3036', 8);
  out.push(smoker.mesh(42));
  // Black table, no umbrella.
  const table = new Builder().post(12, 38.6, Z, Z + 2.4, 0.2, '#25282c').post(12, 38.6, Z + 2.35, Z + 2.6, 2.2, '#2b2f34', 24);
  for (let i = 0; i < 3; i++) { const a = 0.5 + i * 2.1, x = 12 + Math.cos(a) * 3.3, y = 38.6 + Math.sin(a) * 3.3; table.box(x - 0.75, y - 0.75, Z + 0.2, x + 0.75, y + 0.75, Z + 1.5, '#51606b', 0.2); }
  out.push(table.mesh(43));
  const urn = new Builder();
  for (const [x, y] of [[4.6, 55.4], [-0.6, 57.8]]) { const z = ground(x, y); urn.box(x - 0.7, y - 0.7, z, x + 0.7, y + 0.7, z + 0.4, '#efe4cf', 0.08).post(x, y, z + 0.3, z + 0.9, 0.35, '#efe4cf').post(x, y, z + 0.9, z + 2.1, 0.5, '#f7eedc', 16, 1.1).post(x, y, z + 2.1, z + 2.35, 1.25, '#e0916b', 16); }
  out.push(urn.mesh(44));
  const zf = ground(3.4, 64), pit = new Builder().post(3.4, 64, zf + 0.9, zf + 1.6, 1, '#39424b', 20, 2).geo(new THREE.TorusGeometry(2, 0.16, 6, 24).translate(3.4, 64, zf + 1.6), '#5d6a75');
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; pit.limb(V(3.4 + Math.cos(a) * 1.7, 64 + Math.sin(a) * 1.7, zf), V(3.4 + Math.cos(a) * 1.2, 64 + Math.sin(a) * 1.2, zf + 1.3), 0.14, 0.14, '#39424b', 6); }
  for (const [dx, dy, h, c] of [[0, 0, 2.2, '#ff8a2b'], [0.5, 0.3, 1.5, '#ffc93c'], [-0.5, -0.2, 1.6, '#ff5a36']]) pit.limb(V(3.4 + dx, 64 + dy, zf + 1.5), V(3.4 + dx, 64 + dy, zf + 1.5 + h), 0.5, 0.02, c);
  out.push(pit.mesh(46));
  // Low brick edging round the bare bed under the patio pecan: a ring.
  const bed = new Builder(), n = Math.round((BED.r * 2 * Math.PI) / 0.88);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; bed.add(new Builder().box(-0.41, -0.22, Z - 0.1, 0.41, 0.22, Z + 0.55, i % 2 ? '#b0614c' : '#c2745d', 0.06), put(BED.x + Math.cos(a) * BED.r, BED.y + Math.sin(a) * BED.r, a)); }
  out.push(bed.mesh(58));
  const pots = new Builder(), r = rng(8);
  for (const [x, y, k] of [[14.6, 47.4, 1.1], [16, 34.8, 0.8]]) pots.post(x, y, Z, Z + 1.5 * k, 0.7 * k, '#e8744f', 16, 1.05 * k).puff(x, y, Z + 2.3 * k, 1.25 * k, ...LEAF[2], r);
  out.push(pots.mesh(45));
  return out;
}

const pecanArms = []; // filled by the front pecan, for its Christmas lights

export function garden() {
  const out = new THREE.Group();
  out.add(
    tree(26, 46, -8, { limbs: pecanArms, seed: 12, h: 25, r: 6.6, arms: 5, trunk: 1.15, reach: 1.05, low: 0.5, colors: LEAF[0] }),
    tree(27, 42.3, -4.6, { seed: 4, h: 8.5, r: 2.2, arms: 3, trunk: 0.3, reach: 0.6, colors: ['#a8557a', '#dd93ae'] }),
    tree(48, 13, 70, { seed: 18, h: 22, r: 6, arms: 4, trunk: 1, colors: LEAF[0] }),
    tree(57, 10.6, 32.2, { seed: 31, h: 23, r: 5.4, arms: 4, trunk: 0.9, low: 0.55, colors: LEAF[0] }),
    tree(94, -15, 12, { seed: 44, h: 20, r: 7, arms: 5, trunk: 1.4, reach: 0.95, colors: DEEP }),
    tree(56, 49, 94, { seed: 52, h: 23, r: 8, arms: 5, trunk: 1.6, reach: 0.95, colors: DEEP }),
    tree(47, 0.6, 52, { seed: 2, h: 9.5, r: 4, arms: 4, trunk: 0.5, low: 0.35, colors: DEEP }),
    tree(29, 70.5, -15, { seed: 6, h: 15, r: 5.4, arms: 4, trunk: 0.8, colors: LEAF[1] }),
  );
  out.add(treeLights(33, 46, -8, 1.15, 12.5, pecanArms));
  // 36: Christmas lights along the top of the front stone wall and both drive walls (terrain.js has the wall tops).
  const wy = YARD.street, ex = DRIVE.x1 + 0.1, wx = DRIVE.x0 - 0.2, on = 0.32;
  out.add(stringLights(36, [[V(wx, DRIVE.wideTo + 0.6, 0.35 + on), V(wx, wy, -3.9 + on)], [V(ex, -5, on), V(ex, wy, -0.8 + on), V(65, wy, -0.8 + on)]]));
  out.add(blades(52, [[-1, 84], [2, 85.3], [5, 84.5], [-1.4, 80], [1, 81.6], [8, 85.6]], { seed: 9, h: 9.5, n: 15, colors: ['#8fce3f', '#6fb535', '#b2e058'], flop: 0.22, w: 0.36 }));
  out.add(blades(25, Array.from({ length: 9 }, (_, i) => [21.5 + i * 4.8, YARD.fence - 1.8]), { seed: 14, h: 2.8, n: 16, colors: ['#f2d27c', '#e3bb5c', '#fae3a0'], flop: 0.55, w: 0.2 }));
  out.add(shrubs(49, [[8.6, 53.6, 0.9], [16.4, 55.2], [18.6, 56.6, 0.8]], 2, ['#b39a35', '#e2cf6a'], 15));
  out.add(shrubs(28, [[44.6, -1.6], [47.6, -1.5], [50.6, -1.6], [53.6, -1.5], [56.6, -1.6], [59, -1.5]], 1.3, LEAF[2], 17));
  out.add(shrubs(53, [[22, 85.6], [26.6, 85.8, 0.8], [33, 85.6], [37, 85.4, 1.1], [41, 85.6], [45.6, 85.4, 0.85], [62, 69], [62.2, 64.6, 0.85]], 2.6, LEAF[1], 19));

  const car = suv(), cx = 7.4, cy = -11.2;
  car.position.set(cx, cy, ground(cx, cy) + 0.05); car.rotation.x = Math.atan((ground(cx, cy + 5) - ground(cx, cy - 5)) / 10); out.add(car);
  out.add(trampoline(56.3, 79.6), ...patio(), ...frontGarden());
  // The city bins, lined up by the side gate.
  for (const [item, y, body, lid, k] of [[21, -3.3, '#2b7fd0', '#1f66ad', 1], [30, -5.6, '#6f4d36', '#573a27', 1], [31, -7.7, '#3f8f45', '#2f7236', 0.8]]) {
    const x = -2, z = ground(x, y), w = 0.95 * k, b = new Builder();
    b.box(x - w, y - w, z + 0.3, x + w, y + w, z + 3.6 * k, body, 0.2).box(x - w - 0.15, y - w - 0.12, z + 3.5 * k, x + w + 0.2, y + w + 0.12, z + 3.95 * k, lid, 0.14);
    for (const s of [-1, 1]) b.geo(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 14).translate(x - w + 0.1, y + s * w, z + 0.4), '#22262a');
    out.add(b.mesh(item));
  }

  // Trees on the neighbors' side of the fences.
  const woods = new Builder(), r = rng(77);
  const spots = [[-27, -15], [-11, -13], [-36, -3], [-35, 24], [-24, 33], [-12, 40], [-36, 44], [-25, 52], [-13, 62], [-32, 64], [-20, 73], [-11, 82], [2, 95], [17, 99], [32, 102],
    [84, -14], [95, -4], [80, 4], [92, 12], [76, 22], [95, 29], [85, 36], [74, 46], [92, 50], [81, 60], [93, 66], [73, 73]].filter(([x, y]) => insideHex(x, y, 4));
  spots.forEach(([x, y], i) => {
    if (i % 4 === 3) { const z = ground(x, y); woods.post(x, y, z - 0.4, z + 2, 0.5, BARK); for (let k = 0; k < 3; k++) woods.limb(V(x, y, z + 1.6 + k * 2.7), V(x, y, z + 6 + k * 2.7), 3.5 - k * 0.85, 0.05, ['#237a43', '#2d8f4c', '#3aa556'][k], 12); return; }
    const k = 3.4 + r() * 1.4; tree(0, x, y, { seed: i + 100, h: k * 2.5, r: k, arms: 3, trunk: 0.5, colors: LEAF[i % 3], into: woods });
  });
  out.add(woods.mesh(95));
  return out;
}
