// Sonos speakers, and whether each group is playing. A group is switched on and off by hand in a speaker's card; setSonos()
// is the hook for driving it from a real system.
// The Office group (four speakers): a Beam soundbar behind the fireplace screen, just above ottoman height (132), Era 100 rears on
// the painted chest by the tree (133) and on the book tower at the chest's height (134), and a sub between the bookcase and
// the book tower (135).
// The Hallway group: a Sonos Five on the console table's bottom shelf, its left end as you face it (136). The record player
// plays through it (its line-in).
// Playing: sound waves ripple out of each speaker, the sub thumps rings across the floor, notes float up from the soundbar,
// and the status lights come on.
import * as THREE from 'three';
import { Builder, V, put } from './builder.js';

const Z = -0.12, BLACK = '#202429', GRILLE = '#2d3339';
export const SONOS_GROUPS = {
  office: { name: 'Office', items: [132, 133, 134, 135], room: [17.75, 0.5, 40.2, 11.9] },
  hallway: { name: 'Hallway', items: [136], room: [28.75, 0.5, 40.2, 29.3] },
}; // room: x0, y0, x1, y1 the waves stay inside (the office is open to the front room)
const groups = Object.fromEntries(Object.keys(SONOS_GROUPS).map((k) => [k, { level: 0, parts: [] }]));

const led = () => new THREE.MeshBasicMaterial({ color: '#3a3f45' });
const waveMaterial = () => new THREE.MeshBasicMaterial({ color: '#2fb8ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });

// One speaker: its body (tagged with its item number) at (x, y, z) facing `phi`, a status light, and the waves it sends out.
function speaker(group, item, x, y, z, phi, kind) {
  const g = new THREE.Group(), b = new Builder(), light = led();
  g.matrixAutoUpdate = false; g.matrix.copy(put(x, y, phi, z)); g.matrixWorldNeedsUpdate = true;
  let top, mid, reach, spread;
  if (kind === 'era') { // Era 100: a rounded little tower, grille wrapping the front
    b.box(-0.2, -0.215, 0, 0.2, 0.215, 0.6, BLACK, 0.12).box(-0.17, -0.225, 0.06, 0.17, -0.1, 0.5, GRILLE, 0.09).box(-0.08, -0.05, 0.6, 0.08, 0.12, 0.615, '#363c43', 0.02);
    top = V(0, -0.12, 0.62); mid = 0.36; reach = 3.4; spread = 1.5;
  } else if (kind === 'bar') { // Beam: a long rounded bar on the floor, perforated all along the front
    b.box(-1.08, -0.17, 0, 1.08, 0.17, 0.24, BLACK, 0.1).box(-1.02, -0.18, 0.04, 1.02, -0.05, 0.2, GRILLE, 0.06);
    top = V(0, -0.08, 0.25); mid = 0.14; reach = 4.2; spread = 2.4;
  } else if (kind === 'five') { // Five: a wide rounded box lying on its side, grille all across the front
    b.box(-0.64, -0.25, 0, 0.64, 0.25, 0.66, BLACK, 0.1).box(-0.6, -0.26, 0.05, 0.6, -0.12, 0.61, GRILLE, 0.08);
    top = V(0, -0.05, 0.665); mid = 0.33; reach = 3.8; spread = 2.0;
  } else { // Sub Mini: a short cylinder with the slot through its middle
    b.geo(new THREE.CylinderGeometry(0.38, 0.38, 0.44, 28).rotateX(Math.PI / 2).translate(0, 0, 0.22), BLACK)
      .geo(new THREE.CylinderGeometry(0.38, 0.38, 0.44, 28).rotateX(Math.PI / 2).translate(0, 0, 0.78), BLACK)
      .geo(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 24).rotateX(Math.PI / 2).translate(0, 0, 0.5), '#0e1013');
    top = V(0.2, -0.2, 1.0); mid = 0.04; reach = 2.6; spread = Math.PI * 2;
  }
  const body = b.mesh(item); g.add(body);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12).translate(top.x, top.y, top.z + 0.005), light); dot.userData.plain = true; g.add(dot);
  // Waves: flat arcs that open toward the front (local -Y) and spread out; for the sub, full rings on the floor.
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.RingGeometry(0.84, 1, 40, 1, -Math.PI / 2 - spread / 2, spread);
    const w = new THREE.Mesh(ring, waveMaterial()); w.position.set(0, kind === 'bar' ? -0.2 : 0, mid); w.visible = false; w.raycast = () => {};
    g.add(w); waves.push(w);
  }
  groups[group].parts.push({ kind, body, light, waves, reach, phase: Math.random() });
  return g;
}

// Music notes floating up from the soundbar.
function notes(group, x, y, z, phi) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g2 = c.getContext('2d'); g2.fillStyle = '#ffffff'; g2.font = '700 52px Rubik, Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('♪', 32, 34);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#2fb8ff', transparent: true, opacity: 0, depthWrite: false }));
    s.scale.set(0.8, 0.8, 1); s.visible = false; s.raycast = () => {}; out.push(s);
  }
  groups[group].notes = { sprites: out, x, y, z, fx: Math.cos(phi), fy: Math.sin(phi) }; // fx, fy: the way the speaker faces
  return out;
}

export function sonos() {
  const out = new THREE.Group();
  const toward = (x, y, tx, ty) => Math.atan2(ty - y, tx - x); // facing the armchairs and the TV
  out.add(
    speaker('office', 132, 24.45, 2.13, Z + 1.5, Math.PI / 2, 'bar'), // on the fireplace front, behind the screen
    speaker('office', 133, 27.15, 11.45, Z + 3.0, toward(27.15, 11.45, 24.5, 5), 'era'),
    speaker('office', 134, 18.45, 11.2, Z + 3.0, toward(18.45, 11.2, 24.5, 5), 'era'),
    speaker('office', 135, 18.5, 10.42, Z, 0, 'sub'),
    ...notes('office', 24.45, 2.5, Z + 1.9, Math.PI / 2),
    speaker('hallway', 136, 29.72, 14.95, Z + 0.45, 0, 'five'),
    ...notes('hallway', 30.1, 14.95, Z + 1.2, 0),
  );
  return out;
}

// Keep each group's waves and notes inside its room: clip them to the room's walls (plan feet, turned into world space).
export function confineSonos(matrixWorld) {
  for (const [name, g] of Object.entries(groups)) {
    const [x0, y0, x1, y1] = SONOS_GROUPS[name].room;
    const planes = [[1, 0, -x0], [-1, 0, x1], [0, 1, -y0], [0, -1, y1]].map(([a, b, c]) => new THREE.Plane(V(a, b, 0), c).applyMatrix4(matrixWorld));
    for (const p of g.parts) for (const w of p.waves) w.material.clippingPlanes = planes;
    for (const s of g.notes?.sprites ?? []) s.material.clippingPlanes = planes;
  }
}

// Switch a group; the picture eases in and out (tickSonos).
const wanted = {};
export function setSonos(group, on) { wanted[group] = !!on; }

export function tickSonos(t, dt) { // t in seconds
  for (const [name, g] of Object.entries(groups)) {
    const to = wanted[name] ? 1 : 0;
    if (g.level !== to) g.level = Math.abs(to - g.level) <= dt * 2 ? to : g.level + Math.sign(to - g.level) * dt * 2;
    const k = g.level, on = k > 0.001;
    for (const p of g.parts) {
      p.light.color.set(k > 0.5 ? '#ffffff' : '#3a3f45');
      const sub = p.kind === 'sub', beat = sub ? Math.max(0, Math.sin(t * Math.PI * 2 * 1.9)) ** 6 : 0;
      p.body.scale.set(1 + beat * 0.05 * k, 1 + beat * 0.05 * k, 1 + beat * 0.03 * k);
      p.waves.forEach((w, i) => {
        w.visible = on;
        if (!on) return;
        const cycle = sub ? 1.05 : 1.6, u = ((t / cycle + p.phase + i / 3) % 1 + 1) % 1, r = 0.3 + u * p.reach;
        w.scale.set(r, r, 1); w.material.opacity = k * 0.95 * (1 - u) ** 1.1;
      });
    }
    if (g.notes) g.notes.sprites.forEach((s, i) => {
      s.visible = on;
      if (!on) return;
      const u = ((t / 3.2 + i / 4) % 1 + 1) % 1, { x, y, z, fx, fy } = g.notes, side = -0.9 + i * 0.6 + Math.sin(u * 6 + i * 2) * 0.35, out = 0.25 + u * 0.8;
      s.position.set(x + fx * out + fy * side, y + fy * out - fx * side, z + u * 3.4);
      s.material.opacity = k * Math.min(1, u * 5) * (1 - u) ** 1.2;
    });
  }
}
