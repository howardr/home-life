import * as THREE from 'three';
import { HOUSE, DISH, OUTER_WALLS, INNER_WALLS, ANGLED_WALLS, ROOMS } from './plan.js';
import { Builder, V, plastic, tag } from './builder.js';
import { flag } from './flags.js';
import { wreath, stringLights } from './christmas.js';
import { furniture } from './furniture.js';
import { roofTexture, floorTexture } from './textures.js';
import { roofLeaves } from './lawn.js';

const STUCCO = '#f1ebdf', TRIM = '#ffffff', PLINTH = '#d5cdbe', GLASS = '#2f7f96', SHINE = '#7cc4d4', DARK = '#39424b', POCHE = '#39424b';
const PITCH = 0.37, EAVE = HOUSE.wallTop - 0.1, FLOOR = -0.12;

// With the roof off, walls are sliced at this height so you can see into the rooms.
export const CUT = { open: 4.4, closed: 30 };
export const slice = new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT.closed);
const sliced = plastic.clone();
sliced.clippingPlanes = [slice]; sliced.clipShadows = true;

function hip(x0, x1, y0, y1, z, material) {
  const half = Math.min(x1 - x0, y1 - y0) / 2, top = z + half * PITCH, wide = x1 - x0 >= y1 - y0;
  const r0 = [x0 + half, y0 + half, top], r1 = wide ? [x1 - half, y0 + half, top] : [x0 + half, y1 - half, top];
  const A = [x0, y0, z], B = [x1, y0, z], C = [x1, y1, z], D = [x0, y1, z];
  const faces = wide ? [[A, B, r1, r0, 0], [B, C, r1, r1, 1], [C, D, r0, r1, 0], [D, A, r0, r0, 1]]
    : [[A, B, r0, r0, 0], [B, C, r1, r0, 1], [C, D, r1, r1, 0], [D, A, r0, r1, 1]];
  const pos = [], uv = [];
  for (const [a, b, c, d, axis] of faces) for (const tri of [[a, b, c], [a, c, d]]) {
    if (tri[1] === tri[2]) continue;
    for (const p of tri) { pos.push(...p); uv.push(p[axis] / 12, (p[2] - z) / 12); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const trim = new Builder();
  for (const [p, q] of [[A, r0], [B, wide ? r1 : r0], [C, r1], [D, wide ? r0 : r1], [r0, r1]]) if (p !== q) trim.limb(V(...p), V(...q), 0.3, 0.3, '#c9d4dc');
  return [tag(new THREE.Mesh(g, material), 1), trim.mesh(1)];
}

// Window glass goes into `panes` while it is set, so it can light up at night (setHouseNight).
let panes = null;
const lit = sliced.clone(); lit.emissive.set('#ffb65c'); lit.emissiveIntensity = 0; lit.clippingPlanes = [slice]; // clone() copies the plane, which would then stop moving
export function setHouseNight(k) { lit.emissiveIntensity = k * 0.85; }

// A window or door that shows on both sides of its wall.
// face: 's' = street side, 'n' = yard side, 'w'/'e' = left/right seen from the street.
function opening(b, face, at, from, to, z0, z1, { glass = GLASS, bars = 1, mid = true, shine = true } = {}) {
  const out = face === 's' || face === 'w' ? -1 : 1;
  const box = (u0, d0, a, u1, d1, c, color, round) => {
    const [p, q] = [at + out * d0, at + out * d1].sort((m, n) => m - n);
    return face === 's' || face === 'n' ? b.box(u0, p, a, u1, q, c, color, round) : b.box(p, u0, a, q, u1, c, color, round);
  };
  box(from - 0.45, -0.62, z0 - 0.45, to + 0.45, 0.3, z1 + 0.45, TRIM);
  const pane = glass === GLASS && panes ? panes : b, paneBox = (u0, d0, a, u1, d1, c, color) => { const [p, q] = [at + out * d0, at + out * d1].sort((m, n) => m - n); return face === 's' || face === 'n' ? pane.box(u0, p, a, u1, q, c, color) : pane.box(p, u0, a, q, u1, c, color); };
  paneBox(from, -0.68, z0, to, 0.36, z1, glass);
  if (shine) paneBox(from + 0.15, -0.7, (z0 + z1) / 2, to - 0.15, 0.39, z1 - 0.15, SHINE);
  if (mid) box(from, -0.72, (z0 + z1) / 2 - 0.14, to, 0.44, (z0 + z1) / 2 + 0.14, TRIM);
  for (let i = 1; i < bars; i++) { const u = from + ((to - from) * i) / bars; box(u - 0.18, -0.72, z0, u + 0.18, 0.44, z1, TRIM); }
}

function walls() {
  const out = new THREE.Group(), { wallTop, base } = HOUSE;
  const outer = new Builder(), inner = new Builder(), caps = new Builder();
  const cap = ([x0, y0, x1, y1]) => caps.quad(V(x0, y0, 0), V(x1, y0, 0), V(x1, y1, 0), V(x0, y1, 0), POCHE);
  for (const w of OUTER_WALLS) { outer.box(w[0], w[1], base - 0.4, w[2], w[3], wallTop, STUCCO); cap(w); }
  outer.box(-0.12, -0.12, base - 0.4, 60.32, 29.42, FLOOR - 0.1, PLINTH).box(16.88, 29, base - 0.4, 60.32, 48.42, FLOOR - 0.1, PLINTH);
  for (const w of INNER_WALLS) { inner.box(w[0], w[1], FLOOR, w[2], w[3], wallTop - 0.2, '#faf7f0'); cap(w); }
  for (const [a, b] of ANGLED_WALLS) {
    const n = [0.14, 0.14], P = (p, s, z) => V(p[0] + n[0] * s, p[1] + n[1] * s, z), top = wallTop - 0.2;
    inner.quad(P(a, -1, FLOOR), P(b, -1, FLOOR), P(b, -1, top), P(a, -1, top), '#faf7f0').quad(P(b, 1, FLOOR), P(a, 1, FLOOR), P(a, 1, top), P(b, 1, top), '#faf7f0')
      .quad(P(b, -1, FLOOR), P(b, 1, FLOOR), P(b, 1, top), P(b, -1, top), '#faf7f0').quad(P(a, 1, FLOOR), P(a, -1, FLOOR), P(a, -1, top), P(a, 1, top), '#faf7f0');
    caps.quad(P(a, -1, 0), P(b, -1, 0), P(b, 1, 0), P(a, 1, 0), POCHE);
  }
  out.add(outer.mesh(8, sliced), inner.mesh(88, sliced));
  // The office (77) is painted navy: west wall, front wall and chimney breast, and the north wall either side of the kitchen door.
  const NAVY = '#223a4a', t = 0.03, top = wallTop - 0.2, paint = new Builder();
  for (const [x0, y0, x1, y1] of [[17.75, 0.5, 17.75 + t, 11.9], [17.75, 0.5, 21.5, 0.5 + t], [27.4, 0.5, 28.4, 0.5 + t], [21.5 - t, 0.5, 21.5, 1.8], [27.4, 0.5, 27.4 + t, 1.8],
    [21.5, 1.8, 27.4, 1.8 + t], [17.75, 11.9 - t, 20.5, 11.9], [23.2, 11.9 - t, 28.4, 11.9]]) paint.box(x0, y0, FLOOR, x1, y1, top, NAVY);
  out.add(paint.mesh(77, sliced));

  const win = new Builder(), { back: B, front: F } = HOUSE; panes = new Builder();
  opening(win, 's', 0, 18.5, 20.9, 2.2, 7); opening(win, 's', 0, 29.2, 32, 1.8, 7); opening(win, 's', 0, 48.2, 58.6, 2.4, 7.2, { bars: 3 });
  for (const [a, c] of [[46.8, 49.5], [37.8, 40.4], [30.1, 32.8], [25.2, 27.7], [20.4, 23]]) opening(win, 'n', B.y1, a, c, 2, 7);
  opening(win, 'e', F.x1, 4, 7, 2.6, 7); opening(win, 'e', F.x1, 19, 21.5, 3.4, 7); opening(win, 'e', F.x1, 33, 36, 3.4, 7);
  for (const [a, c] of [[31.6, 34.2], [43.8, 46.4]]) opening(win, 'w', B.x0, a, c, 2, 7); // either side of the patio doors
  out.add(win.mesh(7, sliced), panes.mesh(7, lit)); panes = null;
  const glassDoor = new Builder(); opening(glassDoor, 'w', B.x0, 36, 42, 0, 7, { bars: 2, mid: false }); out.add(glassDoor.mesh(12, sliced));

  const door = new Builder();
  opening(door, 's', 0, 35, 38.2, 0, 7.1, { glass: '#b5483a', mid: false, shine: false });
  door.box(35.6, -0.46, 4.2, 37.6, -0.3, 6.4, GLASS).box(37.4, -0.75, 3, 37.75, -0.3, 3.5, '#ffc93c');
  out.add(door.mesh(4, sliced), wreath(34, 36.6, -0.36, 5.1));
  out.add(new Builder().box(1.1, F.y1 - 0.62, -0.3, 4.4, F.y1 + 0.25, 6.6, TRIM).box(1.4, F.y1 - 0.7, -0.1, 4.1, F.y1 + 0.35, 6.2, '#8fb7c4').mesh(11, sliced));

  const garage = new Builder().box(1.3, -0.3, -0.5, 16.7, 0.62, 7.8, TRIM);
  for (let i = 0; i < 4; i++) garage.box(2, -0.5, -0.4 + i * 1.88, 16, 0.7, 1.34 + i * 1.88, '#e2d9c6');
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) garage.box(2.5 + k * 3.4, -0.62, 0 + i * 1.88, 5.4 + k * 3.4, 0, 0.98 + i * 1.88, '#f0e9da');
  out.add(garage.mesh(6, sliced));
  cap([21.5, -2.1, 27.4, 1.8]);
  out.add(new Builder().box(21.5, -2.1, -0.6, 27.4, 1.8, 14.5, '#f7f2e8').box(21.1, -2.5, 14, 27.8, 2.2, 14.7, TRIM).box(23, -1, 14.7, 25.9, 0.8, 15.6, '#4a545d').mesh(2, sliced));
  out.add(new Builder().box(39.5, -3.9, -0.5, 40.2, -3.2, 8.2, TRIM).mesh(5, sliced));

  const capMesh = caps.mesh(0); capMesh.castShadow = false; capMesh.visible = false;
  out.add(capMesh);
  return { group: out, caps: capMesh };
}

function rooms() {
  const out = new THREE.Group(), mats = {};
  const flat = (x0, y0, x1, y1, z, uvOf, material, item) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z), p = g.attributes.position;
    if (uvOf) for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / 8, p.getY(i) / 8);
    const m = tag(new THREE.Mesh(g, material), item); m.castShadow = false; out.add(m);
  };
  for (const [item, kind, rects] of ROOMS) {
    mats[kind] ??= new THREE.MeshStandardMaterial({ map: floorTexture(kind === 'office' ? 'wood' : kind), color: kind === 'office' ? '#b08a72' : '#ffffff', roughness: 0.6 });
    for (const r of rects) flat(...r, FLOOR + 0.02, true, mats[kind], item);
  }
  // Thresholds under doorways that no room rectangle covers.
  flat(14.1, 23.2, 16.8, 23.6, FLOOR + 0.01, true, mats.tile, 63); flat(36.6, 28.6, 40.6, 32.4, FLOOR + 0.01, true, mats.wood, 65);

  const line = new THREE.MeshStandardMaterial({ color: '#fff3d9', roughness: 0.6 }), [ox0, oy0, ox1, oy1] = ROOMS.find(([n]) => n === 77)[2][0];
  for (const r of [[ox0 + 0.35, oy0 + 0.35, ox1, oy0 + 0.7], [ox0 + 0.35, oy1 - 0.7, ox1, oy1 - 0.35], [ox0 + 0.35, oy0 + 0.35, ox0 + 0.7, oy1 - 0.35], [ox1 - 0.35, oy0 + 0.35, ox1, oy1 - 0.35]]) flat(...r, FLOOR + 0.05, true, line, 77);

  // Furniture that is in the SketchUp model, at the size and spot drawn there.
  const z = FLOOR;
  const bed = (b, x0, y0, x1, y1, spread) => {
    b.box(x0, y0, z + 0.2, x1, y1, z + 1.1, '#e6dfd2', 0.15).box(x0 + 0.2, y0 + 0.2, z + 0.9, x1 - 0.2, y1 - 0.2, z + 2, '#ffffff', 0.3);
    b.box(x0 + 0.1, y0 + 0.1, z + 1.2, x1 - 0.1, y1 - 2.2, z + 2.15, spread, 0.3);
    return b;
  };
  out.add(bed(new Builder(), 40.7, 40.3, 47.8, 47.4, '#56627a').box(40.6, 47.2, z, 47.9, 47.8, z + 4, '#e6dfd2', 0.2)
    .box(41.2, 45.5, z + 1.9, 44, 46.9, z + 2.5, '#ffffff', 0.3).box(44.5, 45.5, z + 1.9, 47.3, 46.9, z + 2.5, '#ffffff', 0.3).mesh(83));
  const shelf = new Builder(), wood = '#d9a566';
  for (const h of [2.9]) shelf.box(0.5, 8.8, z + h, 2.2, 27.5, z + h + 0.25, wood).box(5.5, 21.6, z + h, 16.1, 23.1, z + h + 0.25, wood).box(16, 8.8, z + h, 17.3, 23.1, z + h + 0.25, wood);
  // No posts: the shelves are hung up off the floor.
  out.add(shelf.mesh(86));
  out.add(new Builder().box(22.6, 1.7, z, 26.3, 1.95, z + 3, DARK).box(23.1, 1.8, z + 0.1, 25.8, 2.05, z + 1.1, '#ff8a2b', 0.2).box(21.2, 1.7, z, 27.7, 3, z + 0.35, '#d5cdbe', 0.1).mesh(87));
  return out;
}

function roof() {
  const out = new THREE.Group(), { front: F, back: B, wallTop } = HOUSE, o = 1.6;
  out.add(new Builder().box(F.x0 - o, F.y0 - o, EAVE - 0.8, F.x1 + o, F.y1 + o, EAVE - 0.1, TRIM).box(B.x0 - o, B.y0, EAVE - 0.8, B.x1 + o - 0.1, B.y1 + o, EAVE - 0.1, TRIM).mesh(1));
  const metal = new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.42, metalness: 0.15 });
const bw = B.x1 - B.x0 + o * 2, planes = [...hip(F.x0 - o - 0.2, F.x1 + o + 0.2, F.y0 - o - 0.2, F.y1 + o + 0.2, EAVE, metal), ...hip(B.x0 - o - 0.2, B.x1 + o, B.y1 + o - bw + 0.3, B.y1 + o + 0.2, EAVE - 0.05, metal)];
  out.add(...planes, roofLeaves(planes, 1)); // leaves on the metal, shown with the roof card's Leaves button

  const cx = 33.6, cz = wallTop + 0.1, R = 5.7, N = 28, y0 = -1.5, arch = new Builder();
  const ring = (rad, y, t) => V(cx + Math.cos(t) * rad, y, cz + Math.sin(t) * rad);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI, b = ((i + 1) / N) * Math.PI;
    arch.quad(ring(R, y0, b), ring(R, y0, a), ring(R - 1.2, y0, a), ring(R - 1.2, y0, b), TRIM).quad(ring(R - 1.2, y0, b), ring(R - 1.2, y0, a), ring(R - 1.2, y0 + 1, a), ring(R - 1.2, y0 + 1, b), PLINTH)
      .quad(ring(R, y0, a), ring(R, y0, b), ring(R, 15, b), ring(R, 15, a), '#b6c2cc').tri(V(cx, y0 + 0.8, cz), ring(R - 1.1, y0 + 0.8, a), ring(R - 1.1, y0 + 0.8, b), GLASS);
  }
  arch.box(cx - R, y0, cz - 0.9, cx + R, 1, cz + 0.55, TRIM); // tall enough to hide the roof behind it
  const glossy = plastic.clone(); glossy.side = THREE.DoubleSide; out.add(arch.mesh(3, glossy));
  out.add(new Builder().box(27.2, -4.1, 7.95, 40.6, 0, 8.65, TRIM, 0.12).mesh(5));
  out.add(flag(59, V(27.95, -4.25, 8.3), V(0.45, -1, 0)));
  // 35: Christmas lights along the front eave, round the porch roof's edge.
  const ey = F.y0 - o - 0.08, ez = EAVE - 0.82, py = -4.18, pz = 7.92;
  out.add(stringLights(35, [[V(F.x0 - o, ey, ez), V(21.3, ey, ez)], [V(27.9, py, pz), V(40.6, py, pz), V(40.6, ey, ez), V(F.x1 + o, ey, ez)]]));
  const rad = THREE.MathUtils.degToRad; // the dish leans back and turns toward its satellites
  out.add(new Builder().geo(new THREE.BoxGeometry(2.8, 1.9, 0.25).rotateX(-rad(90 - DISH.elevation)).rotateZ(rad(DISH.turn)).translate(25.5, 43, 13), '#ffffff').post(25.5, 43, 10.6, 13, 0.16, '#5d6a75').mesh(9));
  return out;
}

export function house() {
  const group = new THREE.Group(), w = walls(), r = roof(), inside = rooms();
  group.add(w.group, inside, r, furniture());
  const own = new Set(); // the roof needs its own materials so it can fade without touching anything else
  r.traverse((m) => { if (m.isMesh && !m.userData.shared) { m.material = m.material.clone(); own.add(m.material); } }); // the bulbs keep the shared on/off material

  // k: 0 = roof on, 1 = roof off.
  function setRoof(k) {
    r.position.z = 34 * k * k;
    r.visible = k < 1;
    const fade = 1 - Math.max(0, (k - 0.35) / 0.65);
    for (const m of own) { const t = fade < 1; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = fade; }
    r.traverse((m) => { if (m.isMesh) m.castShadow = k < 0.3; });
    const cut = k ? HOUSE.wallTop + (CUT.open - HOUSE.wallTop) * Math.min(1, k * 1.4) : CUT.closed;
    slice.constant = cut; w.caps.visible = k > 0; w.caps.position.z = cut - 0.01;
  }
  return { group, setRoof, cut: () => slice.constant };
}
