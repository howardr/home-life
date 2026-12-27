// The porch flag. To fly a different one, add a painter to FLAGS and change FLYING.
import * as THREE from 'three';
import { Builder, V, tag } from './builder.js';

export const FLYING = 'usa';

export const FLAGS = {
  usa(g, w, h) {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b92a3a'; g.fillRect(0, (i * h) / 13, w, h / 13 + 1); }
    const cw = w * 0.4, ch = (h * 7) / 13; g.fillStyle = '#2b3a67'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffffff';
    for (let row = 0; row < 9; row++) for (let i = 0; i < (row % 2 ? 5 : 6); i++) {
      const x = (cw / 12) * (1 + i * 2 + (row % 2)), y = (ch / 10) * (row + 1);
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = (k % 2 ? 0.4 : 1) * h * 0.031; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill();
    }
  },
};

// Pole angled up and out from `base`, pointing along `out` (a flat direction), with the flag draped from it.
export function flag(item, base, out) {
  const g = new THREE.Group(), dir = out.clone().normalize(), up = V(0, 0, 1), len = 6.2, lift = 0.62;
  const along = dir.clone().multiplyScalar(Math.cos(lift)).addScaledVector(up, Math.sin(lift)), tip = base.clone().addScaledVector(along, len);
  g.add(new Builder().limb(base.clone().addScaledVector(along, -0.3), tip, 0.13, 0.11, '#f4f1ea', 10).geo(new THREE.SphereGeometry(0.26, 14, 10).translate(tip.x, tip.y, tip.z), '#e0b040')
    .box(base.x - 0.25, base.y - 0.15, base.z - 0.4, base.x + 0.25, base.y + 0.3, base.z + 0.4, '#5d6a75', 0.06).mesh(item));

  const c = document.createElement('canvas'); c.width = 950; c.height = 500; FLAGS[FLYING](c.getContext('2d'), 950, 500);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const cloth = new THREE.PlaneGeometry(1, 1, 24, 10), p = cloth.attributes.position, side = dir.clone().cross(up);
  const hoist = 3.6, fly = 6, fall = dir.clone().multiplyScalar(0.5).addScaledVector(up, -0.87);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i); // u: away from the pole, v: down from the tip
    const at = tip.clone().addScaledVector(along, -0.35 - v * hoist).addScaledVector(fall, u * fly).addScaledVector(side, Math.sin(u * 7 + v * 1.5) * 0.28 * u);
    p.setXYZ(i, at.x, at.y, at.z);
  }
  cloth.computeVertexNormals();
  g.add(tag(new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide })), item));
  return g;
}
