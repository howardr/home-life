// The lawns, and how each is doing: 173 the backyard, 174 the front yard, set independently. Two dials per lawn, each 0 to 1,
// so real data can drive them later (days since it was mowed, days without rain or watering):
//   grow  0 = freshly mowed, with stripes   ->  1 = long and unkept: tall tufts, seed heads, dandelions and clover
//   dry   0 = green                         ->  1 = brown: dry patches show first, then it all goes straw-colored
//   dorm  0 = growing                       ->  1 = dormant for winter: a calm, muted sage-green; fine, nothing to do
//   bare  0 = a lawn                        ->  1 = dirt: the backyard most summers, with mats of dead grass and a few weeds
//   sprout 0 = nothing new                  ->  1 = new grass coming up through it
//   leaves 0 = clear                        ->  1 = leaves and twigs lying on it (its own switch, on top of any look)
// The looks are presets: mowed (healthy), long (not mowed in a while), dry (not watered in a while), dormant (winter),
// and for the backyard only, dirt (dead, July to October) and seeded (dirt with new grass). They are picked by hand for now.
import * as THREE from 'three';
import { BASE, YARD, DRIVE, PIT, PIT_STONES, abovePatioWall, ground } from './plan.js';
import { Builder, V, rng } from './builder.js';

const look = (o) => ({ grow: 0, dry: 0, dorm: 0, bare: 0, sprout: 0, ...o });
export const LAWN_LOOKS = { mowed: look({}), long: look({ grow: 1 }), dry: look({ dry: 1 }), dormant: look({ dorm: 1 }), dirt: look({ bare: 1 }), seeded: look({ bare: 1, sprout: 1 }) };

// Each lawn: its box, which part of the box it is, and what stands on it (no tufts there): circles [x, y, r] and fence lines.
const F = YARD.fence;
export const LAWNS = {
  back: {
    item: 173, looks: ['mowed', 'long', 'dry', 'dormant', 'dirt', 'seeded'], box: { x0: YARD.left, x1: YARD.right, y0: 43.6, y1: YARD.back },
    area: (x, y) => abovePatioWall(x, y) || (y > 52 && x > 17),
    clear: [[PIT.x, PIT.y, 2.3], [4.6, 55.4, 0.9], [-0.6, 57.8, 0.9], [13, 70, 1.2], [0.6, 52, 0.7], ...PIT_STONES.map(([x, y]) => [x, y, 1])], // fire pit, urns, pecan and loquat trunks
    fences: [], trees: [[13, 70, 10], [0.6, 52, 5.5], [49, 94, 12]], // where leaves pile up: pecan, loquat, the big oak over the fence
  },
  front: {
    item: 174, looks: ['mowed', 'long', 'dry', 'dormant'], box: { x0: DRIVE.x1, x1: YARD.right, y0: YARD.street, y1: 0 },
    area: (x, y) => x > 18.9, // the strip by the drive, inside its fence, is paving
    clear: [[46, -8, 1.4], [42.3, -4.6, 0.6], [19.75, -12.9, 1.1], [39.55, -0.95, 0.9], ...Array.from({ length: 9 }, (_, i) => [21.5 + i * 4.8, F - 1.8, 1.1])], // pecan, crape myrtle, pots, bunch grasses
    fences: [[18.9, F, 18.9, 0], [18.9, F, 62.6, F], [62.6, F, 62.6, 0]], trees: [[46, -8, 10], [42.3, -4.6, 4.5], [70.5, -15, 8]], // pecan, crape myrtle, street tree
  },
};

// The painted ground, to keep tufts and tap targets on grass only (not on stones, mulch, paving or beds).
let paint = null;
function grassy(x, y) {
  if (!paint) return true;
  const { data, w, h, s, H } = paint, px = Math.floor((x - BASE.x0) * s), py = Math.floor(H - (y - BASE.y0) * s);
  if (px < 0 || py < 0 || px >= w || py >= h) return false;
  const o = (py * w + px) * 4;
  return data[o + 1] - Math.max(data[o], data[o + 2]) > 30;
}
const nearLine = (x, y, [ax, ay, bx, by], d) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy) < d;
};
function onLawn(L, x, y, edge = 0.3) {
  const { box } = L;
  if (x < box.x0 + edge || x > box.x1 - edge || y < box.y0 + edge || y > box.y1 - edge || !L.area(x, y)) return false;
  if (L === LAWNS.back && !(abovePatioWall(x, y - edge) || (y > 52.4 + edge && x > 17))) return false;
  if (L.clear.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r) || L.fences.some((f) => nearLine(x, y, f, 0.5))) return false;
  return [[0, 0], [edge, 0], [-edge, 0], [0, edge], [0, -edge]].every(([dx, dy]) => grassy(x + dx, y + dy));
}

// Smooth random patches (value noise), the same everywhere they're used, so a dry patch on the ground is a dry patch in the tufts.
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y, cell, s) {
  const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv), l = (p, q, t) => p + (q - p) * t;
  return l(l(hash(i, j, s), hash(i + 1, j, s), a), l(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b);
}
const patch = (x, y) => Math.min(1, Math.max(0, (noise(x, y, 9, 1) * 0.65 + noise(x, y, 3.5, 2) * 0.35 - 0.5) * 1.8 + 0.5)); // where it browns first: low first
const stripe = (x, y) => { const u = (((x - 0.35 * y + 60) % 8) + 8) % 8; return Math.min(1, Math.max(0, Math.min(u, 4 - u) * 6 + 0.5)); }; // the mower stripes in textures.js

// A small map over a lawn's box: r = lawn, g = mower stripe, b = dry patches, a = fine grain.
function lawnMap(L) {
  const { box } = L, k = 10, w = Math.round((box.x1 - box.x0) * k), h = Math.round((box.y1 - box.y0) * k), data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = box.x0 + (i + 0.5) / k, y = box.y0 + (j + 0.5) / k, o = (j * w + i) * 4;
    data[o] = L.area(x, y) ? 255 : 0;
    data[o + 1] = stripe(x, y) * 255; data[o + 2] = patch(x, y) * 255; data[o + 3] = noise(x, y, 0.7, 3) * 255;
  }
  const t = new THREE.DataTexture(data, w, h); // row 0 is the street side of the box, like the ground's uv
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const C = (hex) => new THREE.Color(hex);
const COLORS = {
  uMow0: { value: C('#5c9444') }, uMow1: { value: C('#659e4b') }, // = GRASS, GRASS_2 in textures.js
  uLong0: { value: C('#447a31') }, uLong1: { value: C('#6fa24a') }, uTired: { value: C('#86964a') },
  uDead0: { value: C('#a08a4e') }, uDead1: { value: C('#ae985c') }, uStraw: { value: C('#cdb674') },
  uDorm0: { value: C('#86a05e') }, uDorm1: { value: C('#91aa68') }, uDormSage: { value: C('#9fa870') }, // dormant must not look dead: a calm, muted sage-green, a touch of wheat in places
  uDirt0: { value: C('#8c6b4b') }, uDirt1: { value: C('#9e7d5a') }, uMat: { value: C('#b39a62') }, uWeed: { value: C('#6f8c46') }, // dirt, dead grass, weeds
  uSoil0: { value: C('#6b4a32') }, uSoil1: { value: C('#7a573b') }, // seeded: rich, moist, raked dirt
  uShoot0: { value: C('#62cc3c') }, uShoot1: { value: C('#97e854') }, // new grass: vibrant
};
const DIALS = ['grow', 'dry', 'dorm', 'bare', 'sprout', 'leaves'];
for (const L of Object.values(LAWNS)) { for (const d of DIALS) L[d] = { value: 0 }; L.tufts = []; }
const browning = (dry, at) => `smoothstep(${at} - 0.2, ${at} + 0.2, ${dry} * 1.2 - 0.12)`; // 0 while green, 1 once this spot has gone; the last few patches hang on

export function setLawn(name, dials) {
  const L = LAWNS[name]; for (const d of DIALS) L[d].value = dials[d] ?? 0;
  for (const m of L.tufts) m.visible = L[m.userData.dial].value > 0.01 && !(m.userData.unless && L[m.userData.unless].value > 0.99);
}

// The ground keeps its painted texture; over each lawn the shader repaints the grass for that lawn's state. Only green pixels
// change, so stepping stones, the patio, paving and beds stay as they are.
export function lawnGround(material) {
  const c = material.map.image;
  paint = { data: c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, s: c.height / (BASE.y1 - BASE.y0), H: c.height };
  const lawns = Object.values(LAWNS), uniforms = { ...COLORS, uBase: { value: new THREE.Vector4(BASE.x0, BASE.y0, BASE.x1 - BASE.x0, BASE.y1 - BASE.y0) } };
  lawns.forEach((L, i) => Object.assign(uniforms, { [`uLawnMap${i}`]: { value: lawnMap(L) }, [`uBox${i}`]: { value: new THREE.Vector4(L.box.x0, L.box.y0, L.box.x1 - L.box.x0, L.box.y1 - L.box.y0) }, [`uGrow${i}`]: L.grow, [`uDry${i}`]: L.dry, [`uDormant${i}`]: L.dorm, [`uBare${i}`]: L.bare, [`uSprout${i}`]: L.sprout, [`uLeaves${i}`]: L.leaves, [`uTrees${i}`]: { value: L.trees.map(([x, y, r]) => new THREE.Vector3(x, y, r)) } }));
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 uBase; uniform vec3 uMow0, uMow1, uLong0, uLong1, uTired, uDead0, uDead1, uDorm0, uDorm1, uDormSage, uDirt0, uDirt1, uMat, uWeed, uShoot0, uShoot1, uSoil0, uSoil1;
        float lHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
        float lNoise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(lHash(i), lHash(i + vec2(1.0, 0.0)), f.x), mix(lHash(i + vec2(0.0, 1.0)), lHash(i + vec2(1.0, 1.0)), f.x), f.y); }
        ${lawns.map((_, i) => `uniform sampler2D uLawnMap${i}; uniform vec4 uBox${i}; uniform float uGrow${i}, uDry${i}, uDormant${i}, uBare${i}, uSprout${i}, uLeaves${i}; uniform vec3 uTrees${i}[3];`).join('\n')}
        vec3 lawnPaint(vec3 base, vec2 uv, sampler2D map, vec4 box, float grow, float dry, float dorm, float bare, float sprout, float leaves, vec3 trees[3]) {
          vec2 lp = (uv * uBase.zw + uBase.xy - box.xy) / box.zw;
          if (any(lessThan(lp, vec2(0.0))) || any(greaterThan(lp, vec2(1.0)))) return base;
          vec4 m = texture2D(map, lp);
          float k = m.r * smoothstep(0.03, 0.11, base.g - max(base.r, base.b));
          vec3 grass = mix(mix(uMow0, uMow1, m.g), mix(uLong0, uLong1, m.a) * (0.88 + 0.24 * m.b), grow);
          grass = mix(grass, uTired, smoothstep(0.0, 1.0, dry) * 0.45);
          grass = mix(grass, mix(mix(uDorm0, uDorm1, m.g * (1.0 - grow) * 0.8 + m.a * 0.25), uDormSage, smoothstep(0.55, 0.95, m.b) * 0.7), dorm);
          vec3 dead = mix(uDead0, uDead1, m.a) * (0.8 + 0.32 * m.b) * (1.0 + 0.11 * m.g * (1.0 - grow));
          vec3 lawn = mix(grass, dead, ${browning('dry', 'm.b')});
          if (bare + sprout > 0.0) {
            vec2 p = uv * uBase.zw + uBase.xy;
            vec3 dirt = mix(uDirt0, uDirt1, m.a) * (0.9 + 0.2 * m.b);
            dirt = mix(dirt, uMat * (0.92 + 0.16 * m.a), smoothstep(0.6, 0.78, lNoise(p / 1.4)) * (0.45 + 0.55 * m.b)); // mats of dead grass
            dirt = mix(dirt, uWeed, smoothstep(0.86, 0.95, lNoise(p / 0.9 + 17.0)) * 0.6); // a few weeds
            dirt = mix(dirt, mix(uSoil0, uSoil1, m.a) * (0.94 + 0.12 * m.b), sprout); // seeded: the dead grass and weeds are raked out
            lawn = mix(lawn, dirt, bare);
            // New grass: even, bright green specks over the soil. Far off, where specks are smaller than a pixel, their average.
            float cell = 0.62, blur = smoothstep(0.15, 0.55, fwidth(p.x) / cell);
            vec2 c = floor(p / cell), at = (c + 0.25 + 0.5 * vec2(lHash(c + 3.1), lHash(c + 8.7))) * cell; // one seedling per cell, somewhere in it
            float rad = cell * (0.24 + 0.14 * lHash(c + 5.3)) * step(0.08, lHash(c + 1.9)), d = length((p - at) * vec2(1.0, 1.4));
            float specks = mix(1.0 - smoothstep(rad * 0.8, rad, d), 0.33, blur);
            lawn = mix(lawn, mix(uShoot0, uShoot1, lNoise(p / 0.9 + 7.0)), sprout * specks);
          }
          if (leaves > 0.0) { // fallen leaves, thick under the trees: one per cell where they lie, an orange-brown cast from far off
            vec2 p = uv * uBase.zw + uBase.xy;
            float w = 0.15; for (int t = 0; t < 3; t++) w += pow(max(0.0, 1.0 - length(p - trees[t].xy) / trees[t].z), 1.5);
            float cell = 0.55, blur = smoothstep(0.15, 0.55, fwidth(p.x) / cell);
            vec2 c = floor(p / cell), at = (c + 0.25 + 0.5 * vec2(lHash(c + 13.1), lHash(c + 21.7))) * cell;
            float there = step(1.0 - min(0.97, 0.35 + w * 1.2), lHash(c + 2.3)), d = length(p - at);
            float leaf = mix((1.0 - smoothstep(cell * 0.34, cell * 0.44, d)) * there, min(0.97, 0.35 + w * 1.2) * 0.52, blur);
            vec3 tone = mix(vec3(0.58, 0.29, 0.07), vec3(0.72, 0.5, 0.12), lHash(c + 4.4));
            lawn = mix(lawn, tone, leaves * leaf);
          }
          return mix(base, lawn, k);
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${lawns.map((_, i) => `diffuseColor.rgb = lawnPaint(diffuseColor.rgb, vMapUv, uLawnMap${i}, uBox${i}, uGrow${i}, uDry${i}, uDormant${i}, uBare${i}, uSprout${i}, uLeaves${i}, uTrees${i});`).join('\n')}`);
  };
  material.customProgramCacheKey = () => 'lawn-ground';
  return material;
}

// Long grass: tufts of blades, scaled up from nothing by the lawn's grow, and browned patch by patch by its dry.
function bladeMaterial(L) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, COLORS, { uGrow: L.grow, uDry: L.dry, uDormant: L.dorm });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uGrow, uDry, uDormant; uniform vec3 uStraw, uDorm1; attribute float aDry;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z *= uGrow;')
      .replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb = mix(vColor.rgb, uDorm1 * (0.72 + 0.3 * position.z), uDormant);
        vColor.rgb = mix(vColor.rgb, uStraw * (0.62 + 0.3 * position.z), ${browning('uDry', 'aDry')});`);
  };
  m.customProgramCacheKey = () => 'lawn-blades';
  return m;
}

// Dead grass mats and weeds (whole thing scaled by bare) and new grass (height scaled by sprout): their own colors.
function plainMaterial(L, dial, whole, unless) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uK = L[dial]; s.uniforms.uOff = unless ? L[unless] : { value: 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uK, uOff;')
      .replace('#include <begin_vertex>', whole ? '#include <begin_vertex>\ntransformed *= uK * (1.0 - uOff);' : '#include <begin_vertex>\ntransformed.z *= uK;');
  };
  m.customProgramCacheKey = () => 'lawn-' + (whole ? 'whole' : 'height') + (unless ? '-unless' : '');
  return m;
}

function blade(b, a, lean, h, w, root, tip) { // one blade, both faces, dark at the root, normals up so it lights like the lawn
  const c = Math.cos(a), s = Math.sin(a), px = -s * w, py = c * w, r = 0.14, lo = C(root), hi = C(tip);
  const l = V(c * r - px, s * r - py, -0.05), q = V(c * r + px, s * r + py, -0.05), t = V(c * (r + lean * h), s * (r + lean * h), h);
  for (const [p, k] of [[l, lo], [q, lo], [t, hi], [q, lo], [l, lo], [t, hi]]) { b.pos.push(p.x, p.y, p.z); b.nor.push(0, 0, 1); b.col.push(k.r, k.g, k.b); }
}
function flatUp(geo) { const n = geo.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1); return geo; }

function instances(L, material, geo, spots, dial = 'grow', unless) {
  const m = new THREE.InstancedMesh(geo, material, spots.length), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), z = V(0, 0, 1);
  const dry = new Float32Array(spots.length);
  spots.forEach(({ x, y, a, s, h, color }, i) => {
    m.setMatrixAt(i, mat.compose(V(x, y, ground(x, y)), q.setFromAxisAngle(z, a), V(s, s, h)));
    m.setColorAt(i, color); dry[i] = patch(x, y);
  });
  geo.setAttribute('aDry', new THREE.InstancedBufferAttribute(dry, 1));
  m.userData.item = L.item; m.userData.dial = dial; m.userData.unless = unless; m.castShadow = false; m.receiveShadow = true; m.visible = false;
  m.raycast = () => {}; // taps land on the lawn's tap skin instead
  m.userData.plain = true; // no orange when picked: on grass it looks like the dry look
  L.tufts.push(m);
  return m;
}

function oneLawn(L) {
  const out = new THREE.Group(), r = rng(L.item), { box } = L, material = bladeMaterial(L);
  // Tufts on a jittered one-foot grid.
  const tuft = new Builder();
  for (let i = 0; i < 6; i++) blade(tuft, (i / 6) * Math.PI * 2 + (i % 2) * 0.4, 0.22 + (i % 3) * 0.08, 0.8 + (i % 3) * 0.2, 0.07, '#3e6f2b', '#8cc25a');
  const spots = [];
  for (let x = box.x0; x < box.x1; x += 1) for (let y = box.y0; y < box.y1; y += 1) {
    const sx = x + r() * 0.9, sy = y + r() * 0.9;
    if (!onLawn(L, sx, sy)) continue;
    const t = 0.78 + r() * 0.3;
    spots.push({ x: sx, y: sy, a: r() * 7, s: 0.9 + r() * 0.5, h: 1.05 + r() * 0.6 + noise(sx, sy, 6, 4) * 0.5, color: C('#ffffff').setRGB(t, t * (0.96 + r() * 0.08), t * 0.9) });
  }
  out.add(instances(L, material, tuft.geometry(), spots));

  // Seed heads, dandelions and white clover poking out of it, about one for every seven square feet.
  const head = new Builder();
  blade(head, 0, 0.05, 1, 0.025, '#4f7f34', '#6f9a44');
  head.geo(new THREE.OctahedronGeometry(0.1, 0).scale(1, 1, 1.6).translate(0.19, 0, 1), '#ffffff');
  const extra = [], want = Math.round(spots.length / 6.5);
  for (let i = 0; i < want * 3 && extra.length < want; i++) {
    const x = box.x0 + r() * (box.x1 - box.x0), y = box.y0 + r() * (box.y1 - box.y0);
    if (!onLawn(L, x, y)) continue;
    const kind = r(), seed = kind < 0.55, dandelion = !seed && kind < 0.8;
    extra.push({ x, y, a: r() * 7, s: seed ? 1 : 1.5, h: seed ? 1.9 + r() * 0.6 : 0.95 + r() * 0.3,
      color: seed ? C('#cdbb84') : dandelion ? C('#ffd21f') : C('#ffffff') });
  }
  out.add(instances(L, material, flatUp(head.geometry()), extra));
  if (L.looks.includes('dirt')) out.add(...summer(L, r));
  out.add(...litter(L, rng(L.item + 500)));

  // An invisible skin over the lawn, so a tap anywhere on it brings up the lawn's card.
  const skin = new Builder(), st = 1;
  for (let x = box.x0; x < box.x1; x += st) for (let y = box.y0; y < box.y1; y += st) if (L.area(x + st / 2, y + st / 2) && grassy(x + st / 2, y + st / 2)) { // all the grass, even round trunks and fences
    const p = (a, c) => V(a, c, ground(a, c) + 0.08);
    skin.quad(p(x, y), p(x + st, y), p(x + st, y + st), p(x, y + st), '#000000');
  }
  const hot = skin.mesh(L.item, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hot.userData.hotspot = true; hot.castShadow = hot.receiveShadow = false;
  out.add(hot);
  return out;
}

// The dead backyard: mats of flattened dead grass and low weeds on the dirt; then new grass coming up when it's seeded.
function summer(L, r) {
  const { box } = L, out = [], spot = () => { for (;;) { const x = box.x0 + r() * (box.x1 - box.x0), y = box.y0 + r() * (box.y1 - box.y0); if (onLawn(L, x, y)) return [x, y]; } };
  const mat = new Builder();
  for (let i = 0; i < 9; i++) blade(mat, (i / 9) * Math.PI * 2 + (i % 2) * 0.3, 1.4 + (i % 3) * 0.3, 0.32 + (i % 2) * 0.12, 0.09, '#8f7a4c', '#c9b27a');
  out.push(instances(L, plainMaterial(L, 'bare', true, 'sprout'), flatUp(mat.geometry()), Array.from({ length: 260 }, () => { const [x, y] = spot(), t = 0.85 + r() * 0.25;
    return { x, y, a: r() * 7, s: 0.8 + r() * 0.7, h: 0.8 + r() * 0.5, color: C('#ffffff').setRGB(t, t, t) }; }), 'bare', 'sprout'));
  const weed = new Builder();
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 0.16;
    weed.tri(V(-s * w * 0.4, c * w * 0.4, 0.02), V(c * 0.55 - s * w, s * 0.55 + c * w, 0.12), V(c * 0.55 + s * w, s * 0.55 - c * w, 0.12), i % 2 ? '#5d8a3a' : '#79a04a'); }
  weed.post(0, 0, 0, 0.35, 0.03, '#6c9445', 4).geo(new THREE.IcosahedronGeometry(0.07, 0).translate(0, 0, 0.38), '#e9e27a');
  out.push(instances(L, plainMaterial(L, 'bare', true, 'sprout'), flatUp(weed.geometry()), Array.from({ length: 140 }, () => { const [x, y] = spot(), t = 0.8 + r() * 0.3;
    return { x, y, a: r() * 7, s: 0.7 + r() * 0.8, h: 0.7 + r() * 0.8, color: C('#ffffff').setRGB(t, t, t * 0.95) }; }), 'bare', 'sprout'));
  const shoot = new Builder();
  for (let i = 0; i < 3; i++) blade(shoot, (i / 3) * Math.PI * 2 + 0.3, 0.1, 1, 0.03, '#3f9a2a', '#9be85a');
  const shoots = []; // thin but even: healthy new growth everywhere
  for (let x = box.x0; x < box.x1; x += 0.7) for (let y = box.y0; y < box.y1; y += 0.7) {
    const sx = x + r() * 0.65, sy = y + r() * 0.65;
    if (r() > 0.75 || !onLawn(L, sx, sy, 0.2)) continue;
    const t = 0.92 + r() * 0.16;
    shoots.push({ x: sx, y: sy, a: r() * 7, s: 0.7 + r() * 0.4, h: 0.28 + r() * 0.2, color: C('#ffffff').setRGB(t, t, t) });
  }
  out.push(instances(L, plainMaterial(L, 'sprout', false), shoot.geometry(), shoots, 'sprout'));
  return out;
}

// Fallen leaves and twigs: thick under the trees, a few everywhere. Each one grows into place from its middle.
const LEAF_COLORS = ['#c99a35', '#b87730', '#8c5a2c', '#d8b247', '#a3703a', '#7f6a34', '#c4843a'];
function leafShape() { // a pointed oval, curled up at the ends, both faces, white so each leaf takes its own color
  const leaf = new Builder(), tip = (k) => V(k, 0, 0.05 + Math.abs(k) * 0.06), up = [V(0, 0, 1), V(0, 0, 1), V(0, 0, 1)];
  for (const s of [1, -1]) { leaf.tri(tip(-0.2), V(0, 0.09 * s, 0.05), V(0, 0, 0.07), '#ffffff', up); leaf.tri(V(0, 0.09 * s, 0.05), tip(0.2), V(0, 0, 0.07), '#ffffff', up); }
  for (const s of [1, -1]) { leaf.tri(V(0, 0.09 * s, 0.05), tip(-0.2), V(0, 0, 0.07), '#ffffff', up); leaf.tri(tip(0.2), V(0, 0.09 * s, 0.05), V(0, 0, 0.07), '#ffffff', up); }
  return leaf;
}
function litter(L, r) {
  const { box } = L, weight = (x, y) => 0.12 + L.trees.reduce((w, [tx, ty, R]) => w + Math.max(0, 1 - Math.hypot(x - tx, y - ty) / R) ** 1.5, 0);
  const pick = (n) => { const out = []; for (let i = 0; i < n * 60 && out.length < n; i++) { const x = box.x0 + r() * (box.x1 - box.x0), y = box.y0 + r() * (box.y1 - box.y0); if (r() < Math.min(1, weight(x, y)) && onLawn(L, x, y, 0.2)) out.push([x, y]); } return out; };
  const area = (box.x1 - box.x0) * (box.y1 - box.y0); // lots of leaves, few twigs
  const leaf = leafShape();
  const leaves = pick(Math.round(area * 1.2)).map(([x, y]) => ({ x, y, a: r() * 7, s: 1.5 + r() * 1.1, h: 1.5, color: C(LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)]) }));
  const twig = new Builder().limb(V(-0.55, 0, 0.06), V(0.55, 0, 0.06), 0.035, 0.02, '#6b4a2e', 4).limb(V(0.1, 0, 0.06), V(0.38, 0.2, 0.07), 0.02, 0.012, '#6b4a2e', 4).limb(V(-0.25, 0, 0.06), V(-0.42, -0.15, 0.07), 0.018, 0.01, '#6b4a2e', 4);
  const twigs = pick(Math.round(area * 0.01)).map(([x, y]) => { const t = 0.85 + r() * 0.3; return { x, y, a: r() * 7, s: 1 + r() * 1.1, h: 1.5, color: C('#ffffff').setRGB(t, t, t) }; });
  return [instances(L, plainMaterial(L, 'leaves', true), leaf.geometry(), leaves, 'leaves'), instances(L, plainMaterial(L, 'leaves', true), flatUp(twig.geometry()), twigs, 'leaves')];
}

// Leaves on the roof (item 1's card): lots of them, thickest under the pecans that hang over the house, laid flat on the metal.
export const roofLeafDial = { value: 0 };
const roofLeafMeshes = [];
export function setRoofLeaves(k) { roofLeafDial.value = k; for (const m of roofLeafMeshes) m.visible = k > 0.01; }
export function roofLeaves(planes, item) {
  const r = rng(901), ray = new THREE.Raycaster(), down = V(0, 0, -1), up = V(0, 0, 1), q = new THREE.Quaternion(), turn = new THREE.Quaternion();
  for (const p of planes) p.updateWorldMatrix(true, false);
  const drop = (x, y) => { ray.set(V(x, y, 60), down); return ray.intersectObjects(planes, false)[0]; };
  // The roof's height on a half-foot grid, to find where leaves collect.
  const G = 0.5, X0 = -3, Y0 = -3, nx = 134, ny = 110, H = new Float32Array(nx * ny).fill(NaN);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const hit = drop(X0 + i * G, Y0 + j * G); if (hit) H[j * nx + i] = hit.point.z; }
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? NaN : H[j * nx + i]);
  const h = (x, y) => { const u = (x - X0) / G, v = (y - Y0) / G, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; // smooth between grid points
    return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv; };
  const CHIMNEY = { x0: 21.5, x1: 27.4, y0: -2.1, y1: 1.8 }, inChimney = (x, y) => x > CHIMNEY.x0 && x < CHIMNEY.x1 && y > CHIMNEY.y0 && y < CHIMNEY.y1;
  // Valleys: inside corners, where the roof dips below the average of its neighbours. Gutters: along the low edge. Behind the chimney: its uphill side.
  const valley = (x, y) => { const c = h(x, y), d = 1.5, n = [h(x + d, y), h(x - d, y), h(x, y + d), h(x, y - d), h(x + d, y + d), h(x - d, y - d), h(x + d, y - d), h(x - d, y + d)];
    return n.some(Number.isNaN) || Number.isNaN(c) ? 0 : Math.max(0, n.reduce((t, v) => t + v, 0) / 8 - c); };
  const gutter = (x, y) => { const c = h(x, y); return !Number.isNaN(c) && [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].some(([dx, dy]) => Number.isNaN(h(x + dx, y + dy))); };
  const behindChimney = (x, y) => x > CHIMNEY.x0 - 1 && x < CHIMNEY.x1 + 1 && y > CHIMNEY.y1 - 0.1 && y < CHIMNEY.y1 + 3.2;
  const trees = [[46, -8, 13], [10.6, 32.2, 12], [13, 70, 4]], tree = (x, y) => trees.reduce((w, [tx, ty, R]) => w + Math.max(0, 1 - Math.hypot(x - tx, y - ty) / R) ** 1.3, 0);
  const spots = [];
  const lay = (x, y, lift, size) => {
    if (inChimney(x, y)) return;
    const hit = drop(x, y); if (!hit) return;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); if (n.z < 0) n.negate();
    q.setFromUnitVectors(up, n).multiply(turn.setFromAxisAngle(up, r() * 7)).multiply(turn.setFromAxisAngle(V(1, 0, 0), (r() - 0.5) * lift * 1.5)); // piled leaves tip every which way
    spots.push({ p: hit.point.clone().addScaledVector(n, 0.02 + r() * lift), q: q.clone(), s: size, color: C(LEAF_COLORS[Math.floor(r() * LEAF_COLORS.length)]) });
  };
  // A scatter everywhere, thicker under the pecans.
  for (let i = 0; i < 90000 && spots.length < 5000; i++) { const x = X0 + r() * nx * G, y = Y0 + r() * ny * G; if (r() < Math.min(1, 0.15 + tree(x, y))) lay(x, y, 0, 1.8 + r() * 1.2); }
  // Deep piles in the corners: valleys, behind the chimney, the gutters.
  for (let i = 0; i < 400000 && spots.length < 17000; i++) {
    const x = X0 + r() * nx * G, y = Y0 + r() * ny * G;
    const want = behindChimney(x, y) ? 1 : Math.min(1, valley(x, y) * 1.6) + (gutter(x, y) ? 0.3 : 0);
    if (want > 0.05 && r() < want) lay(x + (r() - 0.5) * 0.3, y + (r() - 0.5) * 0.3, 0.06 + want * 0.3, 1.6 + r() * 1.3);
  }
  // Behind the chimney: a heap against its uphill side, deepest right against it.
  for (let i = 0; i < 1600; i++) { const x = CHIMNEY.x0 - 0.8 + r() * (CHIMNEY.x1 - CHIMNEY.x0 + 1.6), k = r() ** 1.8, y = CHIMNEY.y1 + 0.05 + k * 3; lay(x, y, 0.5 * (1 - k) + 0.05, 1.6 + r() * 1.3); }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  material.onBeforeCompile = (s) => { s.uniforms.uK = roofLeafDial; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= uK;'); };
  material.customProgramCacheKey = () => 'roof-leaves';
  const m = new THREE.InstancedMesh(leafShape().geometry(), material, spots.length), mat = new THREE.Matrix4();
  spots.forEach(({ p, q, s, color }, i) => { m.setMatrixAt(i, mat.compose(p, q, V(s, s, 1))); m.setColorAt(i, color); });
  m.userData = { item, plain: true, shared: true }; // shared: the roof's fade leaves its material alone
  m.castShadow = false; m.receiveShadow = true; m.visible = false; m.raycast = () => {};
  roofLeafMeshes.push(m);
  return m;
}

export function lawn() { // after terrain(), which paints the ground
  const out = new THREE.Group();
  for (const L of Object.values(LAWNS)) out.add(oneLawn(L));
  return out;
}
