// Collects coloured triangles so each numbered thing on the map is a single mesh.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One toy-plastic finish for everything painted.
export const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0 });
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tmp = new THREE.Color(), ab = V(), ac = V(), nn = V();
const balls = [0, 1, 2].map((d) => new THREE.IcosahedronGeometry(1, d));

export class Builder {
  constructor() { this.pos = []; this.col = []; this.nor = []; }

  tri(a, b, c, color, normals) {
    tmp.set(color);
    nn.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).normalize();
    [a, b, c].forEach((p, i) => {
      const n = normals ? normals[i] : nn;
      this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(tmp.r, tmp.g, tmp.b);
    });
    return this;
  }
  quad(a, b, c, d, color, n) { return this.tri(a, b, c, color, n && [n[0], n[1], n[2]]).tri(a, c, d, color, n && [n[0], n[2], n[3]]); }

  geo(geometry, color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal;
    tmp.set(color);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.getX(i), n.getY(i), n.getZ(i)); this.col.push(tmp.r, tmp.g, tmp.b);
    }
    return this;
  }
  box(x0, y0, z0, x1, y1, z1, color, round = 0) {
    const w = x1 - x0, d = y1 - y0, h = z1 - z0;
    const g = round ? new RoundedBoxGeometry(w, d, h, 2, Math.min(round, w / 2.01, d / 2.01, h / 2.01)) : new THREE.BoxGeometry(w, d, h);
    return this.geo(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color);
  }

  // Tapered round limb from a to b.
  limb(a, b, ra, rb, color, sides = 8) {
    const axis = b.clone().sub(a).normalize();
    const u = (Math.abs(axis.z) > 0.9 ? V(1, 0, 0) : V(0, 0, 1)).cross(axis).normalize(), w = axis.clone().cross(u);
    const out = (i) => { const t = (i / sides) * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); };
    for (let i = 0; i < sides; i++) {
      const n0 = out(i), n1 = out(i + 1);
      const at = (c, r, n) => c.clone().addScaledVector(n, r);
      this.quad(at(a, ra, n0), at(a, ra, n1), at(b, rb, n1), at(b, rb, n0), color, sides > 5 ? [n0, n1, n1, n0] : undefined);
    }
    return this;
  }
  post(x, y, z0, z1, r0, color, sides = 12, r1 = r0) {
    this.limb(V(x, y, z0), V(x, y, z1), r0, r1, color, sides);
    const p = (k) => V(x + Math.cos((k / sides) * 2 * Math.PI) * r1, y + Math.sin((k / sides) * 2 * Math.PI) * r1, z1);
    for (let i = 0; i < sides; i++) this.tri(V(x, y, z1), p(i), p(i + 1), color);
    return this;
  }

  // Smooth, slightly lumpy ball of leaves, lighter on top.
  puff(x, y, z, r, dark, light, rand, squash = 0.88, detail = 2) {
    const p = balls[detail].attributes.position, seed = rand() * 50, c0 = new THREE.Color(dark), c1 = new THREE.Color(light), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), e = p.getZ(i);
      const k = r * (1 + 0.16 * Math.sin(a * 3.1 + seed) * Math.sin(b * 2.9 + seed * 2) + 0.08 * Math.sin(e * 4.3 + seed * 3));
      this.pos.push(x + a * k, y + b * k, z + e * k * squash); this.nor.push(a, b, e);
      c.copy(c0).lerp(c1, 0.5 + e * 0.5); this.col.push(c.r, c.g, c.b);
    }
    return this;
  }

  // Copy another builder's triangles in, moved by `matrix` (see `put`).
  add(other, matrix) {
    const p = V(), n = V(), nm = new THREE.Matrix3().getNormalMatrix(matrix);
    for (let i = 0; i < other.pos.length; i += 3) {
      p.fromArray(other.pos, i).applyMatrix4(matrix); n.fromArray(other.nor, i).applyMatrix3(nm).normalize();
      this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(other.col[i], other.col[i + 1], other.col[i + 2]);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
  mesh(item, material = plastic) { return tag(new THREE.Mesh(this.geometry(), material), item); }
}

// Stand something built at the origin facing -Y at (x, y, z), facing compass angle `phi` (0 = +X, PI/2 = +Y).
export const put = (x, y, phi = -Math.PI / 2, z = 0) => new THREE.Matrix4().makeRotationZ(phi + Math.PI / 2).setPosition(x, y, z);

export function tag(mesh, item, shadow = true) {
  mesh.userData.item = item || 0;
  mesh.castShadow = mesh.receiveShadow = shadow;
  return mesh;
}
