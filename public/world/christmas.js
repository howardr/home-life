// Christmas: things that come down after the season, and the bulbs on them.
// The Christmas and Lights buttons at Home call setChristmas (app.js); items with `xmas: true` in items.js hide with it.
import * as THREE from 'three';
import { ground } from './plan.js';
import { Builder, V, rng } from './builder.js';

const decorations = [];
const bulbs = new THREE.MeshBasicMaterial({ vertexColors: true }); // shared, so every string switches at once
const ON = new THREE.Color('#ffffff'), OFF = new THREE.Color('#7f847d');
const BULB = '#fffdf4';

export function setChristmas({ up, lit }) {
  for (const g of decorations) g.visible = up;
  bulbs.color.copy(lit ? ON : OFF);
}
export function decoration(...meshes) {
  const g = new THREE.Group(); g.add(...meshes); decorations.push(g); return g;
}
function lamps(builder, item) { const m = builder.mesh(item, bulbs); m.castShadow = false; m.userData.shared = true; return m; }

// White lights wound round a trunk and most of the way up each arm, stopping before the leaves.
export function treeLights(item, x, y, trunk, top, arms) {
  const z = ground(x, y), wire = new Builder(), n = 96, turns = 10, glow = new Builder();
  const at = (i) => { const t = i / n, h = 0.3 + t * (top - 0.5), r = (h < 1.2 ? trunk * (1.2 - h * 0.16) : trunk * (1 - 0.25 * (h / top))) + 0.14, a = t * turns * Math.PI * 2; return V(x + Math.cos(a) * r, y + Math.sin(a) * r, z + h); };
  const string = (pts, r) => pts.forEach((p, i) => { if (i) wire.limb(pts[i - 1], p, 0.05, 0.05, '#23432c', 4); glow.geo(new THREE.IcosahedronGeometry(r, 1).translate(p.x, p.y, p.z), BULB); });
  string(Array.from({ length: n + 1 }, (_, i) => at(i)), 0.24);
  for (const [from, to] of arms) {
    const axis = to.clone().sub(from), u = V(0, 0, 1).cross(axis).normalize(), w = axis.clone().normalize().cross(u), m = 40;
    string(Array.from({ length: m + 1 }, (_, i) => { const t = 0.08 + (i / m) * 0.7, r = trunk * (0.6 - 0.25 * t) + 0.12, a = (i / 7) * Math.PI * 2; return from.clone().addScaledVector(axis, t).addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); }), 0.21);
  }
  return decoration(wire.mesh(item), lamps(glow, item));
}

// A round evergreen wreath hung on a door facing the street (-Y), with a red bow and a string of white lights.
export function wreath(item, x, y, z, R = 1.05) {
  const green = new Builder(), glow = new Builder(), rand = rng(25), ring = (r, a, dy = 0) => V(x + Math.cos(a) * r, y + dy, z + Math.sin(a) * r);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.1, p = ring(R * (0.92 + rand() * 0.12), a, -0.15);
    green.puff(p.x, p.y, p.z, R * 0.3, ...(i % 2 ? ['#1d5232', '#3d8a4c'] : ['#24603a', '#4f9a55']), rand, 1, 1);
  }
  const RED = '#c81f2c', b = z - R * 0.95, f = y - 0.55; // the bow sits at the bottom
  green.limb(V(x, f, b), V(x - 0.55, f, b + 0.25), 0.1, 0.24, RED, 6).limb(V(x, f, b), V(x + 0.55, f, b + 0.25), 0.1, 0.24, RED, 6)
    .limb(V(x - 0.08, f, b), V(x - 0.32, f, b - 0.75), 0.09, 0.06, RED, 5).limb(V(x + 0.08, f, b), V(x + 0.3, f, b - 0.7), 0.09, 0.06, RED, 5)
    .geo(new THREE.IcosahedronGeometry(0.16, 1).translate(x, f - 0.02, b), '#a8141f');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2, p = ring(R * (i % 2 ? 0.8 : 1.12), a, -0.62);
    if (Math.abs(a - Math.PI * 1.5) < 0.35) continue; // not on the bow
    glow.geo(new THREE.IcosahedronGeometry(0.11, 1).translate(p.x, p.y, p.z), BULB);
  }
  return decoration(green.mesh(item), lamps(glow, item));
}

// A string of big white bulbs along a path of points (plan feet), every `gap` feet, on a dark green wire.
export function stringLights(item, paths, { gap = 0.75, r = 0.15 } = {}) {
  const wire = new Builder(), glow = new Builder();
  for (const path of paths) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], n = Math.max(1, Math.round(a.distanceTo(b) / gap));
    wire.limb(a, b, 0.04, 0.04, '#23432c', 4);
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { const p = a.clone().lerp(b, k / n); glow.geo(new THREE.IcosahedronGeometry(r, 1).scale(1, 1, 1.25).translate(p.x, p.y, p.z - r * 0.9), BULB); }
  }
  return decoration(wire.mesh(item), lamps(glow, item));
}

// The Christmas tree: a full fir on a burlap skirt, white lights, colored balls and a pink beaded garland.
export function christmasTree(item, x, y, z, H = 7.6, R = 2.25) {
  const tree = new Builder(), glow = new Builder(), r = rng(item), ball = (rad, px, py, pz) => new THREE.IcosahedronGeometry(rad, 1).translate(px, py, pz);
  tree.post(x, y, z, z + 0.06, R + 0.35, '#c9a878', 20, R + 0.15).post(x, y, z, z + 0.9, 0.18, '#6b4a33', 8);
  for (let i = 0; i < 4; i++) { const rad = R * (1 - i * 0.22), h = 2.7 - i * 0.25, b = z + 0.7 + i * 1.5; tree.geo(new THREE.ConeGeometry(rad, h, 12, 1).rotateX(Math.PI / 2).translate(x, y, b + h / 2), i % 2 ? '#2f6040' : '#376b46'); }
  tree.limb(V(x, y, z + H - 0.6), V(x, y, z + H + 0.2), 0.05, 0.01, '#376b46', 4);
  const skin = (t, out = 0.05) => { // a point on the outside of the tiers, t from bottom (0) to top (1)
    const h = 0.75 + t * (H - 1.2), tier = Math.min(3, Math.floor((h - 0.7) / 1.5)), local = (h - 0.7 - tier * 1.5) / (2.7 - tier * 0.25);
    return R * (1 - tier * 0.22) * Math.max(0.08, 1 - local) + out;
  };
  const around = (t, a, out) => { const s = skin(t, out); return V(x + Math.cos(a) * s, y + Math.sin(a) * s, z + 0.75 + t * (H - 1.2)); };
  for (let k = 0; k < 150; k++) { const p = around(k / 150, k * 2.4, 0.04); glow.geo(ball(0.1, p.x, p.y, p.z), BULB); }
  const colors = ['#d4386b', '#7b3fa0', '#c0392b', '#3a7bd5', '#e7a3c4', '#f4f1ea'];
  for (let k = 0; k < 34; k++) { const p = around(0.05 + r() * 0.85, r() * 6.3, 0.08); tree.geo(ball(0.14, p.x, p.y, p.z - 0.1), colors[k % colors.length]); }
  for (let k = 0; k < 140; k++) { const t = 0.05 + (k / 140) * 0.85, p = around(t, t * 3 * Math.PI * 2, 0.06); tree.geo(ball(0.06, p.x, p.y, p.z - 0.15), k % 2 ? '#f0a5c0' : '#f7d9e4'); }
  return decoration(tree.mesh(item), lamps(glow, item));
}
