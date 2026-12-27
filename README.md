# Home Life

A toy-model map you can fly around in the browser. One hex tile is a house whose roof lifts off. The tile next door is a tiny University of Texas campus with a Tower that lights up orange.

![The house tile](docs/home.png)

| Roof off | UT campus |
| --- | --- |
| ![The house with its roof off](docs/roof-off.png) | ![The UT campus tile](docs/ut.png) |

The look is borrowed from the opening titles of HBO's *Silicon Valley*: plastic models on a table, seen through a long lens.

This is a trimmed copy of a personal project. The address, notes, source photos and a few other tiles have been left out.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start
```

Then open <http://localhost:5008>.

## Things to try

- Drag to turn, pinch or scroll to zoom.
- **Roof off** lifts the roof and slices the walls so you can see into the rooms.
- **Numbers** labels everything on the map.
- **Tap anything** to see its name. Tap a lawn to make it overgrown, dry or covered in leaves. Tap a speaker (roof off) to play music.
- **UT** flies to campus, where the buttons change the Tower's lights.
- **Christmas**, **Lights** and **Night** change the house.

## How it's built

It is plain JavaScript and [three.js](https://threejs.org). There is no framework, no bundler, and no 3D model or texture files: every shape and surface is made by code when the page loads.

### 1. Measure in feet

[`plan.js`](public/world/plan.js) is the floor plan as numbers. X runs left to right seen from the street, Y runs from the front wall to the back, and Z is up. A wall is just four numbers:

```js
[0, 0, 60.2, 0.5] // x0, y0, x1, y1: the front wall, 60.2 ft long and half a foot thick
```

The walls came from a SketchUp model of the house, read with [`skp_extract.py`](scripts/skp_extract.py). Most of the rest was placed by eye from photos. `ground(x, y)` in the same file gives the height of the land at any spot.

### 2. Build shapes from simple parts

[`builder.js`](public/world/builder.js) is a small kit with parts such as boxes, tapered limbs and lumpy balls of leaves. A tree is a few limbs plus a few puffs. Each object's parts are merged into one mesh, which keeps the map fast enough for a phone.

### 3. Paint the surfaces

[`textures.js`](public/world/textures.js) draws the grass, brick, stone, rugs and posters on 2D canvases, then wraps them onto the shapes.

### 4. Give everything a number

[`items.js`](public/world/items.js) lists every object with a permanent number: 47 is the loquat tree. Each mesh carries its number, so a tap can look up what was hit.

### 5. Put it on screen

[`app.js`](public/app.js) handles the camera, sun, buttons and taps. A narrow 14° lens is what makes it look like a miniature.

A few of the tricks:

- **Lifting the roof:** the roof is its own group that rises and fades, while a clipping plane slices the walls at 4.4 ft.
- **Lawns:** a shader recolors only the green pixels of the painted ground, so paths and paving stay put.
- **Tower windows:** they spell the last two digits of the current year.

## How it was made

It was built by talking to an AI coding agent, Claude Code. The numbers and notes are how that worked:

1. Tap something on the map and leave a note, such as "move this south".
2. The server saves it to `data/notes.json` with the object's number and position.
3. The agent reads the open notes and edits the code.
4. The page notices the change and reloads itself, keeping the same view.

## Where things are

| File | What it does |
| --- | --- |
| `server.mjs` | Serves the page, saves notes, tells open pages to reload |
| `public/app.js` | Camera, light, buttons, taps |
| `public/world/plan.js` | Measurements, walls, rooms, ground height |
| `public/world/items.js` | The numbered list of things |
| `public/world/house.js`, `furniture.js` | The house and what's in it |
| `public/world/terrain.js`, `garden.js`, `lawn.js` | Land, fences, plants, grass, leaves |
| `public/world/campus.js` | UT: Tower, stadium, arena, night lights |
| `public/world/christmas.js`, `sonos.js`, `flags.js`, `cars.js` | Decorations, speakers, porch flag, car |
| `public/world/tiles.js` | The quiet countryside around the edges |
| `scripts/build.mjs` | `npm run build` makes a view-only copy in `dist/` for any static host |

To make a change, start small: edit a color in `house.js` or move something in `garden.js`, save, and watch the open page reload.

---

A fan project, not affiliated with the University of Texas or any brand shown.
