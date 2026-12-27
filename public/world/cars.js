// Toy cars. Local axes: X across, Y forward, Z up from the road, in feet.
import * as THREE from 'three';
import { Builder, V } from './builder.js';

const side = (points, width, bevel = 0.3) => {
  const s = new THREE.Shape(points.map(([y, z]) => new THREE.Vector2(y, z)));
  const w = width - bevel * 2;
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelSize: bevel * 0.5, bevelThickness: bevel, bevelSegments: 3, steps: 1 })
    .translate(0, 0, -w / 2).applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
};
function wheels(b, half, axles, r, rim) {
  const disc = (rad, w, x, y, seg = 20) => new THREE.CylinderGeometry(rad, rad, w, seg).rotateZ(Math.PI / 2).translate(x, y, r);
  for (const y of axles) for (const s of [-1, 1]) {
    b.geo(disc(r + 0.28, 0.5, s * (half - 0.22), y), '#14181b').geo(disc(r, 0.8, s * (half - 0.28), y), '#22262a').geo(disc(r * 0.68, 0.86, s * (half - 0.28), y), rim);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.limb(V(s * (half + 0.17), y, r), V(s * (half + 0.17), y + Math.cos(a) * r * 0.64, r + Math.sin(a) * r * 0.64), 0.12, 0.12, '#6c757c', 4); }
    b.geo(disc(r * 0.16, 0.92, s * (half - 0.28), y, 10), '#8b959c');
  }
}

// A green SUV: 16.2 ft long, 6.6 wide, 5.8 tall.
export function suv() {
  const paint = '#22604f', black = '#1b2023', glass = '#26343b', chrome = '#e4eaee', g = new THREE.Group();
  const body = new Builder()
    .geo(side([[-7.9, 1.25], [-8, 2.5], [-7.75, 3.55], [-6.8, 3.75], [3, 3.75], [6.4, 3.45], [7.6, 2.95], [7.95, 2.2], [7.8, 1.2]], 6.5, 0.45), paint)
    .geo(side([[-6.9, 5.45], [-6.2, 5.72], [-1, 5.8], [0.5, 5.62], [-0.2, 5.4], [-6.4, 5.3]], 5.2, 0.3), paint);
  for (const s of [-1, 1]) { // rear pillars and door mirrors
    const P = (x, y, z) => V(s * x, y, z), q = [P(3.02, -7.4, 3.7), P(3.02, -5.9, 3.7), P(2.6, -5.3, 5.5), P(2.6, -6.5, 5.5)];
    s > 0 ? body.quad(...q, paint) : body.quad(q[3], q[2], q[1], q[0], paint);
    body.box(s * 3.45 - 0.35, 1.9, 3.75, s * 3.45 + 0.35, 2.5, 4.3, paint, 0.15);
  }
  // Metallic paint: the one shiny thing on the block.
  const metallic = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08 });
  g.add(body.mesh(20, metallic));
  const bits = new Builder()
    .geo(side([[-7.3, 3.6], [-6.5, 5.35], [-5.9, 5.55], [-0.6, 5.6], [0.6, 5.4], [3.1, 3.6]], 5.8, 0.35), glass)
    .box(-3.28, -7.5, 0.85, 3.28, 7.5, 1.45, black, 0.2).box(-3, -8.2, 1.1, 3, -7.4, 1.8, black, 0.2).box(-3, 7.3, 1, 3, 8.15, 1.75, black, 0.2);
  for (const s of [-1, 1]) {
    bits.box(s * 0.58 - 0.5, 7.5, 2, s * 0.58 + 0.5, 8.2, 3.05, chrome, 0.16).box(s * 0.58 - 0.38, 7.7, 2.12, s * 0.58 + 0.38, 8.26, 2.93, black, 0.1);
    bits.box(s * 2.25 - 0.75, 7.2, 2.5, s * 2.25 + 0.75, 7.95, 3, '#f4fbff', 0.18).box(s * 2.2 - 0.8, -8.15, 2.75, s * 2.2 + 0.8, -7.5, 3.25, '#e5281f', 0.15);
    bits.limb(V(s * 2.45, -5.8, 5.95), V(s * 2.45, 0, 5.95), 0.1, 0.1, chrome).box(s * 2.0 - 0.5, -8.3, 1.2, s * 2.0 + 0.5, -8, 1.5, chrome, 0.1);
    for (const y of [-2.1, 1.2]) bits.box(s * 3.22 - 0.06, y, 3.1, s * 3.22 + 0.06, y + 0.8, 3.28, chrome);
  }
  bits.box(-0.85, -8.2, 1.95, 0.85, -7.8, 2.5, '#ffffff', 0.06);
  const badge = (y) => new THREE.CylinderGeometry(0.26, 0.26, 0.12, 16).translate(0, y, 3.18);
  bits.geo(badge(-7.98), '#8b959c').geo(badge(7.6), '#8b959c');
  wheels(bits, 3.2, [-4.85, 4.9], 1.3, '#cfd6da');
  g.add(bits.mesh(20));
  g.scale.z = 1.07;
  return g;
}
