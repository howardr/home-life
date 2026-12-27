import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CENTER, HOUSE, SPACING, placeName } from './world/plan.js';
import { ITEMS } from './world/items.js';
import { plastic } from './world/builder.js';
import { terrain } from './world/terrain.js';
import { house, CUT, setHouseNight } from './world/house.js';
import { wallArt } from './world/furniture.js';
import { countryside } from './world/tiles.js';
import { campus, campusLights } from './world/campus.js';
import { garden } from './world/garden.js';
import { setChristmas } from './world/christmas.js';
import { lawn, setLawn, LAWN_LOOKS, LAWNS, setRoofLeaves } from './world/lawn.js';
import { sonos, setSonos, tickSonos, confineSonos, SONOS_GROUPS } from './world/sonos.js';

const $ = (id) => document.getElementById(id);
const canvas = $('map'), card = $('card'), SKY = '#b4c7d0';
// The static build is view only (scripts/build.mjs marks it): no note box, no notes, no reload polling.
const PUBLIC = document.querySelector('meta[name="home-life"]')?.content === 'public';
$('write').hidden = PUBLIC;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // only redrawn when the roof moves
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 1, 2); // the far tiles fade out with distance
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

// Everything is built in plan feet (X right, Y back, Z up); this group stands it up for three.js.
const world = new THREE.Group();
world.rotation.x = -Math.PI / 2;
world.position.set(-CENTER.x, 0, CENTER.y);
scene.add(world);
await document.fonts.load('700 20px Rubik').catch(() => {}); // the curb number is painted with it
const home = house();
world.add(terrain(), countryside(), home.group, garden(), lawn(), sonos(), campus());

const air = new THREE.HemisphereLight('#d6ecff', '#a9b98a', 0.85); scene.add(air);
const sun = new THREE.DirectionalLight('#fff0d8', 2.35);
sun.target.position.set(SPACING / 2, 0, 0); sun.position.set(SPACING / 2 - 130, 190, 120); sun.castShadow = true; // covers home and the tile to the east
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 140, bottom: -140, near: 20, far: 520 });
sun.shadow.normalBias = 0.12; sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);

// The Tower's lights stay on wherever you are. With them on, the UT view is night and Home stays in daylight.
const DAY = [SKY, '#fff0d8', '#d6ecff', '#a9b98a'].map((c) => new THREE.Color(c)), NIGHT = ['#0f1730', '#9fb6ff', '#8fa8e8', '#3a4560'].map((c) => new THREE.Color(c));
let lights = 'normal'; const glow = { night: 0, glow: 0, warm: 0, one: 0, ut: 0 };
function setNight() {
  const k = glow.night, mix = THREE.MathUtils.lerp;
  [scene.background, sun.color, air.color, air.groundColor].forEach((c, i) => c.copy(DAY[i]).lerp(NIGHT[i], k)); scene.fog.color.copy(scene.background);
  sun.intensity = mix(2.35, 0.3, k); air.intensity = mix(0.85, 0.36, k); scene.environmentIntensity = mix(0.3, 0.05, k);
  campusLights(glow); setHouseNight(k);
}
setNight();

// A long lens, so the block looks like a model on a table.
const camera = new THREE.PerspectiveCamera(14, 1, 50, 4000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.7;
controls.minPolarAngle = 0.02; controls.maxPolarAngle = 1.4; controls.screenSpacePanning = false;

const HOME = { target: new THREE.Vector3(0, 0, 8), angle: -0.45, tilt: 0.88, width: 108 };
const CAMPUS = { target: new THREE.Vector3(SPACING, 8, 2), angle: -0.42, tilt: 0.92, width: 158 };
const INSIDE = { target: new THREE.Vector3(0, 0, 4), angle: -0.12, tilt: 0.42, width: 74 };
// Distance at which `feet` of ground spans the narrow side of the screen.
const distanceFor = (feet) => feet / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
const here = () => ({ target: controls.target.clone(), angle: controls.getAzimuthalAngle(), tilt: controls.getPolarAngle(), dist: controls.getDistance() });
function look({ target, angle, tilt, dist }) {
  controls.enableDamping = false; controls.update(); controls.enableDamping = true; // drop leftover spin
  controls.target.copy(target);
  camera.position.setFromSphericalCoords(dist, tilt, angle).add(target);
  controls.update();
}
const view = ({ target, angle, tilt, width }) => ({ target, angle, tilt, dist: distanceFor(width) });
const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;

let flight = null;
function fly(to) {
  const end = view(to);
  if (quick) return look(end);
  const from = here();
  end.angle = from.angle + Math.atan2(Math.sin(end.angle - from.angle), Math.cos(end.angle - from.angle));
  flight = { from, end, start: performance.now() };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  controls.minDistance = distanceFor(14); controls.maxDistance = distanceFor(380);
  camera.far = controls.maxDistance + 500; camera.near = 60; camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

let roofOff = false, lift = 0, christmas = { up: false, lit: false };
// ---- Numbered things ----
const meshes = new Map(); // item number -> its meshes
world.traverse((m) => { const n = m.isMesh && m.userData.item; if (n) (meshes.get(n) || meshes.set(n, []).get(n)).push(m); });
for (const n of meshes.keys()) if (!ITEMS[n]) console.error('No name for item', n);
const shown = (n) => { const where = ITEMS[n].in; if (ITEMS[n].xmas && !christmas.up) return false; return where === 'roof' ? !roofOff : where ? roofOff : true; };
world.updateMatrixWorld(true);
confineSonos(world.matrixWorld);
const anchors = new Map([...meshes].map(([n, list]) => {
  const box = new THREE.Box3(); list.forEach((m) => box.expandByObject(m, true));
  const p = box.getCenter(new THREE.Vector3()); p.y = ITEMS[n].in === 'room' ? 0 : box.max.y;
  if (ITEMS[n].at) world.localToWorld(p.set(...ITEMS[n].at));
  return [n, p];
}));

let notes = [], chosen = null;
const pins = new Map();
for (const n of [...meshes.keys()].sort((a, b) => a - b)) { const el = document.createElement('span'); el.className = 'pin'; el.textContent = n; el.hidden = true; $('pins').append(el); pins.set(n, el); }
let numbers = false;
$('labels').addEventListener('click', () => { numbers = !numbers; lastEye = ''; $('labels').setAttribute('aria-pressed', numbers); });

// What the eye can actually hit: skips the lifted roof and the sliced-off wall tops.
const seen = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
const ray = new THREE.Raycaster(), solidHit = ({ object: m, point }) => {
  if (!seen(m)) return false;
  if (m.userData.ground || m.userData.hotspot) return true;
  if (!m.userData.item || (ITEMS[m.userData.item].in === 'roof' && roofOff) || (ITEMS[m.userData.item].xmas && !christmas.up) || m.material.opacity < 0.5) return false;
  return !(m.material.clippingPlanes?.length && point.y > home.cut());
};
const hiddenPins = new Set(), dir = new THREE.Vector3(); let lastEye = '', settled = 0;
function checkPins(now) { // only once the camera rests: 50 rays is too much for every frame
  const eye = camera.position.toArray().map((v) => v.toFixed(1)).join() + roofOff + lift;
  if (eye !== lastEye) { lastEye = eye; settled = now; hiddenPins.clear(); return; }
  if (!numbers || !settled || now - settled < 180) return;
  settled = 0;
  for (const [n, a] of anchors) {
    if (!shown(n)) continue;
    const far = dir.subVectors(a, camera.position).length();
    ray.set(camera.position, dir.normalize());
    const hit = ray.intersectObject(world, true).find(solidHit);
    if (hit && hit.object.userData.item !== n && hit.distance < far - 2.5) hiddenPins.add(n);
  }
}

const p = new THREE.Vector3();
function toScreen(v) { p.copy(v).project(camera); return [(p.x * 0.5 + 0.5) * canvas.clientWidth, (0.5 - p.y * 0.5) * canvas.clientHeight]; }
function drawPins() {
  const used = [], w = canvas.clientWidth, h = canvas.clientHeight;
  const order = chosen?.item ? [chosen.item, ...pins.keys()] : pins.keys(), done = new Set();
  for (const n of order) {
    if (done.has(n)) continue; done.add(n);
    const el = pins.get(n), on = chosen?.item === n;
    let show = (on || (numbers && !hiddenPins.has(n))) && shown(n);
    if (show) {
      const [x, y] = toScreen(anchors.get(n));
      show = x > 8 && y > 8 && x < w - 8 && y < h - 8 && !used.some(([a, b]) => Math.abs(a - x) < 27 && Math.abs(b - y) < 24); // zoom in to see crowded ones
      if (show) { used.push([x, y]); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
    }
    el.hidden = !show; el.classList.toggle('on', on);
  }
  const spot = $('spot'); spot.hidden = !chosen?.point;
  if (chosen?.point) { const [x, y] = toScreen(chosen.point); spot.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
}

const plain = new Map(); // highlighted mesh -> its usual material
function choose(next) {
  for (const [m, was] of plain) { m.material.dispose(); m.material = was; }
  plain.clear(); chosen = next; card.hidden = !next; $('status').textContent = '';
  if (!next) { $('text').blur(); return; }
  if (next.item) for (const m of meshes.get(next.item)) { if (m.userData.plain) continue; const glow = Object.assign(m.material.clone(), { onBeforeCompile: m.material.onBeforeCompile, customProgramCacheKey: m.material.customProgramCacheKey }); if (glow.emissive) { glow.emissive.set('#ff5a36'); glow.emissiveIntensity = 0.38; } else glow.color.set('#ff9a80'); plain.set(m, m.material); m.material = glow; }
  $('num').textContent = next.item || ''; $('name').textContent = next.name; $('sonos').hidden = !ITEMS[next.item]?.sonos; showSonos(); $('lawn').hidden = !lawnOf(next.item); $('leaves').hidden = !lawnOf(next.item) && next.item !== 1; showLawnLook();
  $('text').value = ''; showNotes();
}
$('close').addEventListener('click', () => choose(null));
function showNotes() {
  for (const [n, el] of pins) el.classList.toggle('noted', notes.some((x) => x.item === n));
  $('notes').replaceChildren(...(chosen ? notes.filter((x) => (chosen.item ? x.item === chosen.item : !x.item && x.where === chosen.name)) : []).map((x) => Object.assign(document.createElement('li'), { textContent: x.text })));
}
async function loadNotes() { const r = await fetch('/api/notes'); if (r.ok) { notes = (await r.json()).filter((n) => !n.done); showNotes(); } }
$('write').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('text').value.trim(), about = chosen; if (!text || !about) return;
  $('status').textContent = 'Saving…';
  try {
    const r = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: about.item || null, where: about.name, x: about.x, y: about.y, text }) });
    if (!r.ok) throw new Error(r.status);
    notes.push(await r.json());
    if (chosen === about) { $('text').value = ''; $('text').blur(); $('status').textContent = 'Saved. It’s in data/notes.json.'; }
    showNotes();
  } catch { $('status').textContent = 'Couldn’t save. Check that the server is running, then try again.'; }
});
// Keep the card clear of the phone's keyboard.
$('text').addEventListener('focus', () => card.classList.add('typing'));
$('text').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('text')) card.classList.remove('typing'); }, 300)); // not before a tap on Save lands
card.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // keep the keyboard up until the note is saved

// ---- Roof on / off ----
const OVERHEAD = [26, 57]; // pecans that hang over the house: see-through with the roof off
const solid = plastic, ghost = Object.assign(plastic.clone(), { transparent: true, opacity: 0.16, depthWrite: false });

function setRoof(off, instantly) {
  if (OVERHEAD.includes(chosen?.item)) choose(null);
  roofOff = off; $('roof').textContent = off ? 'Roof on' : 'Roof off';
  if (instantly || quick) { lift = off ? 1 : 0; home.setRoof(lift); renderer.shadowMap.needsUpdate = true; }
  for (const n of OVERHEAD) for (const m of meshes.get(n)) m.material = off ? ghost : solid;
  if (chosen?.item && !shown(chosen.item)) choose(null);
}
let place = 'home';
const best = () => (place === 'ut' ? CAMPUS : roofOff ? INSIDE : HOME);
function goTo(next) {
  if (!['home', 'ut'].includes(next)) next = 'home';
  place = next; $('roof').hidden = $('homebar').hidden = place !== 'home'; $('lights').hidden = place !== 'ut';
  for (const b of document.querySelectorAll('#places button')) b.setAttribute('aria-pressed', b.dataset.place === place);
}
$('places').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { choose(null); goTo(b.dataset.place); fly(best()); } });
function setLights(mode) {
  if (!['normal', 'top', 'all', 'one', 'ut'].includes(mode)) mode = 'normal';
  lights = mode; try { localStorage.setItem('tower', mode); } catch {} // remembered on this phone
  for (const b of document.querySelectorAll('#lights button')) b.setAttribute('aria-pressed', b.dataset.lights === mode);
}
$('lights').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLights(b.dataset.lights); });
// Christmas decorations go up and come down with the season unless you pick otherwise; that choice lasts until the season changes.
const day = new Date(), season = (day.getMonth() === 10 && day.getDate() >= 25) || day.getMonth() === 11 || (day.getMonth() === 0 && day.getDate() <= 6);
function setXmas(next, keep = true) {
  christmas = { up: !!next.up, lit: !!next.up && !!next.lit };
  setChristmas(christmas); renderer.shadowMap.needsUpdate = true;
  if (chosen?.item && !shown(chosen.item)) choose(null);
  for (const b of document.querySelectorAll('#homebar [data-x=up], #homebar [data-x=lit]')) b.setAttribute('aria-pressed', christmas[b.dataset.x]);
  if (keep) try { localStorage.setItem('christmas', JSON.stringify({ ...christmas, season })); } catch {}
}
// Night at home is its own switch; the UT view's night comes from the Tower lights.
let homeNight = false;
function setHomeNight(on) { homeNight = !!on; $('homebar').querySelector('[data-x=night]').setAttribute('aria-pressed', homeNight); try { localStorage.setItem('homeNight', homeNight ? '1' : ''); } catch {} }
$('homebar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.x === 'night') return setHomeNight(!homeNight);
  setXmas(b.dataset.x === 'up' ? { up: !christmas.up, lit: !christmas.up } : { up: true, lit: !christmas.lit || !christmas.up }); // Lights puts the decorations up too
});
// Each lawn's look (back 173, front 174), picked in its card, each on its own. Later this can come from real data (last mowed, last rain, season).
const LAWN_KEYS = { back: ['lawn', 'lawn', 'lawnLeaves', 'leaves'], front: ['frontLawn', 'frontlawn', 'frontLawnLeaves', 'frontleaves'] }; // localStorage and ?query keys: look, then leaves
const lawnOf = (item) => Object.keys(LAWNS).find((k) => LAWNS[k].item === item);
const lawnLook = {}, lawnNow = {}, lawnLeaves = {};
function setLawnLook(name, look, keep = true) {
  if (!LAWNS[name].looks.includes(look)) look = 'mowed';
  lawnLook[name] = look; showLawnLook();
  if (keep) try { localStorage.setItem(LAWN_KEYS[name][0], look); } catch {}
}
function showLawnLook() {
  const roofCard = chosen?.item === 1;
  $('leaves').firstChild.textContent = roofCard ? 'Leaves on the roof' : 'Leaves and twigs'; $('leaves').lastChild.textContent = roofCard ? 'need clearing' : 'need picking up';
  if (roofCard) $('leaves').setAttribute('aria-pressed', roofLeaves);
  const name = lawnOf(chosen?.item); if (!name) return;
  const { looks } = LAWNS[name]; $('lawn').style.setProperty('--n', looks.length > 4 ? 3 : looks.length); // six looks: two rows of three
  for (const b of document.querySelectorAll('#lawn button')) { b.hidden = !looks.includes(b.dataset.lawn); b.setAttribute('aria-pressed', b.dataset.lawn === lawnLook[name]); }
  $('leaves').setAttribute('aria-pressed', !!lawnLeaves[name]);
}
function setLawnLeaves(name, on, keep = true) { lawnLeaves[name] = !!on; showLawnLook(); if (keep) try { localStorage.setItem(LAWN_KEYS[name][2], on ? '1' : ''); } catch {} }
let roofLeaves = false, roofLeafNow = 0;
function setRoofLeafPile(on, keep = true) { roofLeaves = !!on; showLawnLook(); if (keep) try { localStorage.setItem('roofLeaves', on ? '1' : ''); } catch {} }
$('leaves').addEventListener('click', () => { if (chosen?.item === 1) return setRoofLeafPile(!roofLeaves); const name = lawnOf(chosen?.item); if (name) setLawnLeaves(name, !lawnLeaves[name]); });
$('lawn').addEventListener('click', (e) => { const b = e.target.closest('button'), name = lawnOf(chosen?.item); if (b && name) setLawnLook(name, b.dataset.lawn); });
// Sonos groups: on or off, switched in any of the group's speakers' cards. Later this can come from a real system.
const playing = {};
function showSonos() {
  const g = ITEMS[chosen?.item]?.sonos; if (!g) return;
  $('sonos').firstChild.textContent = SONOS_GROUPS[g].name + (SONOS_GROUPS[g].items.length > 1 ? ' speakers' : ' speaker'); $('sonos').lastChild.textContent = playing[g] ? 'playing' : 'off';
  $('sonos').setAttribute('aria-pressed', !!playing[g]);
}
function setPlaying(g, on, keep = true) { playing[g] = !!on; setSonos(g, on); showSonos(); if (keep) try { localStorage.setItem('sonos', JSON.stringify(playing)); } catch {} }
$('sonos').addEventListener('click', () => { const g = ITEMS[chosen?.item]?.sonos; if (g) setPlaying(g, !playing[g]); });
$('roof').addEventListener('click', () => { setRoof(!roofOff); fly(best()); });
$('reset').addEventListener('click', () => fly(best()));

const at = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => { flight = null; down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || e.timeStamp - down.t > 600) return;
  if (card.classList.contains('typing')) { $('text').blur(); return; }
  at.set((e.clientX / canvas.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2);
  ray.setFromCamera(at, camera);
  const hit = ray.intersectObject(world, true).find(solidHit);
  if (!hit) return choose(null);
  const n = hit.object.userData.item, local = world.worldToLocal(hit.point.clone()), x = Math.round(local.x), y = Math.round(local.y);
  choose(n ? { item: n, name: ITEMS[n].name, x, y } : { name: `${placeName(local.x, local.y)}, spot ${x}, ${y}`, x, y, point: hit.point.clone() });
});

// ---- Start, and keep the view when the page reloads itself after an edit ----
const query = new URLSearchParams(location.search), num = (k, d) => (query.has(k) ? Number(query.get(k)) : d);
const saved = JSON.parse(sessionStorage.getItem('view') || 'null'); sessionStorage.removeItem('view');
setRoof(saved?.roofOff ?? query.has('open'), true);
if (saved?.numbers || query.has('numbers')) $('labels').click();
let lit; try { lit = localStorage.getItem('tower'); } catch {}
setLights(query.get('lights') ?? lit);
let kept; try { kept = JSON.parse(localStorage.getItem('christmas')); } catch {}
const asked = { off: { up: false }, up: { up: true }, lit: { up: true, lit: true } }[query.get('christmas')];
setXmas(asked ?? (kept?.season === season ? kept : { up: season, lit: season }), false);
let dark; try { dark = localStorage.getItem('homeNight'); } catch {}
setHomeNight(query.has('night') ? query.get('night') !== '0' : dark);
const lawnGoal = (name) => ({ ...LAWN_LOOKS[lawnLook[name]], leaves: lawnLeaves[name] ? 1 : 0 });
for (const [name, [store, q, leafStore, leafQ]] of Object.entries(LAWN_KEYS)) {
  let mown, fallen; try { mown = localStorage.getItem(store); fallen = localStorage.getItem(leafStore); } catch {}
  setLawnLook(name, query.get(q) ?? mown, !query.has(q)); setLawnLeaves(name, query.has(leafQ) ? query.get(leafQ) !== '0' : fallen, false);
  lawnNow[name] = lawnGoal(name); setLawn(name, lawnNow[name]);
}
let heard = {}; try { heard = JSON.parse(localStorage.getItem('sonos')) || {}; } catch {}
const askedSonos = query.has('sonos') ? query.get('sonos').split(',') : null;
for (const g of Object.keys(SONOS_GROUPS)) setPlaying(g, askedSonos ? askedSonos.includes(g) : heard[g], !askedSonos);
let piled; try { piled = localStorage.getItem('roofLeaves'); } catch {}
setRoofLeafPile(query.has('roofleaves') ? query.get('roofleaves') !== '0' : piled, false); roofLeafNow = +roofLeaves; setRoofLeaves(roofLeafNow);
goTo(saved?.place ?? query.get('place') ?? 'home');
const first = best();
look(saved ? { ...saved, target: new THREE.Vector3(...saved.target) } : view({ target: first.target, angle: num('angle', first.angle), tilt: num('tilt', first.tilt), width: num('width', first.width) }));
controls.addEventListener('change', () => {
  const t = controls.target;
  t.x = THREE.MathUtils.clamp(t.x, -110, SPACING + 110); t.z = THREE.MathUtils.clamp(t.z, -240, 240);
  t.y = THREE.MathUtils.clamp(t.y, -4, 12);
});
if (!PUBLIC) loadNotes().catch(() => {});

let last = 0, artTurned = false; const eyeAt = new THREE.Vector3();
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  if (flight) { const k = Math.min(1, (performance.now() - flight.start) / 900), e = ease(k), { from: a, end: b } = flight, mix = THREE.MathUtils.lerp;
    look({ target: a.target.clone().lerp(b.target, e), angle: mix(a.angle, b.angle, e), tilt: mix(a.tilt, b.tilt, e), dist: mix(a.dist, b.dist, e) }); if (k === 1) flight = null; }
  else controls.update();
  const goal = roofOff ? 1 : 0;
  if (lift !== goal) { lift = goal > lift ? Math.min(1, lift + dt * 1.25) : Math.max(0, lift - dt * 1.25); home.setRoof(lift); renderer.shadowMap.needsUpdate = true; }
  const on = lights !== 'normal' ? 1 : 0, want = { warm: !on ? glow.warm : lights === 'top' ? 0 : 1, one: +(lights === 'one'), ut: +(lights === 'ut'), night: place === 'ut' ? on : place === 'home' ? +homeNight : 0, glow: on }; // going out keeps its color
  let changed = false;
  for (const [key, to] of Object.entries(want)) if (glow[key] !== to) {
    const step = quick || t < 100 || (glow.glow === 0 && key === 'warm') ? 1 : dt * 1.3;
    glow[key] = Math.abs(to - glow[key]) <= step ? to : glow[key] + Math.sign(to - glow[key]) * step; changed = true;
  }
  if (changed) setNight();
  for (const name in lawnNow) { // ease from one look to the next
    const now = lawnNow[name], to = lawnGoal(name); let grown = false;
    for (const k in to) if (now[k] !== to[k]) { const step = quick ? 1 : dt * 0.9; now[k] = Math.abs(to[k] - now[k]) <= step ? to[k] : now[k] + Math.sign(to[k] - now[k]) * step; grown = true; }
    if (grown) setLawn(name, now);
  }
  if (roofLeafNow !== +roofLeaves) { const step = quick ? 1 : dt * 0.9; roofLeafNow = Math.abs(+roofLeaves - roofLeafNow) <= step ? +roofLeaves : roofLeafNow + Math.sign(+roofLeaves - roofLeafNow) * step; setRoofLeaves(roofLeafNow); }
  const reach = controls.getDistance(); scene.fog.near = reach + 110; scene.fog.far = reach + 520;
  // Pictures above the cut walls: only from the front.
  if (lift > 0 || artTurned) { const c = world.worldToLocal(eyeAt.copy(camera.position)); artTurned = lift > 0; for (const a of wallArt) a.g.visible = !artTurned || (c.x - a.x) * a.nx + (c.y - a.y) * a.ny > 0; }
  tickSonos(t / 1000, dt);
  checkPins(t); drawPins();
  renderer.render(scene, camera);
});
renderer.shadowMap.needsUpdate = true;

// Reload when the files change on the server, so edits show up on the phone by themselves.
let rev = null;
if (!PUBLIC) setInterval(async () => {
  if (document.hidden) return;
  try {
    const now = await (await fetch('/rev', { cache: 'no-store' })).text();
    if (rev && now !== rev && !$('text').value) { // never throw away a half-written note
      const v = here(); sessionStorage.setItem('view', JSON.stringify({ ...v, target: v.target.toArray(), roofOff, numbers, place })); location.reload();
    } else rev ??= now;
  } catch { /* the server is restarting; try again next time */ }
}, 2500);

window.__home = { renderer, camera, controls, scene, world, anchors, toScreen, HOUSE, CUT };
