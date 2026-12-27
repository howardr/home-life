// Plan coordinates, in feet, from a SketchUp model of the house:
//   X runs left to right seen from the street, Y runs from the front wall back, Z is up (0 = floor).
// The front and back yards are shortened so the whole lot fits one hex tile.
export const CENTER = { x: 30, y: 27 };
export const HEX = 84; // center to corner; corners point at the street and the back fence
export const SPACING = HEX * Math.sqrt(3) + 2.2; // center to center of neighboring tiles
export const UT = { x: CENTER.x + SPACING, y: CENTER.y, z: -4.6 }; // the tile to the east
export const BASE = { x0: CENTER.x - 73, x1: CENTER.x + 73, y0: CENTER.y - HEX, y1: CENTER.y + HEX };
export const corner = (k, r = HEX) => { const a = Math.PI / 6 + (k * Math.PI) / 3; return [CENTER.x + Math.cos(a) * r, CENTER.y + Math.sin(a) * r]; };
export function insideHex(x, y, margin = 0) {
  const dx = Math.abs(x - CENTER.x), dy = Math.abs(y - CENTER.y), reach = HEX * Math.sqrt(3) / 2 - margin;
  return dx <= reach && dx / 2 + dy * Math.sqrt(3) / 2 <= reach;
}

export const HOUSE = {
  front: { x0: 0, x1: 60.2, y0: 0, y1: 29.3 },
  back: { x0: 17, x1: 60.2, y0: 29, y1: 48.3 },
  wallTop: 8.75,
  base: -0.5,
};
export const YARD = { left: -3.8, right: 64.6, back: 88, street: -24.5, fence: -20.5 }; // street: the stone wall; fence: the front fence.
export const DRIVE = { x0: 1, x1: 17.4, wideTo: -9.5 }; // near the house it widens left to the side gate
export const DISH = { turn: 20, elevation: 64 }; // degrees: how far the dish is turned, and how high it looks
export const ROAD = { y0: -46, y1: -30 };

// Front garden: a brick walk along the front of the house from the porch to the garden gate in the drive fence,
// stepping stones from the door straight toward the street and then on a diagonal to the front gate, and the mulch bed between them.
export const FRONT_WALK = [[18.9, -5.3, 34.9, 0], [34.9, -4.3, 40.4, 0]]; // x0, y0, x1, y1
export const STONES = { door: [36.6, -5.1], turn: [36.6, -8.9], gate: [22.25, -19.6] };
export const GARDEN = [[18.95, -5.3], [35.0, -5.3], [35.0, -8.0], [21.3, -18.2], [20.6, -20.4], [18.95, -20.4]];
export function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit; }
  return hit;
}
export const BED = { x: 10.6, y: 32.2, r: 2.7 }; // round dirt bed under the patio pecan
export const PIT = { x: 3.4, y: 64 }; // fire pit, with three rings of stepping stones round it: [x, y, angle]
export const PIT_STONES = [0, 1, 2].flatMap((ring) => Array.from({ length: 8 + ring * 5 }, (_, i) => {
  const a = (i / (8 + ring * 5)) * Math.PI * 2 + ring, d = 2.6 + ring * 1.9;
  return [PIT.x + Math.cos(a) * d, PIT.y + Math.sin(a) * d, a];
}));

// Stone wall behind the house: [x0, x1, top], stepping down to the right.
export const BACK_WALL = [[17, 29.3, 3.5], [29.3, 34.3, 2.7], [34.3, 38.9, 2.1], [38.9, 42.9, 1.5], [42.9, 60.2, 0.9]];
// Angled wall between the patio and the raised yard.
export const PATIO_WALL = { a: [-3.8, 43.6], b: [17, 52], top: 3.5 };

// Walls as [x0, y0, x1, y1]; gaps are doorways.
export const OUTER_WALLS = [
  [0, 0, 60.2, 0.5], [0, 0.5, 0.45, 29.3], [0.45, 28.85, 17.4, 29.3], [17, 29.3, 17.45, 48.3], [17.45, 47.85, 60.2, 48.3], [59.75, 0.5, 60.2, 47.85],
];
export const INNER_WALLS = [
  [17.4, 0.5, 17.75, 23.6], [5.1, 23.2, 14.1, 23.6], [16.8, 23.2, 17.4, 23.6], [5.1, 23.6, 5.5, 28.85], [13.2, 23.6, 13.6, 24.1], [13.2, 26.8, 13.6, 28.85],
  [13.6, 27.3, 14.1, 27.7], [16.8, 27.3, 17.4, 27.7], [17.4, 26.9, 17.75, 29.3], [17.75, 11.9, 20.5, 12.25], [23.2, 11.9, 28.4, 12.25], [28.4, 11.9, 28.75, 23],
  [26.2, 22.6, 28.4, 23], [17.75, 21.9, 19.9, 22.3], [17.75, 28.85, 28.5, 29.3],
  [40.2, 3.2, 40.6, 12.8], [40.2, 15.4, 40.6, 29], [36.8, 32, 37.2, 47.85], [40.6, 28.6, 59.75, 29],
  [51.1, 29, 51.5, 34.5], [51.1, 37.5, 51.5, 43.6], [51.1, 46.2, 51.5, 47.85], [51.5, 41.6, 59.75, 42],
  [40.6, 3.3, 43, 3.7], [43, 0.5, 43.35, 5.7], [43, 9.7, 43.35, 11.9], [40.6, 11.9, 46.4, 12.25], [49, 11.9, 59.75, 12.25],
  [40.6, 15.8, 42.2, 16.2], [44.9, 15.8, 45.7, 16.2], [47.7, 15.8, 48.7, 16.2], [51.4, 15.8, 54.3, 16.2], [58.3, 15.8, 59.75, 16.2],
  [52.3, 12.25, 52.7, 15.8], [45.1, 16.2, 45.5, 20], [45.5, 18.1, 48, 18.5], [45.5, 19.65, 48, 20], [48, 16.2, 48.4, 28.6],
];
// The angled wall into the main bedroom, either side of its door: [a, b].
export const ANGLED_WALLS = [[[37, 32.1], [37.75, 31.35]], [[39.65, 29.5], [40.4, 28.8]]];

// Rooms as item number, floor kind and rectangles. Wood everywhere except the kitchen, baths, garage and the two small rooms by it. Names for 62 to 76 are guesses from the layout.
// 77 is open to the front room: the part in front of the fireplace is the office. Same wood, stained darker, with a pale line round it.
export const ROOMS = [
  [60, 'concrete', [[0.45, 0.5, 17.4, 23.2], [0.45, 23.2, 5.1, 28.85]]], [62, 'tile', [[5.5, 23.6, 13.2, 28.85]]], [63, 'tile', [[13.6, 23.6, 17.75, 28.85], [13.2, 24.1, 13.6, 26.8]]],
  [64, 'tile', [[17.75, 12.25, 28.4, 28.85]]], [77, 'office', [[17.75, 0.5, 28.4, 11.9]]], [65, 'wood', [[28.4, 0.5, 40.2, 11.9], [28.75, 11.9, 40.2, 23], [28.4, 23, 40.2, 29.3], [20.5, 11.9, 23.2, 12.25]]],
  [66, 'wood', [[17.45, 29.3, 36.8, 47.85]]], [67, 'wood', [[37.2, 29, 51.1, 47.85]]], [68, 'tile', [[51.1, 29, 59.75, 41.6]]], [69, 'wood', [[51.1, 42, 59.75, 47.85]]],
  [70, 'tile', [[40.6, 16.2, 48, 28.6]]], [71, 'wood', [[48.4, 16, 59.75, 28.6]]], [72, 'wood', [[40.2, 12.25, 52.3, 16]]], [73, 'wood', [[43.35, 0.5, 59.75, 12.1]]],
  [74, 'wood', [[40.2, 0.5, 43, 3.3]]], [75, 'wood', [[40.6, 3.7, 43.35, 11.9]]], [76, 'wood', [[52.7, 12.25, 59.75, 16]]],
];

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const RAISE = [[27, 3.25], [32, 2.5], [36.5, 1.9], [41, 1.3], [45, 0.65], [65, 0.4]];
function raise(x) {
  if (x <= RAISE[0][0]) return RAISE[0][1];
  for (let i = 1; i < RAISE.length; i++) {
    if (x <= RAISE[i][0]) return mix(RAISE[i - 1][1], RAISE[i][1], (x - RAISE[i - 1][0]) / (RAISE[i][0] - RAISE[i - 1][0]));
  }
  return RAISE.at(-1)[1];
}
export function abovePatioWall(x, y) {
  const { a, b } = PATIO_WALL;
  return x < b[0] && y > a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}

const onDrive = (x, y) => x >= (y > DRIVE.wideTo ? YARD.left : DRIVE.x0) && x < DRIVE.x1;

export function ground(x, y) {
  if (y < ROAD.y0) return -4.4;
  if (y < ROAD.y1) return -4.9;
  if (y < YARD.street) return -4.4;
  if (y < 0) {
    const t = -y / -YARD.street;
    if (onDrive(x, y)) return mix(-0.4, -4.4, smooth(0.05, 1.05, t));
    if (x < DRIVE.x0) return mix(3.2, -4.35, t);
    return mix(mix(-0.4, -1.3, t), mix(-0.4, -4.4, t), smooth(64.5, 70, x));
  }
  if (x < YARD.left) return 3.2;
  const back = raise(x) + (3.1 - raise(x)) * smooth(54, 84, y) * 0.75;
  if (abovePatioWall(x, y) || (y > 52 && x < YARD.right)) return back;
  if (x >= YARD.right) return mix(-0.4, back, smooth(44, 70, y));
  return -0.4;
}

// A plain name for any patch of ground, for "put it here".
export function placeName(x, y) {
  if (Math.abs(x - UT.x) < SPACING / 2) return 'UT campus';
  if (y < ROAD.y0) return 'Across the street';
  if (y < ROAD.y1) return 'Street';
  if (y < YARD.street) return 'Sidewalk';
  if (y > YARD.back) return 'Behind the fence';
  if (y < 0 && x < YARD.right) return onDrive(x, y) ? 'Driveway' : x < DRIVE.x0 ? 'Left neighbor' : 'Front yard';
  if (x < YARD.left) return 'Left neighbor';
  if (x > YARD.right) return 'Right neighbor';
  if (abovePatioWall(x, y) || y > 52) return 'Backyard';
  return x < 17.4 ? 'Patio' : y > 48 ? 'Behind the house' : 'Side yard';
}
