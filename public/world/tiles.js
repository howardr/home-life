// The tiles around home: plain countryside, holding a place for whatever comes next.
// Deliberately quiet and paler than home. Everything repeats, so it is all instanced and cheap to draw.
import * as THREE from 'three';
import { CENTER, HEX, SPACING, UT, corner } from './plan.js';
import { Builder, V, rng, plastic } from './builder.js';

const TOP = -8.2, GAP = 2.2, ROWS = HEX * 1.5 + GAP * 0.87;
const matte = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });

// Tree shapes, about 10 ft tall, standing on z = 0. `detail` is how smooth the leaves are.
function shapes(detail) {
  const r = rng(5), bark = '#8c6a50';
  const round = (dark, light, puffs) => {
    const b = new Builder().limb(V(0, 0, -0.3), V(0, 0, 5), 0.6, 0.4, bark, 7);
    for (const [x, y, z, k] of puffs) b.puff(x, y, z, k, dark, light, r, 0.88, detail);
    return b.geometry();
  };
  const pine = new Builder().post(0, 0, -0.3, 2, 0.5, bark, 7);
  for (let k = 0; k < 3; k++) pine.limb(V(0, 0, 1.6 + k * 2.6), V(0, 0, 5.8 + k * 2.6), 3.2 - k * 0.8, 0.05, ['#4c7f5a', '#568b63', '#63996e'][k], 12);
  return [
    round('#57885a', '#92b777', [[-1.7, 0.6, 6, 2.4], [1.8, -0.4, 6.5, 2.5], [0.1, 0.5, 8.3, 2.3]]),
    round('#6c8f4e', '#aec67d', [[-1.2, -0.5, 5.8, 2.2], [1.4, 0.6, 6.4, 2.1], [0, 0, 7.8, 1.9]]),
    pine.geometry(),
  ];
}

export function countryside() {
  const out = new THREE.Group(), r = rng(41), at = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 0, 1), tint = new THREE.Color();
  const tiles = [];
  for (let row = -4; row <= 4; row++) for (let i = -5; i <= 5; i++) {
    const x = (i + (row & 1 ? 0.5 : 0)) * SPACING, y = row * ROWS, away = Math.hypot(x, y);
    if (away > 1 && away < SPACING * 4.2 && !(row === 0 && i === 1)) tiles.push([CENTER.x + x, CENTER.y + y, away < SPACING * 1.2]);
  }
  const add = (geometry, material, list, shadow = false) => {
    const m = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, z, sx, sy, sz, turn = 0, color], i) => {
      m.setMatrixAt(i, at.compose(V(x, y, z), q.setFromAxisAngle(up, turn), V(sx, sy, sz)));
      if (color) m.setColorAt(i, tint.set(color));
    });
    m.receiveShadow = shadow; m.userData.item = 0; m.raycast = () => {}; // scenery: taps and number pins ignore it
    out.add(m);
  };

  const outline = new THREE.Shape(Array.from({ length: 6 }, (_, k) => { const [x, y] = corner(k, HEX - 0.8); return new THREE.Vector2(x - CENTER.x, y - CENTER.y); }));
  const slab = new THREE.ExtrudeGeometry(outline, { depth: 3, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 3 });
  add(slab, [matte(), matte({ color: '#c3cfb4' })], tiles.map(([x, y]) => [x, y, TOP - 3.8, 1, 1, 1, 0, ['#8dab79', '#93b07e', '#88a675', '#97b382'][Math.floor(r() * 4)]]), true);

  add(new THREE.CircleGeometry(SPACING * 4.6, 48), matte({ color: '#6d8659' }), [[CENTER.x, CENTER.y, TOP - 3.5, 1, 1, 1]]); // fills the gaps between tiles

  const near = [[], [], []], far = [[], [], []], shade = [];
  for (const [cx, cy, close] of tiles) {
    const spot = (reach) => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * reach; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };
    const clear = ([x, y]) => Math.hypot(x - CENTER.x, y - CENTER.y) > HEX + 24 && Math.hypot(x - UT.x, y - UT.y) > HEX + 10; // nothing crowding home or campus
    const kind = Math.floor(r() * 3), grove = spot(42), n = 3 + Math.floor(r() * 3), placed = [];
    for (let i = 0; i < n + 2; i++) {
      const p = i < n ? [grove[0] + (r() - 0.5) * 30, grove[1] + (r() - 0.5) * 30] : spot(58); // a small grove and two loners
      if (!clear(p) || placed.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 8)) continue;
      placed.push(p);
      const k = 0.95 + r() * 0.5;
      (close ? near : far)[i < n ? kind : Math.floor(r() * 3)].push([...p, TOP, k, k, k, r() * 6]);
      shade.push([p[0] + 2.6 * k, p[1] + 2.4 * k, TOP + 0.05, 4.6 * k, 2.9 * k, 1, 0.74]);
    }
  }
  shapes(2).forEach((g, i) => near[i].length && add(g, plastic, near[i]));
  shapes(1).forEach((g, i) => far[i].length && add(g, plastic, far[i]));
  // Painted-on shade: the real shadow map only covers home.
  add(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: '#39543a', transparent: true, opacity: 0.3, depthWrite: false }), shade);
  return out;
}
