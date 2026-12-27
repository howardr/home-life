import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BASE, corner, insideHex, YARD, DRIVE, ROAD, BACK_WALL, PATIO_WALL, ground } from './plan.js';
import { Builder, V, tag } from './builder.js';
import { groundTexture, stoneTexture, plankTexture, wireTexture } from './textures.js';
import { lawnGround } from './lawn.js';

const FLOOR = -9;
const matte = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });

// Grid lines every couple of feet, doubled up wherever the ground steps, so edges stay crisp.
function lines(from, to, step, breaks) {
  const out = new Set();
  for (let v = from; v <= to; v += step) out.add(+v.toFixed(3));
  for (const b of breaks) { out.add(b - 0.02); out.add(b + 0.02); }
  out.add(to);
  return [...out].sort((a, b) => a - b);
}

const BREAKS = { x: [YARD.left, DRIVE.x0, DRIVE.x1, YARD.right], y: [ROAD.y0, ROAD.y1, YARD.street, DRIVE.wideTo, 0, 52] };

// Keep the part of a polygon that lies inside the hex.
function trim(poly) {
  for (let k = 0; k < 6 && poly.length; k++) {
    const [ax, ay] = corner(k), [bx, by] = corner(k + 1), out = [];
    const d = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = d(p), dq = d(q), cross = () => { const t = dp / (dp - dq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) out.push(cross());
    });
    poly = out;
  }
  return poly;
}

function surface() {
  const xs = lines(BASE.x0, BASE.x1, 1.6, BREAKS.x), ys = lines(BASE.y0, BASE.y1, 1.6, BREAKS.y), pos = [], nor = [], uv = [], n = V(0, 0, 1);
  const put = ([x, y]) => {
    pos.push(x, y, ground(x, y)); uv.push((x - BASE.x0) / (BASE.x1 - BASE.x0), (y - BASE.y0) / (BASE.y1 - BASE.y0));
    const e = 0.6; n.set(ground(x - e, y) - ground(x + e, y), ground(x, y - e) - ground(x, y + e), e * 2).normalize();
    if (n.z < 0.8) n.set(0, 0, 1); // a step, not a slope
    nor.push(n.x, n.y, n.z);
  };
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
    let cell = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
    if (!cell.every(([x, y]) => insideHex(x, y))) cell = trim(cell);
    for (let k = 1; k + 1 < cell.length; k++) { put(cell[0]); put(cell[k]); put(cell[k + 1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = tag(new THREE.Mesh(g, lawnGround(matte({ map: groundTexture() }))), 0);
  m.castShadow = false; m.userData.ground = true;

  // Cut edge of the tile: a grass lip over white plastic.
  const edge = new Builder();
  for (let k = 0; k < 6; k++) {
    const a = corner(k), b = corner(k + 1), ts = new Set(Array.from({ length: 61 }, (_, i) => i / 60));
    for (const [axis, list] of [[0, BREAKS.x], [1, BREAKS.y]]) for (const v of list) for (const s of [-0.02, 0.02]) { const t = (v + s - a[axis]) / (b[axis] - a[axis]); if (t > 0 && t < 1) ts.add(t); }
    const line = [...ts].sort((p, q) => p - q), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i + 1 < line.length; i++) {
      const p = at(line[i]), q = at(line[i + 1]), zp = ground(...p), zq = ground(...q);
      const lip = (p[1] + q[1]) / 2 < YARD.street && (p[1] + q[1]) / 2 > ROAD.y0 - 5.5 ? '#8d959b' : '#477f37';
      edge.quad(V(...p, FLOOR - 3), V(...q, FLOOR - 3), V(...q, zq - 0.9), V(...p, zp - 0.9), '#f3f1ec').quad(V(...p, zp - 0.9), V(...q, zq - 0.9), V(...q, zq), V(...p, zp), lip);
    }
  }
  return [m, edge.mesh(0)];
}

// Upright slab from a to b whose texture is laid out in feet. Top and bottom can slope.
function slab(a, b, thick, [za0, za1], [zb0, zb1], tile, material) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (-(b[1] - a[1]) / len) * (thick / 2), ny = ((b[0] - a[0]) / len) * (thick / 2);
  const P = (p, side, z) => [p[0] + nx * side, p[1] + ny * side, z];
  const pos = [], uv = [];
  const face = (v, t) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); uv.push(t[i][0] / tile[0], t[i][1] / tile[1]); } };
  face([P(a, -1, za0), P(b, -1, zb0), P(b, -1, zb1), P(a, -1, za1)], [[0, za0], [len, zb0], [len, zb1], [0, za1]]);
  face([P(b, 1, zb0), P(a, 1, za0), P(a, 1, za1), P(b, 1, zb1)], [[len, zb0], [0, za0], [0, za1], [len, zb1]]);
  face([P(a, -1, za1), P(b, -1, zb1), P(b, 1, zb1), P(a, 1, za1)], [[0, 0.1], [len, 0.1], [len, 0.85], [0, 0.85]]);
  face([P(a, 1, za0), P(a, -1, za0), P(a, -1, za1), P(a, 1, za1)], [[0, za0], [thick, za0], [thick, za1], [0, za1]]);
  face([P(b, -1, zb0), P(b, 1, zb0), P(b, 1, zb1), P(b, -1, zb1)], [[0, zb0], [thick, zb0], [thick, zb1], [0, zb1]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

export function terrain() {
  const out = new THREE.Group();
  out.add(...surface());
  const add = (item, ...meshes) => { for (const m of meshes) out.add(tag(m, item)); };

  const stone = matte({ map: stoneTexture() });
  const s = (a, b, A, B = A, t = 1.5) => slab(a, b, t, A, B, [8, 4], stone);
  add(24, s([DRIVE.x1 - 0.3, YARD.street], [65, YARD.street], [-5, -0.8]), s([65, YARD.street], [70.5, YARD.street], [-5, -0.8], [-5, -4.2]),
    s([DRIVE.x1 + 0.1, YARD.street], [DRIVE.x1 + 0.1, -5], [-5, -0.8], [-1.5, 0], 1.2), s([DRIVE.x0 - 0.2, DRIVE.wideTo + 0.6], [DRIVE.x0 - 0.2, YARD.street], [-3, 0.35], [-5, -3.9], 1.2),
    s([YARD.left, DRIVE.wideTo], [DRIVE.x0 + 0.4, DRIVE.wideTo], [-3, 0.35], undefined, 1.2), s([YARD.left, 0], [YARD.left, DRIVE.wideTo - 0.6], [-1.5, 3.6], [-3, 0.35], 1.2));
  add(55, ...BACK_WALL.map(([x0, x1, top]) => s([x0, 51.9], [x1, 51.9], [-0.6, top])));
  add(40, s(PATIO_WALL.a, PATIO_WALL.b, [-0.6, PATIO_WALL.top]), s([YARD.left, 0], [YARD.left, 44], [-0.6, 3.5]));

  const { a, b } = PATIO_WALL, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const steps = new Builder();
  for (let i = 0; i < 5; i++) {
    const off = 1.2 + i * 1.2, top = 2.9 - i * 0.65, c = [a[0] + d[0] * 10.5 + d[1] * off, a[1] + d[1] * 10.5 - d[0] * off];
    steps.geo(new RoundedBoxGeometry(5.8, 1.3, top + 0.6, 2, 0.12).rotateZ(Math.atan2(d[1], d[0])).translate(c[0], c[1], (top - 0.6) / 2), '#f3e4c2');
  }
  out.add(steps.mesh(41));

  const plank = matte({ map: plankTexture() });
  const fence = (p, q, h) => slab(p, q, 0.4, [ground(...p) - 0.5, ground(...p) + h], [ground(...q) - 0.5, ground(...q) + h], [6, 6], plank);
  add(54, fence([YARD.left, 52.5], [YARD.left, YARD.back], 5), fence([YARD.left, YARD.back], [YARD.right, YARD.back], 5), fence([YARD.right, YARD.back], [YARD.right, 53], 5),
    slab([YARD.left, 0.2], [YARD.left, 52.5], 0.4, [3.4, 6.6], [3, 8], [6, 6], plank));

  // Gate across the side path, opening onto the widened driveway.
  const gate = new Builder(), gz = -0.4;
  for (const x of [-2.95, -0.25]) gate.box(x - 0.25, -0.15, gz - 0.2, x + 0.25, 0.35, gz + 6.2, '#8a6443', 0.08);
  for (let i = 0; i < 5; i++) gate.box(-2.66 + i * 0.44, 0, gz + 0.3, -2.26 + i * 0.44, 0.2, gz + 5.7, i % 2 ? '#c49a71' : '#b4885e');
  for (const h of [1, 4.6]) gate.box(-2.7, -0.14, gz + h, -0.5, 0.02, gz + h + 0.4, '#8a6443');
  gate.box(-0.95, -0.3, gz + 3, -0.6, -0.1, gz + 3.3, '#39424b');
  out.add(gate.mesh(32));

  const wire = matte({ map: wireTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const posts = new Builder(), grey = '#7f8d84';
  const run = (p, q, count) => {
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let i = 0; i <= count; i++) {
      const [x, y] = at(i / count), z = ground(x, y);
      posts.box(x - 0.36, y - 0.36, z - 0.4, x + 0.36, y + 0.36, z + 4.1, grey, 0.1);
      if (i === count) break;
      const [x2, y2] = at((i + 1) / count), z2 = ground(x2, y2);
      posts.limb(V(x, y, z + 4), V(x2, y2, z2 + 4), 0.32, 0.32, '#94a299').limb(V(x, y, z + 0.5), V(x2, y2, z2 + 0.5), 0.22, 0.22, grey);
      const w = slab([x, y], [x2, y2], 0.02, [z + 0.6, z + 3.8], [z2 + 0.6, z2 + 3.8], [2, 2], wire);
      add(23, w); w.castShadow = false;
    }
  };
  const F = YARD.fence, wireGate = (item, p, q) => { // wood frame, wire panel, a diagonal brace
    const gb = new Builder(), z = ground(...p), frame = '#8a988f', P = (u, h) => V(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, z + h);
    for (const [m, n] of [[P(0, 0.4), P(1, 0.4)], [P(0, 3.9), P(1, 3.9)], [P(0, 0.4), P(0, 3.9)], [P(1, 0.4), P(1, 3.9)], [P(0, 0.4), P(1, 3.9)]]) gb.limb(m, n, 0.14, 0.14, frame, 6);
    out.add(gb.mesh(item)); const w = slab(p, q, 0.02, [z + 0.45, z + 3.85], [z + 0.45, z + 3.85], [2, 2], wire); add(item, w); w.castShadow = false;
  };
  // Drive fence with the garden gate (170) where the brick walk meets it; front fence with the front gate (171) by the drive corner.
  run([18.9, F], [18.9, -5.75], 3); run([18.9, -2.2], [18.9, -0.6], 1); wireGate(170, [18.9, -5.55], [18.9, -2.4]);
  run([18.9, F], [20.55, F], 1); run([23.95, F], [62.6, F], 6); run([62.6, F], [62.6, -1], 3); wireGate(171, [20.75, F], [23.75, F]);
  out.add(posts.mesh(23));
  return out;
}
