// Easter egg behind the Korean name on the home page: a tiny, deliberately over-the-top LiDAR SLAM
// "simulator". A little me (outfit from the profile photo) wears a mapping backpack with a LiDAR on a
// mast and runs around a made-up park: Dalgu (the DGIST mascot) floats in the pond, a golden Dalgu
// statue and a DGIST letter sculpture stand in the plaza, and the APRL lab sits under its own private
// thunderstorm. The full screen is the third-person view; the inset at the bottom right is the
// point-cloud map that the scans pile up into, plus the trajectory.
// Loaded on demand (import('./easter.js')), so three.js is only fetched when the egg is opened.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ---------- world ----------
// Everything the LiDAR can hit is a box, a sphere or an upright cylinder, so rays are cheap to cast.
// Shapes marked noMesh are hit boxes for models drawn separately (Dalgu, the statue).
const X0 = -18, Z0 = -13, SX = 36, SZ = 26;
const BOXES = [], SPHERES = [], CYLS = [], DECOR = [];
const box = (cx, cz, w, d, h, y0, color, extra = {}) => BOXES.push({ cx, cz, w, d, h, y0, color, ...extra });
const sph = (x, y, z, r, color, extra = {}) => SPHERES.push({ x, y, z, r, color, ...extra });
const cyl = (x, z, r, h, y0, color, extra = {}) => CYLS.push({ x, z, r, h, y0, color, ...extra });
const POND = { x0: 6, x1: 14, z0: 3, z1: 10.5 };   // water: no LiDAR return, can't walk in
const LAB = { x0: -16, x1: -8, z0: -11.4, z1: -5 };  // the lab, plus its storm
const DALGU_POND = { x: 12.3, z: 7.4 }, STATUE = { x: 0.6, z: 4.9, s: 2 };
// Spot, Go2 and RB-Y1 wander around the lab: start spot, hit radius/height (a moving upright cylinder), speed m/s
const ROBOTS = {
  spot: { x: -13.4, z: -7.6, r: 0.5, h: 0.56, speed: 0.9 },
  go2: { x: -10.9, z: -7.9, r: 0.36, h: 0.38, speed: 1.2 },
  rby1: { x: -9.0, z: -8.3, r: 0.36, h: 1.53, speed: 0.5 },
};
const ROAM = { x0: -14.7, x1: -8.9, z0: -9.2, z1: -5.7 };   // free floor inside the lab
const C = {
  dalgu: 0x6090c8, cream: 0xf8f0e0, blush: 0xf8b0c0, tongue: 0xf88098, fish: 0xf8c860,   // Dalgu manual palette
  dg: 0x00a0e0, ist: 0x004090,                                                            // DGIST logo
};

// blocky DGIST letters (5 x 5 cells), merged into one box per run of cells in a row
const GLYPHS = {
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  G: ['.####', '#....', '#..##', '#...#', '.####'],
  I: ['#', '#', '#', '#', '#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
};

(() => {
  const HEDGE = 0x5fae5a, WOOD = 0xb08562, GRIM = 0x5d6170, STONE = 0x9ca3af;
  // hedge around the park
  box(0, Z0 + 0.4, SX, 0.8, 1.3, 0, HEDGE); box(0, -Z0 - 0.4, SX, 0.8, 1.3, 0, HEDGE);
  box(X0 + 0.4, 0, 0.8, SZ, 1.3, 0, HEDGE); box(-X0 - 0.4, 0, 0.8, SZ, 1.3, 0, HEDGE);

  // APRL lab: grim walls, a doorway, desks buried in paper and coffee, the whiteboard of doom
  box(-12, -11.4, 8, 0.25, 1.7, 0, GRIM); box(-15.9, -8.2, 0.25, 6.6, 1.7, 0, GRIM); box(-8.1, -8.2, 0.25, 6.6, 1.7, 0, GRIM);
  box(-14.45, -5, 3.1, 0.25, 1.7, 0, GRIM); box(-9.55, -5, 3.1, 0.25, 1.7, 0, GRIM);   // 1.8 m doorway
  box(-12, -4.86, 2, 0.04, 0.5, 1.15, 0x111111, { label: { text: 'APRL', style: 'neon', flicker: true } });
  box(-12, -5, 8.3, 0.4, 0.12, 1.7, 0x3a3d48);                     // roof trim over the front
  box(-12, -11.22, 2.6, 0.06, 1, 0.55, 0xffffff, { label: { text: 'DEADLINE: TODAY\nReviewer #2: reject', style: 'board' } });
  for (const x of [-14, -10.3]) {
    box(x, -10.2, 2.4, 1, 0.7, 0, WOOD); box(x, -10.45, 0.7, 0.05, 0.42, 0.7, 0x2d3340);
    box(x - 0.8, -10, 0.35, 0.3, 0.55, 0.7, 0xffffff); box(x + 0.75, -9.95, 0.3, 0.25, 0.32, 0.7, 0xffffff);   // paper stacks
    for (let k = 0; k < 4; k++) cyl(x + 0.35, -9.85, 0.05, 0.12, 0.7 + k * 0.12, 0xf4f1ea);                   // coffee cup tower
  }
  box(-15.4, -7.4, 0.6, 2.4, 1.5, 0, 0x8d99ae);                    // shelf
  // the lab's robots, all facing the door (hit shapes only; the models are built in open())
  // the lab's robots: one moving hit cylinder each (the models are loaded in open() and move with these)
  for (const [name, b] of Object.entries(ROBOTS)) cyl(b.x, b.z, b.r, b.h, 0, 0, { noMesh: true, robot: name });
  for (const x of [-12.95, -11.05]) cyl(x, -4.45, 0.16, 0.5, 0, 0xff8c42, { cone: true });   // traffic cones
  // front yard graveyard and a dead tree
  box(-14.6, -3.9, 0.7, 0.18, 0.85, 0, STONE, { label: { text: 'RIP\nWEEKEND', style: 'stone' } });
  box(-9.4, -3.9, 0.7, 0.18, 0.85, 0, STONE, { label: { text: 'RIP\nSLEEP', style: 'stone' } });
  box(-15.6, -2.4, 0.7, 0.18, 0.85, 0, STONE, { label: { text: 'RIP\nSOCIAL\nLIFE', style: 'stone' } });
  cyl(-9.6, -2.3, 0.14, 1.9, 0, 0x5b4a3f);
  DECOR.push(['deadtree', -9.6, -2.3]);

  // DGIST letter sculpture on a plinth at the end of the path
  const cell = 0.3, letters = 'DGIST', widths = [...letters].map(c => GLYPHS[c][0].length);
  const total = (widths.reduce((a, b) => a + b, 0) + letters.length - 1) * cell, PX = -3.6, PZ = -7.6, PH = 0.25;
  box(PX, PZ, total + 0.6, 1.1, PH, 0, 0xe5e7eb);
  let lx = PX - total / 2;
  [...letters].forEach((ch, n) => {
    GLYPHS[ch].forEach((row, r) => {
      for (const m of row.matchAll(/#+/g)) {
        const w = m[0].length * cell;
        box(lx + m.index * cell + w / 2, PZ, w, 0.45, cell, PH + (4 - r) * cell, n < 2 ? C.dg : C.ist, { gloss: true, solid: true });
      }
    });
    lx += (widths[n] + 1) * cell;
  });

  // golden Dalgu statue on a pedestal (hit shapes only; the model is built in open())
  cyl(STATUE.x, STATUE.z, 0.95, 0.8, 0, 0xd6d3cd, { label: true });
  sph(STATUE.x, 0.8 + 0.42 * STATUE.s, STATUE.z, 0.36 * STATUE.s, 0, { noMesh: true });
  sph(STATUE.x, 0.8 + 0.98 * STATUE.s, STATUE.z, 0.38 * STATUE.s, 0, { noMesh: true });

  // terraces with a flag on top (each step 0.3 m, so you can walk up)
  box(12, -7.5, 8, 7, 0.3, 0, 0xc9b79c); box(13, -8.6, 6, 4.8, 0.6, 0, 0xd8c7ab); box(14.25, -9.6, 3.5, 2.8, 0.9, 0, 0xe7d8be);
  cyl(15, -10.2, 0.05, 2.1, 0.9, 0xeeeeee); box(15.42, -10.2, 0.8, 0.03, 0.5, 2.45, 0xff5a5f);
  sph(9.2, 0.75, -10.5, 0.45, 0x7cc576); sph(10.1, 0.65, -10.8, 0.35, 0x8fd18a);

  // pond: bridge, lily pads, a duck, and Dalgu floating on his back
  box(10, 6.75, 1.6, 8.6, 0.25, 0, WOOD);
  box(9.24, 6.75, 0.08, 8.6, 0.45, 0.25, 0x8b5e3c); box(10.76, 6.75, 0.08, 8.6, 0.45, 0.25, 0x8b5e3c);
  sph(7.6, 0.12, 8.4, 0.2, 0xffd93d, { bob: true }); sph(7.82, 0.32, 8.4, 0.12, 0xffd93d, { bob: true });
  DECOR.push(['beak', 7.98, 0.3, 8.4], ['lily', 12.6, 4.6], ['lily', 7.4, 4.6], ['lily', 13, 9.8], ['lily', 7.2, 6.4]);
  sph(DALGU_POND.x, 0.3, DALGU_POND.z, 0.5, 0, { noMesh: true });
  sph(DALGU_POND.x + 0.3, 1.1, DALGU_POND.z, 0.5, 0, { noMesh: true });
  for (const [x, z] of [[5.4, 3.3], [14.6, 4.2], [6.1, 10.9], [14.2, 10.4]]) sph(x, 0, z, 0.42, 0xa3a8b3);   // rocks

  // trees (some in blossom), bushes and giant mushrooms
  const tree = (x, z, s = 1, leaf = 0x6fbf69) => {
    cyl(x, z, 0.17 * s, 1.1 * s, 0, 0x8b5e3c);
    sph(x, 1.6 * s, z, 0.85 * s, leaf); sph(x + 0.35 * s, 2.2 * s, z - 0.15 * s, 0.55 * s, leaf);
  };
  for (const [x, z, s, c] of [[-16, 2.4, 1.1], [-16.2, 8, 1], [-11, 11.3, 1.2], [-4.5, 11.4, 0.9, 0xf9a8d4], [2, 11.2, 1.1],
    [16.2, 1, 1], [16, -2.6, 0.9, 0xf9a8d4], [-6.2, -11.3, 1], [1.5, -11.2, 1.2], [5.6, -11, 0.9, 0xf9a8d4], [-4.4, 4.4, 1], [3.4, -5, 1.1]])
    tree(x, z, s, c);
  for (const [x, z] of [[-6.6, 2.6], [3.2, 7.4], [4.6, -1.8], [-14.6, 5.2], [16.3, 7.2], [1.6, -8.6]]) sph(x, 0.28, z, 0.5, 0x86cf7f);
  const shroom = (x, z, s, c) => { cyl(x, z, 0.13 * s, 0.7 * s, 0, 0xfff4e0); sph(x, 0.75 * s, z, 0.5 * s, c); };
  shroom(-8.6, 8.8, 1, 0xef4444); shroom(-7.6, 9.6, 0.7, 0xef4444); shroom(-2.2, 9.4, 0.85, 0x60a5fa);

  // benches and lamp posts along the path
  const bench = (x, z, rot) => {
    const [w, d] = rot ? [0.5, 1.5] : [1.5, 0.5];
    box(x, z, w, d, 0.1, 0.38, WOOD); box(x + (rot ? -0.22 : 0), z + (rot ? 0 : -0.22), rot ? 0.08 : 1.5, rot ? 1.5 : 0.08, 0.45, 0.48, WOOD);
    box(x, z, w * 0.85, d * 0.85, 0.38, 0, 0x6b7280);
  };
  bench(-6, -2.4, false); bench(4, 2.6, false); bench(-9.5, 5.5, true);
  for (const [x, z] of [[-7, 0], [-1.4, -2.4], [6, 0.2], [-2, 6.6]]) { cyl(x, z, 0.06, 2.3, 0, 0x4b5563); sph(x, 2.42, z, 0.18, 0xfff3b0, { glow: true }); }
})();

const AABB = BOXES.map(b => [b.cx - b.w / 2, b.y0, b.cz - b.d / 2, b.cx + b.w / 2, b.y0 + b.h, b.cz + b.d / 2]);
const inPond = (x, z) => x > POND.x0 && x < POND.x1 && z > POND.z0 && z < POND.z1;
const inLab = (x, z) => x > LAB.x0 - 0.3 && x < LAB.x1 + 0.3 && z > LAB.z0 - 0.3 && z < LAB.z1 + 0.6;

// ---------- height map for walking (0.25 m cells) ----------
// ground = top of the boxes that start near the floor; spheres/cylinders that reach body height and
// the pond block the cell. "reach" is the ground dilated by the body radius, used for stepping.
const CELL = 0.25, GW = SX / CELL, GH = SZ / CELL, STEP = 0.45, BLOCK = 99;
const ground = new Float32Array(GW * GH), reach = new Float32Array(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
  let h = 0;
  AABB.forEach((b, n) => {
    if (x <= b[0] || x >= b[3] || z <= b[2] || z >= b[5]) return;
    if (BOXES[n].solid) h = BLOCK; else if (b[1] <= 0.6) h = Math.max(h, b[4]);
  });
  if (inPond(x, z) && h === 0) h = BLOCK;
  for (const s of SPHERES) if (s.y - s.r < 0.9 && Math.hypot(x - s.x, z - s.z) < s.r * 0.85) h = BLOCK;
  for (const c of CYLS) if (!c.robot && c.y0 < 1 && Math.hypot(x - c.x, z - c.z) < c.r + 0.05) h = BLOCK;
  ground[j * GW + i] = h;
}
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  let h = 0;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const a = i + di, b = j + dj;
    h = Math.max(h, a < 0 || b < 0 || a >= GW || b >= GH ? BLOCK : ground[b * GW + a]);
  }
  reach[j * GW + i] = h;
}
const idx = (x, z) => {
  const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL);
  return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i;
};
const reachAt = (x, z) => { const k = idx(x, z); return k < 0 ? BLOCK : reach[k]; };
const groundAt = (x, z) => { const k = idx(x, z); return k < 0 ? 0 : Math.min(ground[k], 5); };

// ---------- LiDAR: 32 channels, 256 steps per turn, 10 Hz, 30 m; swept a slice per frame ----------
const CH = 32, AZ = 256, VMIN = -35, VMAX = 15, RANGE = 30, HZ = 10;
const VDIR = Array.from({ length: CH }, (_, c) => (VMIN + (VMAX - VMIN) * c / (CH - 1)) * Math.PI / 180);
function castRay(ox, oy, oz, dx, dy, dz) {
  let best = RANGE;
  if (dy < -1e-6) {                                  // ground (water returns nothing)
    const t = -oy / dy;
    if (t < best && !inPond(ox + dx * t, oz + dz * t)) best = t;
  }
  for (const b of AABB) {
    let t0 = 0, t1 = best, ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      const o = k === 0 ? ox : k === 1 ? oy : oz, d = k === 0 ? dx : k === 1 ? dy : dz;
      if (Math.abs(d) < 1e-9) { if (o < b[k] || o > b[k + 3]) ok = false; continue; }
      let ta = (b[k] - o) / d, tb = (b[k + 3] - o) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) ok = false;
    }
    if (ok && t0 > 0.05 && t0 < best) best = t0;
  }
  for (const s of SPHERES) {
    const px = ox - s.x, py = oy - s.y, pz = oz - s.z;
    const b = px * dx + py * dy + pz * dz, c = px * px + py * py + pz * pz - s.r * s.r, disc = b * b - c;
    if (disc < 0) continue;
    const t = -b - Math.sqrt(disc);
    if (t > 0.05 && t < best) best = t;
  }
  for (const c of CYLS) {
    const px = ox - c.x, pz = oz - c.z, a = dx * dx + dz * dz;
    if (a > 1e-9) {
      const b = px * dx + pz * dz, cc = px * px + pz * pz - c.r * c.r, disc = b * b - a * cc;
      if (disc >= 0) {
        const t = (-b - Math.sqrt(disc)) / a, y = oy + dy * t;
        if (t > 0.05 && t < best && y >= c.y0 && y <= c.y0 + c.h) best = t;
      }
    }
    if (dy < -1e-6) {                                // top cap
      const t = (c.y0 + c.h - oy) / dy;
      if (t > 0.05 && t < best && Math.hypot(px + dx * t, pz + dz * t) <= c.r) best = t;
    }
  }
  return best < RANGE ? best : -1;
}
function turbo(t) {                                  // turbo colormap (polynomial fit), t in [0, 1]
  t = Math.min(1, Math.max(0, t));
  const r = 0.13572138 + t * (4.6153926 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
  const g = 0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
  const b = 0.1066733 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
  return [r, g, b].map(v => Math.min(1, Math.max(0, v)));
}

const CSS = `
.sim-overlay { position: fixed; inset: 0; z-index: 1000; background: #bfe6ff; color: #1f2937;
  font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; opacity: 0; transition: opacity .25s; }
.sim-overlay.on { opacity: 1; }
.sim-overlay canvas { display: block; width: 100%; height: 100%; cursor: grab; }
.sim-overlay canvas:active { cursor: grabbing; }
.sim-overlay .lbl { position: absolute; padding: 4px 9px; border-radius: 8px; background: rgba(255,255,255,.82); pointer-events: none; }
.sim-overlay .lbl b { letter-spacing: .08em; margin-right: 8px; }
.sim-overlay .lbl.l { left: 14px; top: 14px; }
.sim-overlay .inset { position: absolute; border: 2px solid rgba(255,255,255,.9); border-radius: 4px;
  box-shadow: 0 8px 28px rgba(0,0,0,.25); pointer-events: none; }
.sim-overlay .inset .lbl { left: 8px; top: 8px; background: rgba(15,18,26,.72); color: #e2e8f0; }
.sim-overlay .hint { position: absolute; left: 14px; bottom: 14px; padding: 4px 9px; border-radius: 8px; background: rgba(255,255,255,.82); pointer-events: none; }
.sim-overlay .x { position: absolute; top: 12px; right: 14px; width: 34px; height: 34px; border-radius: 50%;
  border: 0; background: rgba(255,255,255,.85); color: #1f2937; font-size: 16px; cursor: pointer; }
.sim-overlay .x:hover { background: #fff; }
.sim-overlay .msg { position: absolute; inset: 0; display: grid; place-items: center; font-size: 14px; }
.sim-overlay .flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
`;

let active = null;

export async function open() {
  if (active) return;
  const ov = document.createElement('div');
  ov.className = 'sim-overlay';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'LiDAR SLAM easter egg');
  ov.innerHTML = `<style>${CSS}</style><div class="msg">booting simulator…</div>
    <button class="x" type="button" aria-label="Close">✕</button>`;
  document.body.append(ov);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => ov.classList.add('on'));

  let raf = 0, renderer = null, layout = () => {};
  const keys = new Set();
  const norm = k => (k.length === 1 ? k.toLowerCase() : k);
  const onKey = e => {
    if (e.key === 'Escape') { close(); return; }
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Shift| |w|a|s|d|W|A|S|D)$/.test(e.key)) { keys.add(norm(e.key)); e.preventDefault(); }
  };
  const onKeyUp = e => keys.delete(norm(e.key));
  const close = () => {
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true);
    removeEventListener('keyup', onKeyUp, true);
    removeEventListener('resize', layout);
    renderer?.dispose();
    ov.remove();
    document.body.style.overflow = prevOverflow;
    active = null;
  };
  addEventListener('keydown', onKey, true);
  addEventListener('keyup', onKeyUp, true);
  ov.querySelector('.x').addEventListener('click', close);
  active = { close };

  let THREE;
  try { THREE = await import(THREE_URL); } catch {
    ov.querySelector('.msg').textContent = 'could not load the 3D library — try again later';
    return;
  }
  if (active?.close !== close) return;   // closed while loading

  // ---------- renderer and layout: full-screen third-person view, map inset at the bottom right ----------
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setScissorTest(true);
  ov.querySelector('.msg').remove();
  ov.insertAdjacentHTML('afterbegin', `
    <div class="flash"></div>
    <div class="lbl l"><b>SIMULATION</b>ground truth · backpack LiDAR 32ch @ 10 Hz</div>
    <div class="inset"><div class="lbl"><b>SLAM MAP</b><span class="stats"></span></div></div>
    <div class="hint">W/S move · A/D or drag to turn · Shift run · Space jump · Esc close</div>`);
  ov.prepend(renderer.domElement);
  const stats = ov.querySelector('.stats'), insetEl = ov.querySelector('.inset');
  const flashEl = ov.querySelector('.flash');
  let W = 0, H = 0, iw = 0, ih = 0;
  layout = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H);
    iw = Math.round(Math.min(W * (W < 700 ? 0.55 : 0.34), 540)); ih = Math.round(iw * 0.72);
    Object.assign(insetEl.style, { width: `${iw}px`, height: `${ih}px`, right: '14px', bottom: '14px' });
  };
  layout();
  addEventListener('resize', layout);

  // ---------- simulation scene ----------
  const SKY = new THREE.Color(0xbfe6ff), GLOOM = new THREE.Color(0x474c59);
  const sim = new THREE.Scene();
  sim.background = SKY.clone();
  sim.fog = new THREE.Fog(SKY.clone(), 28, 70);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9bc58a, 1.7);
  sim.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
  sun.position.set(10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 18, bottom: -18, near: 1, far: 60 });
  sun.shadow.bias = -0.0005;
  sim.add(sun);
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...extra });
  const add = (geo, m, x, y, z, parent = sim) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  // painted text for signs: neon (lab sign), board (marker on a whiteboard), stone (engraved), plaque (bronze)
  const MARKER = '"Comic Sans MS", "Chalkboard SE", "Marker Felt", "Segoe Print", cursive';
  const SERIF = 'Georgia, "Times New Roman", serif';
  const textTex = ({ text, style }, aspect = 2) => {
    const c = document.createElement('canvas');
    const W = aspect >= 1 ? 1024 : Math.round(1024 * aspect), H = aspect >= 1 ? Math.round(1024 / aspect) : 1024;
    c.width = W; c.height = H;
    const g = c.getContext('2d'), [title, ...rest] = text.split('\n');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (str, font, maxW, size) => {   // shrink the font until the line fits
      for (; size > 8; size *= 0.93) { g.font = font(size); if (g.measureText(str).width <= maxW) break; }
      return size;
    };
    const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    if (style === 'neon') {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b1b25'); bg.addColorStop(1, '#0b0b10');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      round(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84, H * 0.12); g.strokeStyle = '#ff2d55'; g.lineWidth = H * 0.025;
      g.shadowColor = '#ff2d55'; g.shadowBlur = H * 0.12; g.stroke();
      const ty = rest.length ? H * 0.4 : H * 0.53;
      fit(title, s => `900 ${s}px "Arial Black", "Helvetica Neue", system-ui, sans-serif`, W * 0.7, rest.length ? H * 0.5 : H * 0.62);
      g.lineWidth = H * 0.03; g.strokeStyle = '#ff4d6d'; g.strokeText(title, W / 2, ty);
      g.fillStyle = '#ffe4ea'; g.fillText(title, W / 2, ty);
      if (rest.length) {
        fit(rest[0], s => `italic 600 ${s}px ${SERIF}`, W * 0.75, H * 0.16);
        g.shadowBlur = H * 0.08; g.fillStyle = '#ff9fb2'; g.fillText(rest[0], W / 2, H * 0.74);
      }
    } else if (style === 'board') {
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#eef1f5');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.lineWidth = H * 0.05; g.strokeStyle = '#b9c0ca'; g.strokeRect(0, 0, W, H);   // aluminium frame
      g.save(); g.translate(W * 0.47, H * 0.32); g.rotate(-0.03);
      fit(title, s => `700 ${s}px ${MARKER}`, W * 0.8, H * 0.3);
      g.fillStyle = '#d62828'; g.fillText(title, 0, 0);
      g.beginPath(); g.lineWidth = H * 0.018; g.strokeStyle = '#d62828';   // wavy underline
      for (let x = -W * 0.38; x <= W * 0.38; x += 6) g.lineTo(x, H * 0.15 + Math.sin(x / 14) * H * 0.02);
      g.stroke(); g.restore();
      rest.forEach((ln, k) => {
        g.save(); g.translate(W * 0.44, H * (0.66 + k * 0.17)); g.rotate(0.02);
        fit(ln, s => `700 ${s}px ${MARKER}`, W * 0.72, H * 0.17);
        g.fillStyle = '#1d4ed8'; g.fillText(ln, 0, 0); g.restore();
      });
      // doodle: a very tired face
      const fx = W * 0.88, fy = H * 0.66, r = H * 0.12;
      g.lineWidth = H * 0.014; g.strokeStyle = '#111827';
      g.beginPath(); g.arc(fx, fy, r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(fx - r * 0.5, fy - r * 0.2); g.lineTo(fx - r * 0.15, fy - r * 0.2); g.moveTo(fx + r * 0.15, fy - r * 0.2); g.lineTo(fx + r * 0.5, fy - r * 0.2); g.stroke();
      g.beginPath(); g.arc(fx, fy + r * 0.55, r * 0.35, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.fillStyle = '#60a5fa'; g.beginPath(); g.ellipse(fx - r * 0.33, fy + r * 0.12, r * 0.07, r * 0.16, 0, 0, Math.PI * 2); g.fill();
    } else if (style === 'stone') {
      const bg = g.createRadialGradient(W / 2, H * 0.4, W * 0.1, W / 2, H / 2, W * 0.9);
      bg.addColorStop(0, '#c3c8cf'); bg.addColorStop(1, '#868c95');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 900; k++) {   // speckles
        g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.12)';
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      round(W * 0.07, H * 0.06, W * 0.86, H * 0.88, W * 0.3); g.lineWidth = W * 0.012; g.strokeStyle = 'rgba(60,65,75,.45)'; g.stroke();
      const carve = (str, y, font) => {
        g.font = font;
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(str, W / 2, y + 3);
        g.fillStyle = '#3f4652'; g.fillText(str, W / 2, y);
      };
      g.font = `700 ${W * 0.3}px ${SERIF}`;
      carve(title, H * 0.3, g.font);
      g.fillStyle = '#3f4652'; g.fillRect(W * 0.3, H * 0.44, W * 0.4, H * 0.008);
      rest.forEach((ln, k) => {
        const s = fit(ln, s => `600 ${s}px ${SERIF}`, W * 0.72, W * 0.16);
        carve(ln, H * (0.56 + k * 0.14), `600 ${s}px ${SERIF}`);
      });
    } else {   // plaque
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#9a7a32'); bg.addColorStop(1, '#5e4516');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.lineWidth = H * 0.04; g.strokeStyle = '#e3c06a'; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowOffsetY = 3;
      fit(title, s => `700 ${s}px ${SERIF}`, W * 0.7, H * 0.36);
      g.fillStyle = '#ffe9a8'; g.fillText(title, W / 2, H * 0.4);
      if (rest.length) { fit(rest[0], s => `italic ${s}px ${SERIF}`, W * 0.8, H * 0.18); g.fillText(rest[0], W / 2, H * 0.7); }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };

  const grass = add(new THREE.PlaneGeometry(SX, SZ), mat(0xa7d88a, { roughness: 1 }), 0, 0, 0);
  grass.rotation.x = -Math.PI / 2;
  const flat = (x, z, w, d, color, y = 0.004) => { const p = add(new THREE.PlaneGeometry(w, d), mat(color, { roughness: 1 }), x, y, z); p.rotation.x = -Math.PI / 2; return p; };
  for (const [x, z, w, d] of [[0, 1, SX - 2, 2], [-3.6, -3.5, 2, 7], [-12, -3.6, 1.6, 3], [8.6, -3.2, 1.6, 6.5], [10, 1.8, 1.6, 2]]) flat(x, z, w, d, 0xf3e3c3);
  flat(-12, -7.6, 10, 9.6, 0x7d7b6a, 0.002);   // dead grass around the lab
  flat(STATUE.x, STATUE.z, 3.4, 3.4, 0xe9e2d4, 0.003).rotation.z = Math.PI / 4;   // plaza tile
  flat((POND.x0 + POND.x1) / 2, (POND.z0 + POND.z1) / 2, POND.x1 - POND.x0, POND.z1 - POND.z0, 0x6cc3f0, 0.008).material.roughness = 0.2;

  let flicker = [];
  for (const b of BOXES) {
    if (b.noMesh) continue;
    const m = mat(b.color, b.gloss ? { roughness: 0.35, metalness: 0.1 } : {});
    let mats = m;
    if (b.label) {
      const tex = textTex(b.label, b.w / b.h);
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: b.label.flicker ? 0xffffff : 0x000000,
        emissiveMap: b.label.flicker ? tex : null, emissiveIntensity: b.label.flicker ? 0.9 : 0 });
      if (b.label.flicker) flicker.push(face);
      mats = [m, m, m, m, face, m];
    }
    add(new THREE.BoxGeometry(b.w, b.h, b.d), mats, b.cx, b.y0 + b.h / 2, b.cz);
  }
  const bobbers = [];
  for (const s of SPHERES) {
    if (s.noMesh) continue;
    const o = add(new THREE.SphereGeometry(s.r, 28, 18), s.glow ? new THREE.MeshStandardMaterial({ color: s.color, emissive: s.color, emissiveIntensity: 0.8 }) : mat(s.color), s.x, s.y, s.z);
    if (s.bob) bobbers.push(o);
  }
  for (const c of CYLS) {
    if (c.noMesh) continue;
    if (c.label) {   // statue pedestal with a plaque
      add(new THREE.CylinderGeometry(c.r, c.r, c.h, 48), mat(c.color), c.x, c.y0 + c.h / 2, c.z);
      const plaque = add(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshStandardMaterial({ map: textTex({ text: 'DALGU\nGo wherever you want!', style: 'plaque' }, 1.1 / 0.42) }), c.x, 0.42, c.z - c.r - 0.05);
      plaque.rotation.y = Math.PI;   // on the side facing the main path
      plaque.castShadow = false;
      continue;
    }
    add(c.cone ? new THREE.ConeGeometry(c.r, c.h, 20) : new THREE.CylinderGeometry(c.r, c.r, c.h, 20), mat(c.color), c.x, c.y0 + c.h / 2, c.z);
  }
  for (const [kind, x, y, z] of DECOR) {
    if (kind === 'beak') { const b = add(new THREE.ConeGeometry(0.05, 0.12, 12), mat(0xff8c42), x, y, z); b.rotation.z = -Math.PI / 2; bobbers.push(b); }
    if (kind === 'lily') add(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 20), mat(0x4caf50), x, 0.02, y);
    if (kind === 'deadtree') {   // y is z here
      const bark = mat(0x5b4a3f);
      for (const [h, a, len] of [[1.3, 0.8, 0.9], [1.6, -0.9, 0.8], [1.85, 0.3, 0.7], [1.1, -0.4, 0.6]]) {
        const br = add(new THREE.CylinderGeometry(0.035, 0.06, len, 8), bark, x, h + len * 0.35, y);
        br.rotation.z = a; br.rotation.y = h * 3;
      }
    }
  }
  // flowers: tiny decoration only (the LiDAR ignores them); none around the lab, obviously
  const petal = [0xff7eb6, 0xffd166, 0xffffff, 0xc4b5fd];
  for (let k = 0; k < 110; k++) {
    const x = X0 + 1.2 + Math.random() * (SX - 2.4), z = Z0 + 1.2 + Math.random() * (SZ - 2.4);
    if (inPond(x, z) || reachAt(x, z) > 0 || (x < -6.8 && z < -2.6)) continue;
    add(new THREE.SphereGeometry(0.06, 8, 6), mat(petal[k % 4]), x, 0.08, z).castShadow = false;
  }

  // ---------- Dalgu (DGIST's otter): standing model ~1.3 m tall, front = +z ----------
  function makeDalgu(gold = false) {
    const g = new THREE.Group();
    const GOLD = new THREE.MeshStandardMaterial({ color: 0xf2c230, metalness: 0.55, roughness: 0.28, emissive: 0x6b4a00, emissiveIntensity: 0.35 });
    const DARKGOLD = new THREE.MeshStandardMaterial({ color: 0x8a6a10, metalness: 0.5, roughness: 0.4 });
    const p = c => (gold ? (c === 0x1a1a1a || c === 0x2e4a7a ? DARKGOLD : GOLD) : mat(c, { roughness: 0.7 }));
    const S = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const o = add(new THREE.SphereGeometry(r, 24, 16), p(c), x, y, z, parent); o.scale.set(sx, sy, sz); return o; };
    const CAP = (r, len, c, x, y, z, rx = 0, rz = 0, parent = g) => { const o = add(new THREE.CapsuleGeometry(r, len, 6, 12), p(c), x, y, z, parent); o.rotation.set(rx, 0, rz); return o; };
    S(0.11, C.dalgu, -0.13, 0.07, 0.07, 1, 0.6, 1.3); S(0.11, C.dalgu, 0.13, 0.07, 0.07, 1, 0.6, 1.3);   // feet
    S(0.33, C.dalgu, 0, 0.42, 0, 1, 1.15, 0.9);                                // body
    S(0.24, C.cream, 0, 0.4, 0.17, 1, 1.15, 0.55);                             // belly
    const sash = add(new THREE.TorusGeometry(0.3, 0.025, 8, 32), p(0xffffff), 0, 0.42, 0.02, g);   // the DG sash
    sash.rotation.set(Math.PI / 2, 0.55, 0);
    CAP(0.08, 0.2, C.dalgu, 0, 0.16, -0.3, 1.1);                               // tail
    S(0.33, C.dalgu, 0, 0.98, 0, 1.2, 0.95, 1);                                // head
    S(0.17, C.cream, 0, 0.9, 0.23, 1.55, 0.95, 0.8);                           // muzzle
    S(0.045, 0x1a1a1a, 0, 0.96, 0.37, 1.3, 0.85, 1);                           // nose
    S(0.05, C.tongue, 0, 0.84, 0.33, 1, 0.8, 0.5);                             // tongue
    for (const s of [-1, 1]) {
      S(0.036, 0x1a1a1a, s * 0.14, 1.04, 0.29);                                // eyes
      S(0.05, C.blush, s * 0.27, 0.92, 0.2, 1, 0.7, 0.3);                      // blush
      S(0.085, C.dalgu, s * 0.31, 1.2, -0.02); S(0.045, C.cream, s * 0.31, 1.2, 0.04, 1, 1, 0.5);   // ears
      CAP(0.012, 0.08, 0x2e4a7a, s * 0.04, 1.31, 0, 0, -s * 0.5);              // hair sprouts
      for (const dy of [0.02, -0.03]) {                                         // whiskers
        const w = add(new THREE.BoxGeometry(0.12, 0.008, 0.008), p(0x2e4a7a), s * 0.2, 0.9 + dy, 0.3, g);
        w.rotation.z = s * dy * 4;
      }
    }
    CAP(0.07, 0.16, C.dalgu, -0.27, 0.48, 0.12, 0.6, 0.5);                     // left arm hugging the belly
    const arm = new THREE.Group();                                             // right arm up, holding a taiyaki
    arm.position.set(0.3, 0.6, 0.05);
    arm.rotation.z = 2.3;
    g.add(arm);
    CAP(0.07, 0.18, C.dalgu, 0, -0.15, 0, 0, 0, arm);
    const fish = new THREE.Group();
    fish.position.set(0.02, -0.36, 0.06);
    arm.add(fish);
    S(0.14, C.fish, 0, 0, 0, 1.3, 0.85, 0.45, fish);
    const tail = add(new THREE.ConeGeometry(0.08, 0.14, 4), p(C.fish), -0.2, 0, 0, fish);
    tail.rotation.z = Math.PI / 2;
    S(0.018, 0x1a1a1a, 0.1, 0.04, 0.06, 1, 1, 1, fish);
    g.userData.fish = fish;
    return g;
  }
  const pondDalgu = makeDalgu();
  pondDalgu.scale.setScalar(1.5);
  pondDalgu.rotation.order = 'YXZ';
  pondDalgu.rotation.set(-0.45, -Math.PI / 2, 0);                              // lounging in the water, facing the bridge
  pondDalgu.position.set(DALGU_POND.x, -0.35, DALGU_POND.z);
  sim.add(pondDalgu);
  const statue = makeDalgu(true);
  statue.scale.setScalar(STATUE.s);
  statue.position.set(STATUE.x, 0.8, STATUE.z);
  sim.add(statue);
  const sparkles = [];
  for (let k = 0; k < 14; k++) {
    const sp = add(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }), STATUE.x, 1, STATUE.z);
    sp.castShadow = false;
    sparkles.push(sp);
  }

  // ---------- the lab's private weather: a storm cloud, rain, lightning, and a ghost ----------
  const labC = { x: (LAB.x0 + LAB.x1) / 2, z: (LAB.z0 + LAB.z1) / 2 };
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x4b505c, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0 });
  for (const [dx, dy, dz, r] of [[0, 0, 0, 1.8], [-2.2, -0.2, 0.4, 1.4], [2.3, -0.1, -0.3, 1.5], [-1, 0.5, -1.2, 1.3], [1.2, 0.4, 1.3, 1.2], [-3.6, -0.4, -0.6, 1], [3.7, -0.3, 0.8, 1]]) {
    const c = add(new THREE.SphereGeometry(r, 20, 14), cloudMat, labC.x + dx, 4.8 + dy, labC.z + dz);
    c.castShadow = false;
  }
  const RAIN = 150, rainPos = new Float32Array(RAIN * 6);
  const dropAt = (k, y) => {
    const x = LAB.x0 - 0.8 + Math.random() * (LAB.x1 - LAB.x0 + 1.6), z = LAB.z0 - 0.8 + Math.random() * (LAB.z1 - LAB.z0 + 1.6);
    rainPos.set([x, y, z, x, y - 0.22, z], k * 6);
  };
  for (let k = 0; k < RAIN; k++) dropAt(k, Math.random() * 4.4);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  sim.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xa9b8cc, transparent: true, opacity: 0.35 })));
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
  const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xfff7b0 }));
  bolt.visible = false;
  sim.add(bolt);
  const boltLight = new THREE.PointLight(0xdfe8ff, 0, 30);
  boltLight.position.set(labC.x, 4, labC.z);
  sim.add(boltLight);
  const ghost = new THREE.Group();
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, emissive: 0xdde6ff, emissiveIntensity: 0.3 });
  add(new THREE.CapsuleGeometry(0.26, 0.34, 8, 16), ghostMat, 0, 0, 0, ghost).castShadow = false;
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.04, 10, 8), mat(0x111111), s * 0.09, 0.12, 0.24, ghost);
  add(new THREE.SphereGeometry(0.05, 10, 8), mat(0x111111), 0, -0.02, 0.25, ghost).scale.set(0.8, 1.3, 0.5);   // "ohh…"
  sim.add(ghost);   // (the LiDAR can't see ghosts)

  // the cheerful APRL logo, hung right next to the grim neon sign (skipped if the image isn't there)
  new THREE.TextureLoader().load(new URL('media/easter/aprl-logo.png', import.meta.url).href, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, roughness: 0.7 }));
    logo.position.set(-10.35, 1.2, -4.85);
    sim.add(logo);
  }, undefined, () => {});

  // ---------- lab robots (standing still, facing the door): Spot, Go2, RB-Y1 ----------
  // Real shapes from MuJoCo Menagerie, posed and decimated by scripts/mjcf_bake.py into media/easter/robots/*.bin
  // (see media/easter/robots/LICENSES.md): uint32 nV, nT, flags | float32 xyz | uint8 rgb (sRGB) | uint16/32 indices
  const bots = Object.keys(ROBOTS).map(name => ({
    name, ...ROBOTS[name], hit: CYLS.find(c => c.robot === name), mesh: null,
    heading: Math.random() * Math.PI * 2, target: null, wait: Math.random() * 2,
  }));
  const loadRobot = bot => fetch(new URL(`media/easter/robots/${bot.name}.bin`, import.meta.url))
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then(buf => {
      const [nV, nT, flags] = new Uint32Array(buf, 0, 3);
      let o = 12;
      const pos = new Float32Array(buf, o, nV * 3); o += nV * 12;
      const rgb = new Uint8Array(buf, o, nV * 3); o += Math.ceil(nV * 3 / 4) * 4;
      const idx = flags & 1 ? new Uint16Array(buf, o, nT * 3) : new Uint32Array(buf, o, nT * 3);
      const col = new Float32Array(nV * 3);
      for (let k = 0; k < col.length; k++) {   // sRGB bytes -> linear, which three.js expects for vertex colours
        const c = rgb[k] / 255;
        col[k] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }));
      m.position.set(bot.hit.x, 0, bot.hit.z);
      m.rotation.y = bot.heading;
      m.castShadow = m.receiveShadow = true;
      sim.add(m);
      bot.mesh = m;
    })
    .catch(() => {});
  bots.forEach(loadRobot);
  // wander like the ghost: pick a random spot in the lab, turn, trundle over, idle a bit, repeat;
  // stop and pick somewhere else when about to bump into another robot or me
  const botBlocked = (bot, x, z) => Math.hypot(x - pos.x, z - pos.z) < bot.r + 0.35
    || bots.some(o => o !== bot && Math.hypot(x - o.hit.x, z - o.hit.z) < bot.r + o.r + 0.1);
  function moveBots(dt, t) {
    for (const b of bots) {
      if (b.wait > 0) b.wait -= dt;
      else if (!b.target) b.target = [ROAM.x0 + Math.random() * (ROAM.x1 - ROAM.x0), ROAM.z0 + Math.random() * (ROAM.z1 - ROAM.z0)];
      else {
        const dx = b.target[0] - b.hit.x, dz = b.target[1] - b.hit.z, d = Math.hypot(dx, dz);
        if (d < 0.15) { b.target = null; b.wait = 0.8 + Math.random() * 2.5; }
        else {
          let turn = Math.atan2(dx, dz) - b.heading;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          b.heading += Math.sign(turn) * Math.min(Math.abs(turn), dt * 2.2);
          if (Math.abs(turn) < 0.5) {
            const step = Math.min(d, b.speed * dt), nx = b.hit.x + Math.sin(b.heading) * step, nz = b.hit.z + Math.cos(b.heading) * step;
            if (botBlocked(b, nx, nz)) { b.target = null; b.wait = 0.5 + Math.random(); }
            else { b.hit.x = nx; b.hit.z = nz; }
          }
        }
      }
      if (!b.mesh) continue;
      const walking = b.target && b.wait <= 0;
      b.mesh.position.set(b.hit.x, walking && b.name !== 'rby1' ? Math.abs(Math.sin(t * 9)) * 0.015 : 0, b.hit.z);
      b.mesh.rotation.y = b.heading;
      b.mesh.rotation.z = walking && b.name !== 'rby1' ? Math.sin(t * 9) * 0.03 : 0;   // a little trot wobble
    }
  }

  // ---------- me (chibi): bowl-cut dark hair, beige knit, charcoal trousers, white sneakers, mapping backpack ----------
  const HAIR = mat(0x2b2223), SKIN = mat(0xebb7a5), KNIT = mat(0xc8ac9d), PANTS = mat(0x2f3138), SHOE = mat(0xf5f5f5), PACK = mat(0x3d4350);
  const me = new THREE.Group();
  me.rotation.order = 'YXZ';   // turn first, then lean forward
  const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); me.add(p); return p; };
  const legL = pivot(-0.09, 0.4), legR = pivot(0.09, 0.4), armL = pivot(-0.24, 0.8), armR = pivot(0.24, 0.8);
  for (const leg of [legL, legR]) {
    add(new THREE.CapsuleGeometry(0.075, 0.18, 6, 12), PANTS, 0, -0.17, 0, leg);
    add(new THREE.SphereGeometry(0.09, 16, 10), SHOE, 0, -0.34, 0.03, leg).scale.set(1, 0.6, 1.45);
  }
  for (const arm of [armL, armR]) {
    add(new THREE.CapsuleGeometry(0.06, 0.18, 6, 12), KNIT, 0, -0.13, 0, arm);
    add(new THREE.SphereGeometry(0.065, 14, 10), SKIN, 0, -0.27, 0, arm);
  }
  add(new THREE.CapsuleGeometry(0.19, 0.16, 8, 16), KNIT, 0, 0.62, 0, me);           // knit sweater
  add(new THREE.SphereGeometry(0.3, 32, 20), SKIN, 0, 1.12, 0, me);                   // head
  const cap = add(new THREE.SphereGeometry(0.318, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), HAIR, 0, 1.13, -0.01, me);
  cap.rotation.x = -0.5;                                                               // hair, longer at the back
  add(new THREE.SphereGeometry(0.2, 24, 12), HAIR, 0, 1.27, 0.17, me).scale.set(1.45, 0.5, 0.6);   // fringe
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.036, 12, 8), mat(0x1a1a1a), s * 0.1, 1.09, 0.275, me);          // eyes
    add(new THREE.SphereGeometry(0.05, 12, 8), mat(0xf4a0a0), s * 0.17, 1.02, 0.245, me).scale.z = 0.3;   // blush
    add(new THREE.BoxGeometry(0.04, 0.34, 0.03), PACK, s * 0.1, 0.68, 0.18, me);                   // straps
  }
  add(new THREE.BoxGeometry(0.36, 0.4, 0.17), PACK, 0, 0.68, -0.26, me);              // backpack
  add(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 10), mat(0x9aa3b2), 0, 1.38, -0.3, me);   // mast
  add(new THREE.BoxGeometry(0.15, 0.08, 0.15), PACK, 0, 1.84, -0.3, me);              // camera block
  const puck = new THREE.Group();
  puck.position.set(0, 1.94, -0.3);
  me.add(puck);
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 24), mat(0x23272e), 0, 0, 0, puck);
  add(new THREE.CylinderGeometry(0.078, 0.078, 0.025, 24), mat(0xc9d1dc), 0, 0.01, 0, puck);
  add(new THREE.BoxGeometry(0.03, 0.04, 0.02), mat(0x22d3ee, { emissive: 0x22d3ee }), 0, 0.01, 0.075, puck);   // spinning window
  sim.add(me);

  const sweep = new Float32Array(CH * AZ * 3).fill(-1000);   // the last full turn of the LiDAR
  const scanGeo = new THREE.BufferGeometry();
  scanGeo.setAttribute('position', new THREE.BufferAttribute(sweep, 3));
  const scanPts = new THREE.Points(scanGeo, new THREE.PointsMaterial({ color: 0x0077b6, size: 0.06 }));
  scanPts.frustumCulled = false;
  sim.add(scanPts);
  const simCam = new THREE.PerspectiveCamera(62, 1, 0.1, 120);

  // ---------- map scene (inset) ----------
  const map = new THREE.Scene();
  map.background = new THREE.Color(0x0b0e14);
  const MAX = 500000;
  const mapPos = new Float32Array(MAX * 3), mapCol = new Float32Array(MAX * 3);
  const mapGeo = new THREE.BufferGeometry();
  mapGeo.setAttribute('position', new THREE.BufferAttribute(mapPos, 3));
  mapGeo.setAttribute('color', new THREE.BufferAttribute(mapCol, 3));
  mapGeo.setDrawRange(0, 0);
  const mapPts = new THREE.Points(mapGeo, new THREE.PointsMaterial({ size: 0.08, vertexColors: true }));
  mapPts.frustumCulled = false;
  map.add(mapPts);
  const trajPos = new Float32Array(40000 * 3);
  const trajGeo = new THREE.BufferGeometry();
  trajGeo.setAttribute('position', new THREE.BufferAttribute(trajPos, 3));
  trajGeo.setDrawRange(0, 0);
  const traj = new THREE.Line(trajGeo, new THREE.LineBasicMaterial({ color: 0xff7a1a }));
  traj.frustumCulled = false;
  map.add(traj);
  const markerG = new THREE.Group();
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  marker.rotation.x = Math.PI / 2;
  markerG.add(marker);
  map.add(markerG);
  const mapCam = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

  // ---------- state ----------
  const pos = { x: -3.6, z: 1 }, voxels = new Set(), sensor = new THREE.Vector3();
  let heading = Math.PI, camYaw = Math.PI, lean = 0, feet = 0, vy = 0, phase = 0, nPts = 0, nTraj = 0, turns = 0, dist = 0, azCursor = 0;
  let lastT = performance.now(), lastTraj = { x: NaN, z: NaN }, mood = 0, nextBolt = 2, boltT = 0;
  const addTraj = () => {
    if (nTraj >= 40000 || Math.hypot(pos.x - lastTraj.x, pos.z - lastTraj.z) < 0.15) return;
    trajPos.set([pos.x, feet + 0.06, pos.z], nTraj * 3);
    nTraj++;
    trajGeo.setDrawRange(0, nTraj);
    trajGeo.attributes.position.needsUpdate = true;
    lastTraj = { x: pos.x, z: pos.z };
  };

  // drag (mouse or touch) to turn, Fortnite style
  let dragX = null;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { dragX = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (dragX === null) return; heading -= (e.clientX - dragX) * 0.006; dragX = e.clientX; });
  cv.addEventListener('pointerup', () => { dragX = null; });
  cv.addEventListener('pointercancel', () => { dragX = null; });

  // fire the azimuth columns the spinning LiDAR passes during this frame
  function sweepLidar(dt) {
    puck.getWorldPosition(sensor);
    let steps = Math.min(AZ, Math.round(dt * HZ * AZ));
    let added = false;
    while (steps-- > 0) {
      const a = azCursor, h = a / AZ * Math.PI * 2;
      for (let c = 0; c < CH; c++) {
        const v = VDIR[c], dx = Math.cos(v) * Math.sin(h), dy = Math.sin(v), dz = Math.cos(v) * Math.cos(h);
        const t = castRay(sensor.x, sensor.y, sensor.z, dx, dy, dz), k = (a * CH + c) * 3;
        if (t < 0) { sweep[k + 1] = -1000; continue; }
        const r = t + (Math.random() - 0.5) * 0.03;   // range noise
        const x = sensor.x + dx * r, y = sensor.y + dy * r, z = sensor.z + dz * r;
        sweep[k] = x; sweep[k + 1] = y; sweep[k + 2] = z;
        const key = (Math.round(x * 10) + 500) * 1e6 + (Math.round(y * 10) + 50) * 1e3 + (Math.round(z * 10) + 500);
        if (nPts >= MAX || voxels.has(key)) continue;
        voxels.add(key);
        mapPos[nPts * 3] = x; mapPos[nPts * 3 + 1] = y; mapPos[nPts * 3 + 2] = z;
        mapCol.set(turbo(0.06 + y / 3.6), nPts * 3);
        nPts++;
        added = true;
      }
      azCursor = (azCursor + 1) % AZ;
      if (!azCursor) turns++;
    }
    scanGeo.attributes.position.needsUpdate = true;
    if (added) {
      mapGeo.setDrawRange(0, nPts);
      mapGeo.attributes.position.needsUpdate = mapGeo.attributes.color.needsUpdate = true;
    }
    stats.textContent = `${(nPts / 1000).toFixed(1)}k pts · ${dist.toFixed(0)} m · ${turns} scans`;
  }

  function strike() {
    const p = boltGeo.attributes.position.array;
    let x = labC.x + (Math.random() - 0.5) * 6, z = labC.z + (Math.random() - 0.5) * 4;
    for (let k = 0; k < 10; k++) {
      p.set([x, 4.6 - k * 0.5, z], k * 3);
      x += (Math.random() - 0.5) * 0.7; z += (Math.random() - 0.5) * 0.7;
    }
    boltGeo.attributes.position.needsUpdate = true;
    bolt.visible = true;
    boltT = 0.18;
    if (mood > 0.3) flashEl.animate([{ opacity: 0.25 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now / 1000;

    // input: W/S forward/back along my heading, A/D turn (drag turns too); no keys, no moving
    const fwd = (keys.has('ArrowUp') || keys.has('w') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('s') ? 1 : 0);
    const turn = (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('d') ? 1 : 0);
    const run = keys.has('Shift');
    heading += turn * 3 * dt;
    const onGround = feet <= groundAt(pos.x, pos.z) + 0.01 && vy <= 0;
    if (keys.has(' ') && onGround) vy = 5.4;              // jump

    const speed = (fwd > 0 ? (run ? 9.5 : 6) : 3.2) * dt;  // wadadada forward, careful backward
    let moved = 0;
    if (fwd) {
      const mx = Math.sin(heading) * fwd, mz = Math.cos(heading) * fwd, ox = pos.x, oz = pos.z;
      const can = (x, z) => reachAt(x, z) - feet <= STEP && !bots.some(b => Math.hypot(x - b.hit.x, z - b.hit.z) < b.r + 0.3);
      if (can(pos.x + mx * speed, pos.z)) pos.x += mx * speed;
      if (can(pos.x, pos.z + mz * speed)) pos.z += mz * speed;
      moved = Math.hypot(pos.x - ox, pos.z - oz);
      dist += moved;
      phase += moved * 5.5 * fwd;                          // short legs, quick steps
    } else phase *= 0.85;

    // vertical: step up small ledges, fall and land with gravity
    const g = groundAt(pos.x, pos.z);
    if (vy > 0 || feet > g + 0.01) { vy -= 15 * dt; feet += vy * dt; if (feet <= g) { feet = g; vy = 0; } }
    else feet += (g - feet) * Math.min(1, dt * 18);

    const air = feet > g + 0.05;
    const swing = air ? 0.5 : Math.sin(phase) * (moved ? (run ? 1.1 : 0.9) : 0);
    legL.rotation.x = swing; legR.rotation.x = air ? -0.5 : -swing;
    armL.rotation.x = air ? -2.4 : -swing * 0.9; armR.rotation.x = air ? -2.4 : swing * 0.9;
    const breathe = moved || air ? 0 : Math.sin(t * 2.4) * 0.012;
    me.position.set(pos.x, feet + (air ? 0 : Math.abs(Math.sin(phase)) * 0.08) + breathe, pos.z);
    me.rotation.y = heading;
    lean += ((moved && fwd > 0 ? (run ? 0.28 : 0.18) : 0) - lean) * Math.min(1, dt * 10);   // lean into the run
    me.rotation.x = lean;
    puck.rotation.y += dt * 2 * Math.PI * 1.5;
    moveBots(dt, t);
    me.updateMatrixWorld();
    addTraj();
    markerG.position.set(pos.x, feet + 0.6, pos.z);
    markerG.rotation.y = heading;

    // the park being silly
    bobbers.forEach((o, k) => { o.position.y += Math.sin(t * 2.5 + k * 0.01) * 0.0006; });
    pondDalgu.position.y = -0.35 + Math.sin(t * 1.6) * 0.05;
    pondDalgu.rotation.z = Math.sin(t * 0.7) * 0.12;
    pondDalgu.userData.fish.rotation.z = Math.sin(t * 3) * 0.3;
    statue.rotation.y = Math.PI + Math.sin(t * 0.4) * 0.35;   // faces the main path, posing a little
    sparkles.forEach((sp, k) => {
      const a = t * 0.9 + k * 0.45, r = 1.3 + Math.sin(t * 1.3 + k) * 0.25;
      sp.position.set(STATUE.x + Math.cos(a) * r, 1.2 + ((t * 0.6 + k * 0.23) % 1) * 2.8, STATUE.z + Math.sin(a) * r);
      sp.rotation.y = t * 3 + k;
    });
    flicker.forEach(m => { m.emissiveIntensity = Math.random() < 0.06 ? 0.08 : 0.9; });
    for (let k = 0; k < RAIN; k++) {
      const y = rainPos[k * 6 + 1] - dt * 7;   // a light drizzle
      if (y < 0) dropAt(k, 4.4); else { rainPos[k * 6 + 1] = y; rainPos[k * 6 + 4] = y - 0.22; }
    }
    rainGeo.attributes.position.needsUpdate = true;
    nextBolt -= dt;
    if (nextBolt < 0) { strike(); nextBolt = 7 + Math.random() * 7; }
    if (boltT > 0) { boltT -= dt; if (boltT <= 0) bolt.visible = false; }
    boltLight.intensity = bolt.visible ? 60 : 0;
    cloudMat.emissiveIntensity = bolt.visible ? 0.5 : 0;
    ghost.position.set(-12 + Math.sin(t * 0.5) * 2.2, 1.35 + Math.sin(t * 1.7) * 0.15, -8.2 + Math.cos(t * 0.5) * 1.6);
    ghost.rotation.y = Math.atan2(pos.x - ghost.position.x, pos.z - ghost.position.z);   // it watches you

    // walking into the lab drains the colour out of the world
    const inside = inLab(pos.x, pos.z);
    mood += ((inside ? 1 : 0) - mood) * Math.min(1, dt * 2.5);
    sim.background.lerpColors(SKY, GLOOM, mood);
    sim.fog.color.copy(sim.background);
    sim.fog.near = 28 - 18 * mood; sim.fog.far = 70 - 40 * mood;
    hemi.intensity = 1.7 - 1.1 * mood;
    sun.intensity = 2.3 - 1.9 * mood;

    sweepLidar(dt);

    // third-person camera over the right shoulder; it swings round to wherever I face
    let dy = heading - camYaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    camYaw += dy * Math.min(1, dt * 5);
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;
    // in the (roofless) lab the camera climbs up and looks down into the misery
    const back = 3.6 - 0.9 * mood, up = 2.3 + 2.4 * mood;
    const want = new THREE.Vector3(pos.x - fx * back + rx * 0.7, feet + up, pos.z - fz * back + rz * 0.7);
    // don't let walls (or trees) hide me: first try lifting the camera over them, then pull it in
    const blockedBy = (cx, cy, cz) => {   // fraction of the way to the camera where my head or body loses sight of it
      let f = 1;
      for (const by of [1.6, 0.9]) {
        const hy = feet + by, ddx = cx - pos.x, ddy = cy - hy, ddz = cz - pos.z, len = Math.hypot(ddx, ddy, ddz);
        const hit = castRay(pos.x, hy, pos.z, ddx / len, ddy / len, ddz / len);
        if (hit > 0 && hit < len) f = Math.min(f, (hit - 0.3) / len);
      }
      return f;
    };
    let adjusted = false;
    if (blockedBy(want.x, want.y, want.z) < 1) {
      adjusted = true;
      let lifted = false;
      for (let k = 1; k <= 6 && !lifted; k++) {
        const s = 1 - k * 0.07, cx = pos.x + (want.x - pos.x) * s, cy = want.y + k * 0.7, cz = pos.z + (want.z - pos.z) * s;
        if (blockedBy(cx, cy, cz) >= 1) { want.set(cx, cy, cz); lifted = true; }
      }
      if (!lifted) {
        const f = Math.max(0.35, blockedBy(want.x, want.y, want.z));
        want.set(pos.x + (want.x - pos.x) * f, feet + 1.6 + (want.y - feet - 1.6) * f, pos.z + (want.z - pos.z) * f);
      }
    }
    simCam.position.lerp(want, Math.min(1, dt * (adjusted ? 8 : 10)));
    const ahead = 5 - 3 * mood;
    simCam.lookAt(pos.x + fx * ahead + rx * 0.35, feet + 1.2 - 0.5 * mood, pos.z + fz * ahead + rz * 0.35);
    const a = t * 0.05 + 0.5;
    mapCam.position.set(Math.sin(a) * 26, 27, Math.cos(a) * 26);
    mapCam.lookAt(0, 0, 0);

    const views = [[sim, simCam, 0, 0, W, H], [map, mapCam, W - iw - 14, 14, iw, ih]];
    for (const [scene, cam, x, y, w, h] of views) {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, cam);
    }
  }
  simCam.position.set(pos.x, 1.85, pos.z + 3.4);
  raf = requestAnimationFrame(step);
}
