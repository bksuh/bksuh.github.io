// Easter egg behind the Korean name on the home page: an interactive 3D LiDAR SLAM
// mini-simulator built with Three.js (loaded on demand when clicking the Korean name).
// A chibi Bokeon (outfit from profile.jpg) wears a mapping backpack with a spinning 32-ch
// LiDAR and explores a stylized DGIST park: Dalgu floats in a rippling pond, a golden Dalgu
// statue and glossy DGIST sculpture stand in the plaza, and the APRL lab sits under its own
// private thunderstorm with wandering Spot, Go2 and RB-Y1 robots.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ---------- world & LiDAR collision primitives ----------
// Everything the LiDAR casts against is a lean box, sphere, or upright cylinder so 32ch @ 10Hz
// raycasting stays 60fps in the browser. Rich visual geometry layers on top of these shapes.
const X0 = -18, Z0 = -13, SX = 36, SZ = 26;
const BOXES = [], SPHERES = [], CYLS = [], DECOR = [];
const box = (cx, cz, w, d, h, y0, color, extra = {}) => BOXES.push({ cx, cz, w, d, h, y0, color, ...extra });
const sph = (x, y, z, r, color, extra = {}) => SPHERES.push({ x, y, z, r, color, ...extra });
const cyl = (x, z, r, h, y0, color, extra = {}) => CYLS.push({ x, z, r, h, y0, color, ...extra });

const POND = { x0: 6, x1: 14, z0: 3, z1: 10.5 };
const LAB = { x0: -16, x1: -8, z0: -11.4, z1: -5 };
const DALGU_POND = { x: 12.3, z: 7.4 };
const STATUE = { x: 0.6, z: 4.9, s: 2 };
const DGIST_PLINTH = { x: -3.6, z: -7.6, h: 0.28 };

const ROBOTS = {
  spot: { x: -13.4, z: -7.6, r: 0.5, h: 0.56, speed: 0.9, label: 'Spot', accent: 0xfacc15 },
  go2:  { x: -10.9, z: -7.9, r: 0.36, h: 0.38, speed: 1.2, label: 'Go2', accent: 0x38bdf8 },
  rby1: { x: -9.0,  z: -8.3, r: 0.36, h: 1.53, speed: 0.5, label: 'RB-Y1', accent: 0xf472b6 },
};
const ROAM = { x0: -14.7, x1: -8.9, z0: -9.2, z1: -5.7 };

const C = {
  dalgu: 0x5c8fc9, cream: 0xf8f0e0, blush: 0xf8b0c0, tongue: 0xf88098, fish: 0xf5bd4f,
  dg: 0x00a0e0, ist: 0x004090,
};

// Blocky glyph cells retained as LiDAR hitboxes so the point-cloud map cleanly captures "DGIST"
const GLYPHS = {
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  G: ['.####', '#....', '#..##', '#...#', '.####'],
  I: ['#', '#', '#', '#', '#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
};

const TREES = [
  [-16, 2.4, 1.1, 0x5fb85c], [-16.2, 8, 1.0, 0x56ae57], [-11, 11.3, 1.2, 0x67c062],
  [-4.5, 11.4, 0.95, 0xf9a8d4], [2, 11.2, 1.1, 0x5cb45a], [16.2, 1, 1.0, 0x64bc60],
  [16, -2.6, 0.95, 0xf9a8d4], [-6.2, -11.3, 1.0, 0x5ab058], [1.5, -11.2, 1.2, 0x67c062],
  [5.6, -11, 0.95, 0xf9a8d4], [-7.2, 5.8, 1.0, 0x5eb85b], [3.4, -5, 1.1, 0x69c264],
];
const BUSHES = [[-6.6, 2.6], [3.2, 7.4], [4.6, -1.8], [-14.6, 5.2], [16.3, 7.2], [1.6, -8.6]];
const MUSHROOMS = [[-8.6, 8.8, 1, 0xef4444], [-7.6, 9.6, 0.72, 0xef4444], [-2.2, 9.4, 0.85, 0x60a5fa]];
const BENCHES = [[-6, -2.4, false], [4, 2.6, false], [-9.5, 5.5, true]];
const LAMPS = [[-7, 0], [-1.4, -2.4], [6, 0.2], [-2, 6.6]];
const ROCKS = [[5.4, 3.3], [14.6, 4.2], [6.1, 10.9], [14.2, 10.4], [14.4, 7.1], [5.6, 7.6]];
const GRAVES = [
  [-14.6, -3.9, 'RIP\nWEEKEND'],
  [-9.4, -3.9, 'RIP\nSLEEP'],
  [-15.6, -2.4, 'RIP\nSOCIAL\nLIFE'],
];

(() => {
  const HEDGE = 0x4f9d4c, WOOD = 0xb08562, GRIM = 0x545966, STONE = 0x9ca3af;
  // Perimeter hedges (hitboxes + stylized visual hedges built separately)
  box(0, Z0 + 0.4, SX, 0.8, 1.3, 0, HEDGE, { kind: 'hedge' });
  box(0, -Z0 - 0.4, SX, 0.8, 1.3, 0, HEDGE, { kind: 'hedge' });
  box(X0 + 0.4, 0, 0.8, SZ, 1.3, 0, HEDGE, { kind: 'hedge' });
  box(-X0 - 0.4, 0, 0.8, SZ, 1.3, 0, HEDGE, { kind: 'hedge' });

  // APRL lab: concrete walls, 1.8m doorway, flickering neon sign, whiteboard of doom, desks
  box(-12, -11.4, 8, 0.25, 1.75, 0, GRIM, { kind: 'concrete' });
  box(-15.9, -8.2, 0.25, 6.6, 1.75, 0, GRIM, { kind: 'concrete' });
  box(-8.1, -8.2, 0.25, 6.6, 1.75, 0, GRIM, { kind: 'concrete' });
  box(-14.45, -5, 3.1, 0.25, 1.75, 0, GRIM, { kind: 'concrete' });
  box(-9.55, -5, 3.1, 0.25, 1.75, 0, GRIM, { kind: 'concrete' });
  box(-12, -4.85, 2.05, 0.08, 0.54, 1.14, 0x111118, { label: { text: 'APRL', style: 'neon', flicker: true } });
  box(-12, -5, 8.35, 0.42, 0.14, 1.75, 0x353944, { kind: 'trim' });
  box(-12, -11.22, 2.6, 0.06, 1.0, 0.56, 0xffffff, { label: { text: 'DEADLINE: TODAY\nReviewer #2: reject', style: 'board' } });

  // Desks inside lab (hitboxes; rich monitor/keyboard/coffee props drawn in open())
  for (const x of [-14, -10.3]) {
    box(x, -10.2, 2.4, 1.0, 0.72, 0, WOOD, { kind: 'desk', noMesh: true });
    box(x, -10.45, 0.72, 0.06, 0.44, 0.72, 0x2d3340, { noMesh: true });
    box(x - 0.8, -10.0, 0.35, 0.3, 0.55, 0.72, 0xffffff, { noMesh: true });
    box(x + 0.75, -9.95, 0.3, 0.25, 0.32, 0.72, 0xffffff, { noMesh: true });
    for (let k = 0; k < 4; k++) cyl(x + 0.35, -9.85, 0.05, 0.12, 0.72 + k * 0.12, 0xf4f1ea, { noMesh: true });
  }
  box(-15.4, -7.4, 0.6, 2.4, 1.55, 0, 0x7b8698, { noMesh: true }); // lab rack shelf

  // Wandering lab robots: moving upright cylinder hitboxes
  for (const [name, b] of Object.entries(ROBOTS)) cyl(b.x, b.z, b.r, b.h, 0, 0, { noMesh: true, robot: name });
  // Traffic cones at doorway
  for (const x of [-12.95, -11.05]) cyl(x, -4.45, 0.16, 0.52, 0, 0xff7b29, { cone: true, noMesh: true });

  // Front-yard graveyard & dead tree (custom arched stone meshes built in open())
  for (const [gx, gz, text] of GRAVES) box(gx, gz, 0.7, 0.18, 0.88, 0, STONE, { noMesh: true, grave: text });
  cyl(-9.6, -2.3, 0.14, 1.9, 0, 0x5b4a3f, { noMesh: true });
  DECOR.push(['deadtree', -9.6, -2.3]);

  // DGIST letter sculpture: stepped plinth + glyph hitboxes (beveled extruded 3D letters built in open())
  const cell = 0.3, letters = 'DGIST', widths = [...letters].map(c => GLYPHS[c][0].length);
  const total = (widths.reduce((a, b) => a + b, 0) + letters.length - 1) * cell;
  const { x: PX, z: PZ, h: PH } = DGIST_PLINTH;
  box(PX, PZ, total + 0.8, 1.25, PH, 0, 0xe5e7eb, { noMesh: true });
  let lx = PX - total / 2;
  [...letters].forEach((ch, n) => {
    GLYPHS[ch].forEach((row, r) => {
      for (const m of row.matchAll(/#+/g)) {
        const w = m[0].length * cell;
        box(lx + m.index * cell + w / 2, PZ, w, 0.45, cell, PH + (4 - r) * cell, n < 2 ? C.dg : C.ist, { noMesh: true, solid: true });
      }
    });
    lx += (widths[n] + 1) * cell;
  });

  // Golden Dalgu statue on classical pedestal
  cyl(STATUE.x, STATUE.z, 0.96, 0.82, 0, 0xd6d3cd, { noMesh: true });
  sph(STATUE.x, 0.82 + 0.42 * STATUE.s, STATUE.z, 0.36 * STATUE.s, 0, { noMesh: true });
  sph(STATUE.x, 0.82 + 0.98 * STATUE.s, STATUE.z, 0.38 * STATUE.s, 0, { noMesh: true });

  // Terraces with animated waving flag on top
  box(12, -7.5, 8, 7, 0.3, 0, 0xcab99f, { kind: 'terrace' });
  box(13, -8.6, 6, 4.8, 0.6, 0, 0xd9c9af, { kind: 'terrace' });
  box(14.25, -9.6, 3.5, 2.8, 0.9, 0, 0xe8d9c0, { kind: 'terrace' });
  cyl(15, -10.2, 0.05, 2.25, 0.9, 0xeeeeee, { noMesh: true });
  box(15.44, -10.2, 0.88, 0.04, 0.52, 2.55, 0xff5a5f, { noMesh: true });
  sph(9.2, 0.72, -10.5, 0.45, 0x74be6e, { noMesh: true });
  sph(10.1, 0.62, -10.8, 0.35, 0x86cc7f, { noMesh: true });

  // Pond bridge, duck, floating Dalgu, shoreline boulders
  box(10, 6.75, 1.65, 8.7, 0.24, 0, WOOD, { noMesh: true });
  box(9.22, 6.75, 0.08, 8.7, 0.52, 0.24, 0x8b5e3c, { noMesh: true });
  box(10.78, 6.75, 0.08, 8.7, 0.52, 0.24, 0x8b5e3c, { noMesh: true });
  sph(7.6, 0.12, 8.4, 0.2, 0xffd93d, { noMesh: true });
  sph(7.82, 0.32, 8.4, 0.12, 0xffd93d, { noMesh: true });
  sph(DALGU_POND.x, 0.3, DALGU_POND.z, 0.5, 0, { noMesh: true });
  sph(DALGU_POND.x + 0.3, 1.1, DALGU_POND.z, 0.5, 0, { noMesh: true });
  for (const [x, z] of ROCKS) sph(x, 0.02, z, 0.42, 0x9aa0ac, { noMesh: true });

  // Trees, bushes, mushrooms (hitboxes for LiDAR + walking)
  for (const [x, z, s, c] of TREES) {
    cyl(x, z, 0.17 * s, 1.15 * s, 0, 0x8b5e3c, { noMesh: true });
    sph(x, 1.65 * s, z, 0.88 * s, c, { noMesh: true });
    sph(x + 0.35 * s, 2.25 * s, z - 0.15 * s, 0.55 * s, c, { noMesh: true });
  }
  for (const [x, z] of BUSHES) sph(x, 0.28, z, 0.5, 0x7bc774, { noMesh: true });
  for (const [x, z, s, c] of MUSHROOMS) {
    cyl(x, z, 0.13 * s, 0.72 * s, 0, 0xfff4e0, { noMesh: true });
    sph(x, 0.78 * s, z, 0.5 * s, c, { noMesh: true });
  }

  // Benches & lamp posts (hitboxes)
  for (const [x, z, rot] of BENCHES) {
    const [w, d] = rot ? [0.54, 1.54] : [1.54, 0.54];
    box(x, z, w, d, 0.1, 0.38, WOOD, { noMesh: true });
    box(x + (rot ? -0.22 : 0), z + (rot ? 0 : -0.22), rot ? 0.08 : 1.54, rot ? 1.54 : 0.08, 0.45, 0.48, WOOD, { noMesh: true });
    box(x, z, w * 0.85, d * 0.85, 0.38, 0, 0x4b5563, { noMesh: true });
  }
  for (const [x, z] of LAMPS) {
    cyl(x, z, 0.065, 2.38, 0, 0x3b4252, { noMesh: true });
    sph(x, 2.5, z, 0.19, 0xfff3b0, { noMesh: true });
  }
})();

const AABB = BOXES.map(b => [b.cx - b.w / 2, b.y0, b.cz - b.d / 2, b.cx + b.w / 2, b.y0 + b.h, b.cz + b.d / 2]);
const inPond = (x, z) => x > POND.x0 && x < POND.x1 && z > POND.z0 && z < POND.z1;
const inLab = (x, z) => x > LAB.x0 - 0.3 && x < LAB.x1 + 0.3 && z > LAB.z0 - 0.3 && z < LAB.z1 + 0.6;

// Walkways definition (used for both path meshes and grass/flower exclusion)
const PATHS = [
  [0, 1, SX - 2, 2.1],
  [-3.6, -3.5, 2.1, 7.1],
  [-12, -3.6, 1.7, 3.1],
  [8.6, -3.2, 1.7, 6.6],
  [10, 1.8, 1.7, 2.1],
];
const onPath = (x, z) => {
  for (const [px, pz, pw, pd] of PATHS) {
    if (Math.abs(x - px) < pw / 2 + 0.18 && Math.abs(z - pz) < pd / 2 + 0.18) return true;
  }
  // Diamond plaza around statue
  const dx = Math.abs(x - STATUE.x), dz = Math.abs(z - STATUE.z);
  if (dx + dz < 2.65) return true;
  return false;
};

// ---------- height map for walking (0.25 m cells) ----------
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

// ---------- LiDAR: 32 channels, 256 steps per turn, 10 Hz, 30 m ----------
const CH = 32, AZ = 256, VMIN = -35, VMAX = 15, RANGE = 30, HZ = 10;
const VDIR = Array.from({ length: CH }, (_, c) => (VMIN + (VMAX - VMIN) * c / (CH - 1)) * Math.PI / 180);

function castRay(ox, oy, oz, dx, dy, dz) {
  let best = RANGE;
  if (dy < -1e-6) {
    const t = -oy / dy;
    if (t < best && !inPond(ox + dx * t, oz + dz * t)) best = t;
  }
  for (let i = 0; i < AABB.length; i++) {
    const b = AABB[i];
    let t0 = 0, t1 = best, ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      const o = k === 0 ? ox : k === 1 ? oy : oz;
      const d = k === 0 ? dx : k === 1 ? dy : dz;
      if (Math.abs(d) < 1e-9) { if (o < b[k] || o > b[k + 3]) ok = false; continue; }
      let ta = (b[k] - o) / d, tb = (b[k + 3] - o) / d;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) ok = false;
    }
    if (ok && t0 > 0.05 && t0 < best) best = t0;
  }
  for (let i = 0; i < SPHERES.length; i++) {
    const s = SPHERES[i];
    const px = ox - s.x, py = oy - s.y, pz = oz - s.z;
    const b = px * dx + py * dy + pz * dz;
    const c = px * px + py * py + pz * pz - s.r * s.r;
    const disc = b * b - c;
    if (disc < 0) continue;
    const t = -b - Math.sqrt(disc);
    if (t > 0.05 && t < best) best = t;
  }
  for (let i = 0; i < CYLS.length; i++) {
    const c = CYLS[i];
    const px = ox - c.x, pz = oz - c.z, a = dx * dx + dz * dz;
    if (a > 1e-9) {
      const b = px * dx + pz * dz, cc = px * px + pz * pz - c.r * c.r, disc = b * b - a * cc;
      if (disc >= 0) {
        const t = (-b - Math.sqrt(disc)) / a, y = oy + dy * t;
        if (t > 0.05 && t < best && y >= c.y0 && y <= c.y0 + c.h) best = t;
      }
    }
    if (dy < -1e-6) {
      const t = (c.y0 + c.h - oy) / dy;
      if (t > 0.05 && t < best && Math.hypot(px + dx * t, pz + dz * t) <= c.r) best = t;
    }
  }
  return best < RANGE ? best : -1;
}

function turbo(t) {
  t = Math.min(1, Math.max(0, t));
  const r = 0.13572138 + t * (4.6153926 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
  const g = 0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
  const b = 0.1066733 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
  return [Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b))];
}

function cyberColor(t) {
  t = Math.min(1, Math.max(0, t));
  return [0.05 + t * 0.55, 0.55 + t * 0.45, 0.95 - t * 0.15];
}

function thermalColor(t) {
  t = Math.min(1, Math.max(0, t));
  const r = Math.min(1, t * 2.2);
  const g = Math.min(1, Math.max(0, (t - 0.35) * 1.9));
  const b = Math.min(1, Math.max(0, (0.5 - t) * 1.8) + Math.max(0, (t - 0.8) * 3.5));
  return [r, g, b];
}

// ---------- HUD Styles ----------
const CSS = `
.sim-overlay {
  position: fixed; inset: 0; z-index: 1000; background: #0d1320; color: #f1f5f9;
  font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
  opacity: 0; transition: opacity .3s ease; user-select: none; -webkit-user-select: none;
}
.sim-overlay.on { opacity: 1; }
.sim-overlay canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.sim-overlay canvas:active { cursor: grabbing; }

.sim-overlay .hud-top-left {
  position: absolute; left: 14px; top: 14px; display: flex; flex-direction: column; gap: 6px; pointer-events: none;
}
.sim-overlay .pill {
  display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 10px;
  background: rgba(15, 23, 42, .68); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, .14); color: #f8fafc;
  box-shadow: 0 4px 20px rgba(0, 0, 0, .2);
}
.sim-overlay .dot {
  width: 7px; height: 7px; border-radius: 50%; background: #34d399;
  box-shadow: 0 0 8px #34d399; flex: none;
}
.sim-overlay .dot.storm { background: #f43f5e; box-shadow: 0 0 8px #f43f5e; }
.sim-overlay .pill b { letter-spacing: .08em; font-weight: 700; color: #fff; }
.sim-overlay .pill .sep { opacity: .35; }
.sim-overlay .pill .zone { color: #7dd3fc; font-weight: 600; }
.sim-overlay .pill .zone.storm { color: #fda4af; }
.sim-overlay .pill .fps { color: #94a3b8; font-variant-numeric: tabular-nums; }

.sim-overlay .toolbar {
  position: absolute; top: 14px; right: 14px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  justify-content: flex-end; max-width: calc(100vw - 320px);
}
.sim-overlay .btn {
  display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 10px;
  border-radius: 9px; border: 1px solid rgba(255, 255, 255, .15);
  background: rgba(15, 23, 42, .68); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  color: #e2e8f0; font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  cursor: pointer; transition: background .15s, border-color .15s, transform .1s;
  box-shadow: 0 4px 16px rgba(0, 0, 0, .2);
}
.sim-overlay .btn:hover { background: rgba(30, 41, 59, .88); border-color: rgba(125, 211, 252, .5); color: #fff; }
.sim-overlay .btn:active { transform: scale(.96); }
.sim-overlay .btn.active { background: rgba(14, 116, 144, .75); border-color: rgba(56, 189, 248, .75); color: #fff; }
.sim-overlay .btn kbd {
  font: inherit; font-size: 10px; opacity: .65; padding: 1px 4px; border-radius: 4px;
  background: rgba(255, 255, 255, .1);
}
.sim-overlay .btn.close {
  width: 32px; padding: 0; justify-content: center; font-size: 15px; border-radius: 50%;
  background: rgba(15, 23, 42, .75);
}
.sim-overlay .btn.close:hover { background: rgba(225, 29, 72, .85); border-color: rgba(251, 113, 133, .8); }

.sim-overlay .inset {
  position: absolute; border: 1px solid rgba(148, 163, 184, .35); border-radius: 12px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, .45), inset 0 0 0 1px rgba(255, 255, 255, .06);
  pointer-events: none; overflow: hidden; transition: width .22s ease, height .22s ease;
}
.sim-overlay .inset-bar {
  position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between;
  gap: 8px; padding: 6px 8px 6px 10px;
  background: linear-gradient(180deg, rgba(11, 14, 22, .88), rgba(11, 14, 22, .45) 80%, transparent);
  pointer-events: auto;
}
.sim-overlay .inset-title { display: flex; align-items: center; gap: 7px; font-size: 11px; color: #e2e8f0; min-width: 0; }
.sim-overlay .inset-title b { letter-spacing: .08em; color: #38bdf8; }
.sim-overlay .inset-title .stats { color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.sim-overlay .inset-btns { display: flex; gap: 4px; flex: none; }
.sim-overlay .ibtn {
  height: 22px; padding: 0 7px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, .14);
  background: rgba(30, 41, 59, .75); color: #cbd5e1; font: 600 10px/1 ui-monospace, monospace;
  cursor: pointer; transition: background .15s, color .15s;
}
.sim-overlay .ibtn:hover { background: rgba(56, 189, 248, .28); color: #fff; border-color: rgba(56, 189, 248, .6); }
.sim-overlay .inset-tip {
  position: absolute; left: 10px; bottom: 6px; font-size: 10px; color: rgba(203, 213, 225, .6);
  pointer-events: none;
}

.sim-overlay .hint {
  position: absolute; left: 14px; bottom: 14px; padding: 6px 12px; border-radius: 10px;
  background: rgba(15, 23, 42, .65); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, .12); color: #cbd5e1; pointer-events: none; font-size: 11px;
}
.sim-overlay .hint kbd {
  display: inline-block; padding: 0 4px; border-radius: 4px; background: rgba(255, 255, 255, .12);
  color: #fff; font: inherit;
}
.sim-overlay .msg {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; font-size: 13px; color: #cbd5e1;
  background: radial-gradient(circle at 50% 45%, #162033, #0a0f1a);
}
.sim-overlay .spinner {
  width: 28px; height: 28px; border-radius: 50%; border: 2px solid rgba(56, 189, 248, .22);
  border-top-color: #38bdf8; animation: sim-spin .8s linear infinite;
}
@keyframes sim-spin { to { transform: rotate(360deg); } }
.sim-overlay .flash { position: absolute; inset: 0; background: #e8f1ff; opacity: 0; pointer-events: none; }

/* Mobile touch controls */
.sim-overlay .touch-ui { display: none; }
@media (pointer: coarse) {
  .sim-overlay .hint { display: none; }
  .sim-overlay .touch-ui { display: block; }
  .sim-overlay .joy {
    position: absolute; left: 18px; bottom: 18px; width: 108px; height: 108px; border-radius: 50%;
    background: rgba(15, 23, 42, .45); border: 1.5px solid rgba(255, 255, 255, .25);
    backdrop-filter: blur(8px); touch-action: none;
  }
  .sim-overlay .joy-knob {
    position: absolute; left: 50%; top: 50%; width: 42px; height: 42px; margin: -21px 0 0 -21px;
    border-radius: 50%; background: rgba(255, 255, 255, .75); box-shadow: 0 4px 12px rgba(0, 0, 0, .3);
    pointer-events: none;
  }
  .sim-overlay .jump-btn {
    position: absolute; left: 140px; bottom: 30px; width: 56px; height: 56px; border-radius: 50%;
    border: 1.5px solid rgba(255, 255, 255, .28); background: rgba(15, 23, 42, .52);
    color: #fff; font: 700 11px/1 ui-monospace, monospace; backdrop-filter: blur(8px);
    touch-action: none;
  }
}
@media (max-width: 720px) {
  .sim-overlay .toolbar .btn kbd { display: none; }
  .sim-overlay .toolbar { max-width: calc(100vw - 28px); top: 54px; }
  .sim-overlay .pill .fps { display: none; }
}
`;

let active = null;

export async function open() {
  if (active) return;
  const ov = document.createElement('div');
  ov.className = 'sim-overlay';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'LiDAR SLAM easter egg');
  ov.innerHTML = `<style>${CSS}</style>
    <div class="msg"><div class="spinner"></div><div>booting LiDAR SLAM simulator…</div></div>
    <div class="toolbar"><button class="btn close" type="button" aria-label="Close">✕</button></div>`;
  document.body.append(ov);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => ov.classList.add('on'));

  let raf = 0, renderer = null, layout = () => {};
  const disposables = [];
  const keys = new Set();
  const norm = k => (k.length === 1 ? k.toLowerCase() : k);
  let onActionKey = () => {};

  const onKey = e => {
    if (e.key === 'Escape') { close(); return; }
    const k = norm(e.key);
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Shift| |w|a|s|d)$/.test(k)) {
      keys.add(k);
      e.preventDefault();
      return;
    }
    if (!e.repeat && /^(t|v|l|c|m|r)$/.test(k)) {
      onActionKey(k);
      e.preventDefault();
    }
  };
  const onKeyUp = e => keys.delete(norm(e.key));
  const close = () => {
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true);
    removeEventListener('keyup', onKeyUp, true);
    removeEventListener('resize', layout);
    for (const d of disposables) { try { d.dispose(); } catch {} }
    renderer?.dispose();
    ov.remove();
    document.body.style.overflow = prevOverflow;
    active = null;
  };
  addEventListener('keydown', onKey, true);
  addEventListener('keyup', onKeyUp, true);
  ov.querySelector('.close').addEventListener('click', close);
  active = { close };

  let THREE;
  try { THREE = await import(THREE_URL); } catch {
    ov.querySelector('.msg').textContent = 'could not load the 3D library — try again later';
    return;
  }
  if (active?.close !== close) return;

  // ---------- Renderer with ACES Filmic Tone Mapping ----------
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setScissorTest(true);

  ov.querySelector('.msg').remove();
  ov.querySelector('.toolbar').remove();
  ov.insertAdjacentHTML('afterbegin', `
    <div class="flash"></div>
    <div class="hud-top-left">
      <div class="pill">
        <span class="dot" id="sim-dot"></span>
        <b>LIDAR SLAM</b>
        <span class="sep">·</span>
        <span class="zone" id="sim-zone">DGIST Park</span>
        <span class="sep">·</span>
        <span class="fps" id="sim-fps">60 fps</span>
      </div>
    </div>
    <div class="toolbar">
      <button class="btn" data-act="t" type="button" title="Cycle time of day">🌇 Sunset <kbd>T</kbd></button>
      <button class="btn" data-act="v" type="button" title="Switch camera view">Cam: Wide <kbd>V</kbd></button>
      <button class="btn active" data-act="l" type="button" title="Toggle LiDAR beams">Rays <kbd>L</kbd></button>
      <button class="btn" data-act="c" type="button" title="Cycle point cloud colormap">Turbo <kbd>C</kbd></button>
      <button class="btn" data-act="r" type="button" title="Clear accumulated map">Reset <kbd>R</kbd></button>
      <button class="btn close" data-act="close" type="button" aria-label="Close">✕</button>
    </div>
    <div class="inset">
      <div class="inset-bar">
        <div class="inset-title"><b>SLAM</b><span class="stats">0.0k pts · 0 m · 0 scans</span></div>
        <div class="inset-btns">
          <button class="ibtn" data-map="cam" type="button" title="Cycle SLAM camera mode">Top</button>
          <button class="ibtn" data-map="expand" type="button" title="Expand / collapse map (M)">⤢</button>
        </div>
      </div>
      <div class="inset-tip">drag map to orbit · scroll to zoom</div>
    </div>
    <div class="hint"><kbd>WASD</kbd> move · <kbd>Drag</kbd> look · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>M</kbd> map · <kbd>Esc</kbd> close</div>
    <div class="touch-ui">
      <div class="joy"><div class="joy-knob"></div></div>
      <button class="jump-btn" type="button">JUMP</button>
    </div>`);
  ov.prepend(renderer.domElement);

  const statsEl = ov.querySelector('.stats');
  const insetEl = ov.querySelector('.inset');
  const flashEl = ov.querySelector('.flash');
  const zoneEl = ov.querySelector('#sim-zone');
  const dotEl = ov.querySelector('#sim-dot');
  const fpsEl = ov.querySelector('#sim-fps');
  const btnT = ov.querySelector('[data-act="t"]');
  const btnV = ov.querySelector('[data-act="v"]');
  const btnL = ov.querySelector('[data-act="l"]');
  const btnC = ov.querySelector('[data-act="c"]');
  const mapCamBtn = ov.querySelector('[data-map="cam"]');
  const mapExpBtn = ov.querySelector('[data-map="expand"]');

  let W = 0, H = 0, iw = 0, ih = 0, mapExpanded = false;
  layout = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H);
    if (mapExpanded) {
      iw = Math.round(Math.min(W - 28, Math.max(W * 0.56, 460)));
      ih = Math.round(Math.min(H - 90, iw * 0.72));
    } else {
      iw = Math.round(Math.min(W * (W < 700 ? 0.48 : 0.31), 460));
      ih = Math.round(iw * 0.68);
    }
    Object.assign(insetEl.style, { width: `${iw}px`, height: `${ih}px`, right: '14px', bottom: '14px' });
  };
  layout();
  addEventListener('resize', layout);

  // ---------- Procedural Textures & IBL Environment ----------
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mkTex = (w, h, draw, { repeat = null, srgb = true } = {}) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    disposables.push(t);
    return t;
  };

  // Seeded deterministic PRNG so textures & foliage look clean and consistent
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const grassTex = mkTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7ec468';
    g.fillRect(0, 0, w, h);
    // Soft dappled patches
    for (let k = 0; k < 90; k++) {
      const x = rand() * w, y = rand() * h, r = 24 + rand() * 58;
      const gr = g.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, rand() < 0.5 ? 'rgba(155,216,118,0.22)' : 'rgba(84,152,72,0.18)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Fine grass strokes
    for (let k = 0; k < 4200; k++) {
      const x = rand() * w, y = rand() * h, len = 4 + rand() * 7;
      g.strokeStyle = rand() < 0.5 ? 'rgba(182,232,140,0.28)' : 'rgba(62,124,56,0.24)';
      g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 3, y - len); g.stroke();
    }
  }, { repeat: [10, 8] });

  const deadGrassTex = mkTex(256, 256, (g, w, h) => {
    g.fillStyle = '#68675b';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1800; k++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(128,122,102,0.22)' : 'rgba(58,56,50,0.25)';
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 3);
    }
  }, { repeat: [4, 4] });

  const paverTex = mkTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e7dac2';
    g.fillRect(0, 0, w, h);
    const cols = 4, rows = 8, cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off, y = r * rh;
        const v = (rand() - 0.5) * 14;
        g.fillStyle = `rgb(${233 + v}, ${219 + v}, ${194 + v})`;
        g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        g.strokeStyle = 'rgba(130, 114, 90, 0.35)';
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      }
    }
    for (let k = 0; k < 2000; k++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(90,75,55,0.09)';
      g.fillRect(rand() * w, rand() * h, 2, 2);
    }
  }, { repeat: [2, 2] });

  const paverBump = mkTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8d8d8';
    g.fillRect(0, 0, w, h);
    const cols = 4, rows = 8, cw = w / cols, rh = h / rows;
    g.strokeStyle = '#383838'; g.lineWidth = 3;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) g.strokeRect(c * cw + off, r * rh, cw, rh);
    }
  }, { repeat: [2, 2], srgb: false });

  const woodTex = mkTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a87c56';
    g.fillRect(0, 0, w, h);
    const planks = 6, ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph, v = (rand() - 0.5) * 18;
      g.fillStyle = `rgb(${168 + v}, ${124 + v * 0.8}, ${86 + v * 0.6})`;
      g.fillRect(0, y0, w, ph - 2);
      for (let k = 0; k < 18; k++) {
        g.strokeStyle = `rgba(75,48,26,${0.08 + rand() * 0.12})`;
        g.lineWidth = 1 + rand() * 1.5;
        const gy = y0 + rand() * ph;
        g.beginPath(); g.moveTo(0, gy); g.bezierCurveTo(w * 0.3, gy + (rand() - 0.5) * 5, w * 0.7, gy + (rand() - 0.5) * 5, w, gy); g.stroke();
      }
      g.fillStyle = 'rgba(45,28,15,0.5)';
      g.fillRect(0, y0 + ph - 2, w, 2);
    }
  }, { repeat: [1, 1] });

  const concreteTex = mkTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5f6c';
    g.fillRect(0, 0, w, h);
    // Vertical panel seams + water streaks
    for (let x = 0; x < w; x += 128) {
      g.fillStyle = 'rgba(25,28,35,0.28)';
      g.fillRect(x, 0, 3, h);
    }
    const grime = g.createLinearGradient(0, 0, 0, h);
    grime.addColorStop(0, 'rgba(30,34,44,0.26)');
    grime.addColorStop(0.5, 'rgba(0,0,0,0)');
    grime.addColorStop(1, 'rgba(20,24,30,0.42)');
    g.fillStyle = grime; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 3500; k++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
    }
  }, { repeat: [2, 1] });

  const labFloorTex = mkTex(512, 512, (g, w, h) => {
    g.fillStyle = '#424752';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(20,24,32,0.45)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
    for (let k = 0; k < 1800; k++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
      g.fillRect(rand() * w, rand() * h, 2, 2);
    }
  }, { repeat: [3, 2.5] });

  const hazardTex = mkTex(256, 64, (g, w, h) => {
    g.fillStyle = '#eab308'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#18181b';
    for (let x = -h; x < w + h; x += 36) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 18 - h, h); g.lineTo(x - h, h); g.closePath(); g.fill();
    }
  }, { repeat: [2, 1] });

  const hedgeTex = mkTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3f8341'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) {
      const x = rand() * w, y = rand() * h, r = 3 + rand() * 7;
      g.fillStyle = ['#2d6a32', '#4c9849', '#64b25a', '#38763a'][k % 4];
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [6, 1] });

  const barkTex = mkTex(128, 256, (g, w, h) => {
    g.fillStyle = '#735037'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 220; k++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(54,34,20,0.45)' : 'rgba(145,104,74,0.28)';
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 12 + rand() * 32);
    }
  }, { repeat: [1, 2] });

  const knitTex = mkTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c4a898'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      for (let x = 0; x < w; x += 6) {
        g.strokeStyle = 'rgba(95,74,62,0.22)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 4); g.lineTo(x + 6, y); g.stroke();
      }
    }
  }, { repeat: [3, 3] });

  // Soft circular glow sprite for crisp circular LiDAR points & lamp halos
  const pointSprite = mkTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.92)');
    gr.addColorStop(0.85, 'rgba(255,255,255,0.25)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });

  const glowSprite = mkTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,244,200,0.95)');
    gr.addColorStop(0.3, 'rgba(255,220,140,0.45)');
    gr.addColorStop(0.7, 'rgba(255,190,90,0.08)');
    gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  // Monitor screen textures for the APRL lab desks
  const mkScreenTex = (mode) => mkTex(512, 320, (g, w, h) => {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b'; g.fillRect(0, 0, w, 28);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#ef4444', '#f59e0b', '#22c55e'][i];
      g.beginPath(); g.arc(16 + i * 16, 14, 5, 0, Math.PI * 2); g.fill();
    }
    g.font = 'bold 14px ui-monospace, monospace';
    if (mode === 'overleaf') {
      g.fillStyle = '#94a3b8'; g.fillText('Overleaf — main.tex (ICRA 2027)', 72, 19);
      g.fillStyle = '#162033'; g.fillRect(8, 36, 240, 276);
      g.fillStyle = '#f8fafc'; g.fillRect(256, 36, 248, 276);
      g.font = '12px ui-monospace, monospace';
      g.fillStyle = '#38bdf8'; g.fillText('\\section{Experiments}', 18, 62);
      g.fillStyle = '#cbd5e1'; g.fillText('As shown in Table 1,', 18, 84);
      g.fillText('our method outperforms', 18, 102);
      g.fillStyle = '#f87171'; g.fillRect(14, 118, 228, 44);
      g.fillStyle = '#fff'; g.fillText('! Undefined control seq.', 20, 136);
      g.fillText('! 42 errors  0 pages', 20, 154);
      g.fillStyle = '#ef4444'; g.font = 'bold 20px sans-serif';
      g.fillText('COMPILE FAILED', 300, 175);
    } else {
      g.fillStyle = '#94a3b8'; g.fillText('ssh aprl-gpu01 — train_vln.py', 72, 19);
      g.font = '13px ui-monospace, monospace';
      g.fillStyle = '#4ade80'; g.fillText('$ python train.py --batch 64', 18, 56);
      g.fillStyle = '#cbd5e1'; g.fillText('Epoch 49/50  loss=0.0412', 18, 82);
      g.fillText('Loading 3D scene graph...', 18, 106);
      g.fillStyle = '#f87171'; g.fillText('torch.cuda.OutOfMemoryError:', 18, 142);
      g.fillText('CUDA out of memory. Tried to', 18, 164);
      g.fillText('allocate 24.00 GiB (GPU 0)', 18, 186);
      g.fillStyle = '#fbbf24'; g.fillText('>>> [Process killed: OOM]', 18, 224);
      // Mini RViz scatter preview at bottom right
      g.fillStyle = '#090d16'; g.fillRect(310, 210, 184, 96);
      g.strokeStyle = '#334155'; g.strokeRect(310, 210, 184, 96);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `hsl(${180 + (i % 90)}, 90%, 60%)`;
        g.fillRect(320 + rand() * 164, 220 + rand() * 76, 2.5, 2.5);
      }
    }
  });
  const screenOverleaf = mkScreenTex('overleaf');
  const screenCuda = mkScreenTex('cuda');

  // ---------- Procedural PMREM IBL Environment Maps (Day / Sunset / Night) ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  disposables.push(pmrem);
  const bakeEnv = (skyLo, skyHi, gndLo, gndHi, sunDir, sunCol, sunPow) => {
    const es = new THREE.Scene();
    const eg = new THREE.SphereGeometry(20, 24, 16);
    const em = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uSkyLo: { value: new THREE.Color(skyLo) }, uSkyHi: { value: new THREE.Color(skyHi) },
        uGndLo: { value: new THREE.Color(gndLo) }, uGndHi: { value: new THREE.Color(gndHi) },
        uSunDir: { value: new THREE.Vector3(...sunDir).normalize() },
        uSunCol: { value: new THREE.Color(sunCol) }, uSunPow: { value: sunPow },
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uSkyLo, uSkyHi, uGndLo, uGndHi, uSunDir, uSunCol;
        uniform float uSunPow;
        varying vec3 vPos;
        void main(){
          vec3 d = normalize(vPos);
          vec3 sky = mix(uSkyLo, uSkyHi, clamp(d.y, 0.0, 1.0));
          vec3 gnd = mix(uGndLo, uGndHi, clamp(-d.y, 0.0, 1.0));
          vec3 col = d.y >= 0.0 ? sky : gnd;
          col += uSunCol * pow(max(dot(d, uSunDir), 0.0), 32.0) * uSunPow;
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    es.add(new THREE.Mesh(eg, em));
    const rt = pmrem.fromScene(es, 0.04);
    eg.dispose(); em.dispose();
    disposables.push(rt);
    return rt.texture;
  };
  const envMaps = [
    bakeEnv(0xcbe6fb, 0x4b8fe8, 0x7b916c, 0x3b4d34, [14, 24, 10], 0xfff0d4, 1.25), // Day
    bakeEnv(0xe29268, 0x303b72, 0x4b3b42, 0x221c26, [-20, 7.5, -12], 0xff9a52, 1.35), // Sunset
    bakeEnv(0x16223c, 0x060a16, 0x101824, 0x070a10, [-12, 18, 12], 0x7aa4e0, 0.45), // Night
  ];
  const envStorm = bakeEnv(0x3a404e, 0x1e222c, 0x252830, 0x15181e, [0, 10, 0], 0x8ea4c8, 0.15);

  // ---------- Simulation Scene & Sky Dome ----------
  const sim = new THREE.Scene();

  // Time-of-day presets (Day / Sunset / Night)
  const TIME_MODES = [
    {
      name: '☀ Day',
      top: new THREE.Color(0x2d7fd8), mid: new THREE.Color(0x7cc0f6), horizon: new THREE.Color(0xdaf0ff), bottom: new THREE.Color(0x9ec89b),
      fog: new THREE.Color(0xcce7fb), fogD: 0.010,
      sunPos: [14, 24, 10], sunCol: new THREE.Color(0xfff5e4), sunInt: 2.35,
      hemiSky: new THREE.Color(0xdff2ff), hemiGnd: new THREE.Color(0x6b8f5c), hemiInt: 0.95,
      rimInt: 0.35, lampInt: 0.25, stars: 0.0, sunStrength: 1.0, night: 0.0, exp: 1.03,
    },
    {
      name: '🌇 Sunset',
      top: new THREE.Color(0x1c2556), mid: new THREE.Color(0xc45c6c), horizon: new THREE.Color(0xffb570), bottom: new THREE.Color(0x4a3844),
      fog: new THREE.Color(0xe6a17c), fogD: 0.013,
      sunPos: [-20, 7.5, -12], sunCol: new THREE.Color(0xffa45b), sunInt: 2.55,
      hemiSky: new THREE.Color(0xffc99e), hemiGnd: new THREE.Color(0x3c3244), hemiInt: 0.72,
      rimInt: 0.48, lampInt: 3.4, stars: 0.0, sunStrength: 1.35, night: 0.35, exp: 1.04,
    },
    {
      name: '🌙 Night',
      top: new THREE.Color(0x040714), mid: new THREE.Color(0x0d1730), horizon: new THREE.Color(0x1c2c4f), bottom: new THREE.Color(0x090f1a),
      fog: new THREE.Color(0x0f192d), fogD: 0.016,
      sunPos: [-12, 18, 12], sunCol: new THREE.Color(0x8bb6f8), sunInt: 0.65,
      hemiSky: new THREE.Color(0x263b66), hemiGnd: new THREE.Color(0x0e151d), hemiInt: 0.38,
      rimInt: 0.22, lampInt: 9.5, stars: 1.0, sunStrength: 0.4, night: 1.0, exp: 1.08,
    },
  ];
  const GLOOM_TOP = new THREE.Color(0x191e29);
  const GLOOM_MID = new THREE.Color(0x282e3b);
  const GLOOM_HOR = new THREE.Color(0x3a404f);
  const GLOOM_FOG = new THREE.Color(0x303542);
  let timeIdx = 1; // default: Sunset
  const initTM = TIME_MODES[timeIdx];
  sim.environment = envMaps[timeIdx];
  sim.fog = new THREE.FogExp2(initTM.fog.getHex(), initTM.fogD);

  const skyUniforms = {
    uTop: { value: initTM.top.clone() },
    uMid: { value: initTM.mid.clone() },
    uHorizon: { value: initTM.horizon.clone() },
    uBottom: { value: initTM.bottom.clone() },
    uSunDir: { value: new THREE.Vector3(...initTM.sunPos).normalize() },
    uSunColor: { value: initTM.sunCol.clone() },
    uSunStrength: { value: initTM.sunStrength },
    uStars: { value: initTM.stars },
    uTime: { value: 0.0 },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 36, 20),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop, uMid, uHorizon, uBottom, uSunDir, uSunColor;
        uniform float uSunStrength, uStars, uTime;
        varying vec3 vDir;
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 skyLo = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          vec3 skyHi = mix(skyLo, uTop, smoothstep(0.22, 0.85, h));
          vec3 col = h >= 0.0 ? skyHi : mix(uHorizon, uBottom, clamp(-h * 3.0, 0.0, 1.0));
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(sunDot, 10.0) * 0.24 + pow(sunDot, 240.0) * 1.2) * uSunStrength;
          if (uStars > 0.01 && h > 0.06) {
            vec3 p = d * 110.0;
            vec3 cell = floor(p);
            vec3 f = fract(p) - 0.5;
            float n = hash(cell);
            if (n > 0.968) {
              vec3 jitter = vec3(hash(cell + 1.3), hash(cell + 2.7), hash(cell + 4.1)) - 0.5;
              float dist = length(f - jitter * 0.45);
              float star = smoothstep(0.14, 0.02, dist);
              float tw = 0.65 + 0.35 * sin(uTime * 2.8 + n * 120.0);
              col += vec3(0.88, 0.94, 1.0) * star * tw * uStars * smoothstep(0.06, 0.22, h);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sim.add(skyDome);

  // Lights
  const hemi = new THREE.HemisphereLight(initTM.hemiSky, initTM.hemiGnd, initTM.hemiInt);
  sim.add(hemi);

  const sun = new THREE.DirectionalLight(initTM.sunCol, initTM.sunInt);
  sun.position.set(...initTM.sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 18, bottom: -18, near: 2, far: 65 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sim.add(sun);

  const rimLight = new THREE.DirectionalLight(0x9ec5fe, 0.35);
  rimLight.position.set(-14, 10, -12);
  sim.add(rimLight);

  // Helpers
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...extra });
  const add = (geo, m, x, y, z, parent = sim) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };

  // Drifting stylized park clouds (away from the lab storm)
  const skyClouds = [];
  const fluffyCloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.92 });
  for (const [cx, cy, cz, s] of [[6, 14, -8, 1.4], [14, 15.5, 4, 1.2], [-2, 16, 11, 1.3], [-14, 15, 9, 1.1], [17, 13.5, -11, 1.0]]) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (const [dx, dy, dz, r] of [[0, 0, 0, 1.4], [-1.3, -0.2, 0.2, 1.0], [1.4, -0.15, -0.1, 1.05], [0.4, 0.45, 0.3, 0.95]]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), fluffyCloudMat);
      p.position.set(dx * s, dy * s, dz * s);
      p.scale.set(1.15, 0.72, 0.95);
      cg.add(p);
    }
    sim.add(cg);
    skyClouds.push({ g: cg, speed: 0.22 + rand() * 0.25, baseX: cx });
  }

  // ---------- Painted Canvas Textures for Signs ----------
  const MARKER = '"Comic Sans MS", "Chalkboard SE", "Marker Felt", "Segoe Print", cursive';
  const SERIF = 'Georgia, "Times New Roman", serif';
  const textTex = ({ text, style }, aspect = 2) => {
    const c = document.createElement('canvas');
    const cw = aspect >= 1 ? 1024 : Math.round(1024 * aspect);
    const ch = aspect >= 1 ? Math.round(1024 / aspect) : 1024;
    c.width = cw; c.height = ch;
    const g = c.getContext('2d'), [title, ...rest] = text.split('\n');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (str, font, maxW, size) => {
      for (; size > 8; size *= 0.93) { g.font = font(size); if (g.measureText(str).width <= maxW) break; }
      return size;
    };
    const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    if (style === 'neon') {
      const bg = g.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, '#181826'); bg.addColorStop(1, '#090910');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      round(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch * 0.84, ch * 0.14);
      g.strokeStyle = '#ff2d55'; g.lineWidth = ch * 0.03;
      g.shadowColor = '#ff2d55'; g.shadowBlur = ch * 0.16; g.stroke();
      const ty = rest.length ? ch * 0.4 : ch * 0.53;
      fit(title, s => `900 ${s}px "Arial Black", "Helvetica Neue", system-ui, sans-serif`, cw * 0.72, ch * 0.64);
      g.lineWidth = ch * 0.035; g.strokeStyle = '#ff4d6d'; g.strokeText(title, cw / 2, ty);
      g.fillStyle = '#fff0f3'; g.fillText(title, cw / 2, ty);
    } else if (style === 'board') {
      const bg = g.createLinearGradient(0, 0, cw, ch); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#edf1f6');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.lineWidth = ch * 0.045; g.strokeStyle = '#adb5c2'; g.strokeRect(0, 0, cw, ch);
      g.save(); g.translate(cw * 0.47, ch * 0.32); g.rotate(-0.028);
      fit(title, s => `700 ${s}px ${MARKER}`, cw * 0.8, ch * 0.3);
      g.fillStyle = '#d62828'; g.fillText(title, 0, 0);
      g.beginPath(); g.lineWidth = ch * 0.018; g.strokeStyle = '#d62828';
      for (let x = -cw * 0.38; x <= cw * 0.38; x += 6) g.lineTo(x, ch * 0.15 + Math.sin(x / 14) * ch * 0.02);
      g.stroke(); g.restore();
      rest.forEach((ln, k) => {
        g.save(); g.translate(cw * 0.44, ch * (0.66 + k * 0.17)); g.rotate(0.02);
        fit(ln, s => `700 ${s}px ${MARKER}`, cw * 0.72, ch * 0.17);
        g.fillStyle = '#1d4ed8'; g.fillText(ln, 0, 0); g.restore();
      });
      const fx = cw * 0.88, fy = ch * 0.66, r = ch * 0.12;
      g.lineWidth = ch * 0.014; g.strokeStyle = '#111827';
      g.beginPath(); g.arc(fx, fy, r, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(fx - r * 0.5, fy - r * 0.2); g.lineTo(fx - r * 0.15, fy - r * 0.2);
      g.moveTo(fx + r * 0.15, fy - r * 0.2); g.lineTo(fx + r * 0.5, fy - r * 0.2); g.stroke();
      g.beginPath(); g.arc(fx, fy + r * 0.55, r * 0.35, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.fillStyle = '#60a5fa'; g.beginPath(); g.ellipse(fx - r * 0.33, fy + r * 0.12, r * 0.07, r * 0.16, 0, 0, Math.PI * 2); g.fill();
    } else if (style === 'stone') {
      const bg = g.createRadialGradient(cw / 2, ch * 0.4, cw * 0.1, cw / 2, ch / 2, cw * 0.9);
      bg.addColorStop(0, '#c2c8d1'); bg.addColorStop(1, '#7c838e');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      for (let k = 0; k < 1200; k++) {
        g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.14)';
        g.fillRect(rand() * cw, rand() * ch, 2.5, 2.5);
      }
      round(cw * 0.07, ch * 0.07, cw * 0.86, ch * 0.86, cw * 0.35);
      g.lineWidth = cw * 0.014; g.strokeStyle = 'rgba(50,55,65,.45)'; g.stroke();
      const carve = (str, y, font) => {
        g.font = font;
        g.fillStyle = 'rgba(255,255,255,.52)'; g.fillText(str, cw / 2, y + 3);
        g.fillStyle = '#333a45'; g.fillText(str, cw / 2, y);
      };
      carve(title, ch * 0.31, `700 ${cw * 0.28}px ${SERIF}`);
      g.fillStyle = '#333a45'; g.fillRect(cw * 0.28, ch * 0.45, cw * 0.44, ch * 0.01);
      rest.forEach((ln, k) => {
        const s = fit(ln, s => `600 ${s}px ${SERIF}`, cw * 0.72, cw * 0.155);
        carve(ln, ch * (0.58 + k * 0.145), `600 ${s}px ${SERIF}`);
      });
    } else {
      const bg = g.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, '#9c7c32'); bg.addColorStop(1, '#584013');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.lineWidth = ch * 0.04; g.strokeStyle = '#e8c770'; g.strokeRect(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch * 0.84);
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowOffsetY = 3;
      fit(title, s => `700 ${s}px ${SERIF}`, cw * 0.7, ch * 0.36);
      g.fillStyle = '#ffedb0'; g.fillText(title, cw / 2, ch * 0.4);
      if (rest.length) { fit(rest[0], s => `italic ${s}px ${SERIF}`, cw * 0.8, ch * 0.18); g.fillText(rest[0], cw / 2, ch * 0.7); }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    disposables.push(t);
    return t;
  };

  // ---------- Ground, Paths, Plaza, Lab Floor & Animated Water ----------
  const grass = add(new THREE.PlaneGeometry(SX + 24, SZ + 24), mat(0xffffff, { map: grassTex, roughness: 0.96 }), 0, -0.002, 0);
  grass.rotation.x = -Math.PI / 2;
  grass.castShadow = false;

  const flat = (x, z, w, d, m, y = 0.004) => {
    const p = add(new THREE.PlaneGeometry(w, d), m, x, y, z);
    p.rotation.x = -Math.PI / 2;
    p.castShadow = false;
    return p;
  };
  for (const [x, z, w, d] of PATHS) {
    const t = paverTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, w * 0.65), Math.max(1, d * 0.65));
    const b = paverBump.clone();
    b.needsUpdate = true;
    b.repeat.copy(t.repeat);
    disposables.push(t, b);
    flat(x, z, w, d, mat(0xffffff, { map: t, bumpMap: b, bumpScale: 0.025, roughness: 0.88 }), 0.006);
  }
  // Dead grass yard around lab + tiled concrete lab interior + doorway hazard strip
  flat(-12, -7.6, 10.6, 10.2, mat(0xffffff, { map: deadGrassTex, roughness: 0.98 }), 0.003);
  flat(-12, -8.2, 7.8, 6.4, mat(0xffffff, { map: labFloorTex, roughness: 0.72, metalness: 0.08 }), 0.01);
  flat(-12, -5.0, 1.85, 0.34, mat(0xffffff, { map: hazardTex, roughness: 0.6 }), 0.014);

  // Octagonal / diamond stone plaza around Golden Dalgu
  const plazaMat = mat(0xf2eadc, { map: paverTex, bumpMap: paverBump, bumpScale: 0.02, roughness: 0.75 });
  const plaza = flat(STATUE.x, STATUE.z, 3.8, 3.8, plazaMat, 0.008);
  plaza.rotation.z = Math.PI / 4;
  // Subtle stone border ring around statue plaza
  const plazaBorder = add(new THREE.RingGeometry(2.45, 2.68, 4), mat(0xc7bfb0, { roughness: 0.85 }), STATUE.x, 0.011, STATUE.z);
  plazaBorder.rotation.x = -Math.PI / 2;
  plazaBorder.castShadow = false;

  // Pond basin & animated GLSL shader water
  const pondW = POND.x1 - POND.x0, pondD = POND.z1 - POND.z0;
  const pondCx = (POND.x0 + POND.x1) / 2, pondCz = (POND.z0 + POND.z1) / 2;
  // Subtle stone bank rim around pond
  const bankMat = mat(0x9ca19b, { roughness: 0.9 });
  add(new THREE.BoxGeometry(pondW + 0.5, 0.14, 0.28), bankMat, pondCx, 0.04, POND.z0 - 0.12);
  add(new THREE.BoxGeometry(pondW + 0.5, 0.14, 0.28), bankMat, pondCx, 0.04, POND.z1 + 0.12);
  add(new THREE.BoxGeometry(0.28, 0.14, pondD + 0.5), bankMat, POND.x0 - 0.12, 0.04, pondCz);
  add(new THREE.BoxGeometry(0.28, 0.14, pondD + 0.5), bankMat, POND.x1 + 0.12, 0.04, pondCz);

  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(14, 24, 10).normalize() },
    uSunColor: { value: new THREE.Color(0xfff4d6) },
    uSkyColor: { value: new THREE.Color(0x9bd7ff) },
    uDeepColor: { value: new THREE.Color(0x166894) },
    uShallowColor: { value: new THREE.Color(0x4bc3dc) },
    uDalguUv: { value: new THREE.Vector2((DALGU_POND.x - POND.x0) / pondW, 1 - (DALGU_POND.z - POND.z0) / pondD) },
    uDuckUv: { value: new THREE.Vector2((7.6 - POND.x0) / pondW, 1 - (8.4 - POND.z0) / pondD) },
  };
  const waterGeo = new THREE.PlaneGeometry(pondW, pondD, 48, 48);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
        float damp = smoothstep(0.0, 0.12, edge);
        p.z += (sin(p.x * 3.1 + uTime * 2.1) * 0.014 + cos(p.y * 3.7 - uTime * 1.8) * 0.012) * damp;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir, uSunColor, uSkyColor, uDeepColor, uShallowColor;
      uniform vec2 uDalguUv, uDuckUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        // Analytical multi-wave ripple normal
        float w1 = cos(p.x * 4.2 + p.y * 2.1 + uTime * 2.2);
        float w2 = sin(p.x * 3.1 - p.y * 4.8 + uTime * 1.9);
        float w3 = cos(p.x * 7.5 + p.y * 6.3 - uTime * 3.1);
        vec3 N = normalize(vec3((w1 + w3 * 0.5) * 0.065, 1.0, (w2 - w3 * 0.5) * 0.065));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        vec3 base = mix(uShallowColor, uDeepColor, smoothstep(0.02, 0.26, edge));

        // Subtle animated caustics
        float caust = sin(p.x * 5.2 + uTime * 1.6) * sin(p.y * 5.5 - uTime * 1.3);
        base += vec3(0.06, 0.14, 0.16) * smoothstep(0.35, 0.95, caust) * (1.0 - smoothstep(0.0, 0.45, edge));

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 col = mix(base, uSkyColor, clamp(fresnel * 0.72 + 0.1, 0.0, 0.82));

        // Sparkling sun specular
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 110.0);
        col += uSunColor * spec * 1.35;

        // Shoreline & floating creature concentric ripples
        float shoreFoam = (1.0 - smoothstep(0.0, 0.032 + 0.008 * sin(uTime * 2.0 + p.x * 4.0), edge)) * 0.55;
        float dDalgu = length((vUv - uDalguUv) * vec2(8.0, 7.5));
        float rDalgu = smoothstep(0.04, 0.0, abs(fract(dDalgu * 0.9 - uTime * 0.42) - 0.5) - 0.42) * smoothstep(1.9, 0.65, dDalgu) * smoothstep(0.45, 0.7, dDalgu) * 0.55;
        float dDuck = length((vUv - uDuckUv) * vec2(8.0, 7.5));
        float rDuck = smoothstep(0.04, 0.0, abs(fract(dDuck * 1.3 - uTime * 0.55) - 0.5) - 0.42) * smoothstep(1.0, 0.25, dDuck) * smoothstep(0.15, 0.3, dDuck) * 0.5;
        col = mix(col, vec3(0.92, 0.98, 1.0), clamp(shoreFoam + rDalgu + rDuck, 0.0, 0.75));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(pondCx, 0.035, pondCz);
  waterMesh.receiveShadow = true;
  sim.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  // ---------- Visible Box Structures (Walls, Hedges, Terraces, Signs) ----------
  const flicker = [];
  for (const b of BOXES) {
    if (b.noMesh) continue;
    let m;
    if (b.kind === 'concrete') m = mat(0xffffff, { map: concreteTex, roughness: 0.9 });
    else if (b.kind === 'hedge') m = mat(0xffffff, { map: hedgeTex, roughness: 0.92 });
    else if (b.kind === 'terrace') m = mat(b.color, { map: paverTex, bumpMap: paverBump, bumpScale: 0.015, roughness: 0.85 });
    else if (b.kind === 'trim') m = mat(b.color, { roughness: 0.55, metalness: 0.35 });
    else m = mat(b.color, b.gloss ? { roughness: 0.28, metalness: 0.18 } : {});

    let mats = m;
    if (b.label) {
      const tex = textTex(b.label, b.w / b.h);
      const face = new THREE.MeshStandardMaterial({
        map: tex, roughness: b.label.style === 'board' ? 0.3 : 0.45,
        emissive: b.label.flicker ? 0xffffff : 0x000000,
        emissiveMap: b.label.flicker ? tex : null,
        emissiveIntensity: b.label.flicker ? 1.35 : 0,
      });
      if (b.label.flicker) flicker.push(face);
      mats = [m, m, m, m, face, m];
    }
    add(new THREE.BoxGeometry(b.w, b.h, b.d), mats, b.cx, b.y0 + b.h / 2, b.cz);
    if (b.kind === 'terrace') {
      // Crisp stone lip trim around top edge of each terrace step
      add(new THREE.BoxGeometry(b.w + 0.08, 0.055, b.d + 0.08), mat(0xefe6d5, { roughness: 0.78 }), b.cx, b.y0 + b.h - 0.02, b.cz);
    }
  }

  // Organic foliage puffs along perimeter hedges so they read as lush trimmed hedges
  const hedgePuffGeo = new THREE.SphereGeometry(0.46, 12, 9);
  const hedgePuffMat = mat(0xffffff, { map: hedgeTex, roughness: 0.94 });
  const hedgePositions = [];
  for (let x = X0 + 0.6; x <= -X0 - 0.6; x += 0.72) {
    hedgePositions.push([x, 1.24, Z0 + 0.4], [x, 1.24, -Z0 - 0.4]);
  }
  for (let z = Z0 + 0.9; z <= -Z0 - 0.9; z += 0.72) {
    hedgePositions.push([X0 + 0.4, 1.24, z], [-X0 - 0.4, 1.24, z]);
  }
  const hedgeInst = new THREE.InstancedMesh(hedgePuffGeo, hedgePuffMat, hedgePositions.length);
  hedgeInst.castShadow = hedgeInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const colTmp = new THREE.Color();
  hedgePositions.forEach(([x, y, z], i) => {
    dummy.position.set(x + (rand() - 0.5) * 0.16, y + (rand() - 0.5) * 0.12, z + (rand() - 0.5) * 0.16);
    dummy.scale.set(0.92 + rand() * 0.35, 0.52 + rand() * 0.28, 0.92 + rand() * 0.35);
    dummy.rotation.set(rand(), rand() * 3, rand());
    dummy.updateMatrix();
    hedgeInst.setMatrixAt(i, dummy.matrix);
    colTmp.setHSL(0.32 + (rand() - 0.5) * 0.03, 0.38, 0.44 + rand() * 0.14);
    hedgeInst.setColorAt(i, colTmp);
  });
  sim.add(hedgeInst);

  // ---------- Architectural 3D Extruded "DGIST" Sculpture ----------
  (() => {
    const { x: PX, z: PZ, h: PH } = DGIST_PLINTH;
    // Two-tier marble plinth with brushed steel trim
    add(new THREE.BoxGeometry(8.5, 0.14, 1.55), mat(0xd8dde5, { roughness: 0.45, metalness: 0.08 }), PX, 0.07, PZ);
    add(new THREE.BoxGeometry(8.05, 0.16, 1.25), mat(0xf3f5f8, { roughness: 0.35, metalness: 0.05 }), PX, 0.20, PZ);
    add(new THREE.BoxGeometry(8.08, 0.025, 1.28), mat(0x94a3b8, { roughness: 0.25, metalness: 0.75 }), PX, 0.285, PZ);

    const H = 1.48, D = 0.42;
    const extrudeOpts = { depth: D, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.035, bevelSegments: 3, curveSegments: 16 };
    const dgMat = new THREE.MeshStandardMaterial({ color: C.dg, roughness: 0.2, metalness: 0.25 });
    const istMat = new THREE.MeshStandardMaterial({ color: C.ist, roughness: 0.2, metalness: 0.25 });

    const makeLetter = (ch) => {
      const s = new THREE.Shape();
      if (ch === 'D') {
        s.moveTo(0, 0); s.lineTo(0.75, 0);
        s.bezierCurveTo(1.38, 0, 1.42, H, 0.75, H);
        s.lineTo(0, H); s.closePath();
        const hole = new THREE.Path();
        hole.moveTo(0.30, 0.28); hole.lineTo(0.68, 0.28);
        hole.bezierCurveTo(1.04, 0.28, 1.04, H - 0.28, 0.68, H - 0.28);
        hole.lineTo(0.30, H - 0.28); hole.closePath();
        s.holes.push(hole);
        return { shape: s, w: 1.32 };
      }
      if (ch === 'G') {
        const w = 1.34, t = 0.28;
        s.moveTo(w, H - t); s.lineTo(0.42, H - t);
        s.bezierCurveTo(0.24, H - t, 0.24, t, 0.42, t);
        s.lineTo(w - t, t); s.lineTo(w - t, 0.58); s.lineTo(0.70, 0.58);
        s.lineTo(0.70, 0.58 + t * 0.9); s.lineTo(w, 0.58 + t * 0.9);
        s.lineTo(w, 0); s.lineTo(0.38, 0);
        s.bezierCurveTo(-0.08, 0, -0.08, H, 0.38, H);
        s.lineTo(w, H); s.closePath();
        return { shape: s, w };
      }
      if (ch === 'I') {
        const w = 0.34;
        s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, H); s.lineTo(0, H); s.closePath();
        return { shape: s, w };
      }
      if (ch === 'S') {
        const w = 1.24, t = 0.28, mid = H * 0.5;
        s.moveTo(0, 0); s.lineTo(0.88, 0);
        s.bezierCurveTo(w + 0.08, 0, w + 0.08, mid + 0.14, 0.85, mid + 0.14);
        s.lineTo(0.38, mid + 0.14);
        s.bezierCurveTo(0.24, mid + 0.14, 0.24, H - t, 0.40, H - t);
        s.lineTo(w - 0.05, H - t); s.lineTo(w - 0.05, H); s.lineTo(0.35, H);
        s.bezierCurveTo(-0.08, H, -0.08, mid - 0.14, 0.38, mid - 0.14);
        s.lineTo(0.84, mid - 0.14);
        s.bezierCurveTo(0.98, mid - 0.14, 0.98, t, 0.84, t);
        s.lineTo(0, t); s.closePath();
        return { shape: s, w };
      }
      // T
      const w = 1.32, t = 0.29, sx = (w - t) / 2;
      s.moveTo(sx, 0); s.lineTo(sx + t, 0); s.lineTo(sx + t, H - t);
      s.lineTo(w, H - t); s.lineTo(w, H); s.lineTo(0, H);
      s.lineTo(0, H - t); s.lineTo(sx, H - t); s.closePath();
      return { shape: s, w };
    };

    const specs = [...'DGIST'].map(makeLetter);
    const gap = 0.34;
    const totalW = specs.reduce((a, b) => a + b.w, 0) + gap * (specs.length - 1);
    let curX = PX - totalW / 2;
    specs.forEach((sp, i) => {
      const geo = new THREE.ExtrudeGeometry(sp.shape, extrudeOpts);
      geo.translate(0, 0, -D / 2);
      const mesh = add(geo, i < 2 ? dgMat : istMat, curX, PH + 0.02, PZ);
      mesh.castShadow = mesh.receiveShadow = true;
      curX += sp.w + gap;
    });
  })();

  // ---------- Stylized Trees, Cherry Blossoms, Bushes, Mushrooms ----------
  const barkMat = mat(0xffffff, { map: barkTex, roughness: 0.95 });
  const petalSources = [];
  const displaceGeo = (geo, amt) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + (Math.sin(x * 4.2 + y * 3.7) * Math.cos(z * 4.5) * amt + Math.sin(y * 7.1 - z * 5.3) * amt * 0.45);
      p.setXYZ(i, x * n, y * n, z * n);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const canopyGeo = displaceGeo(new THREE.SphereGeometry(1, 22, 16), 0.075);
  disposables.push(canopyGeo);

  for (const [tx, tz, s, leafCol] of TREES) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    // Flared tapered trunk + 2 angled branches
    add(new THREE.CylinderGeometry(0.11 * s, 0.22 * s, 1.25 * s, 10), barkMat, 0, 0.62 * s, 0, tg);
    const br1 = add(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.72 * s, 7), barkMat, 0.18 * s, 1.2 * s, -0.06 * s, tg);
    br1.rotation.z = -0.58;
    const br2 = add(new THREE.CylinderGeometry(0.045 * s, 0.08 * s, 0.6 * s, 7), barkMat, -0.16 * s, 1.15 * s, 0.1 * s, tg);
    br2.rotation.z = 0.52;

    const isSakura = leafCol === 0xf9a8d4;
    if (isSakura) petalSources.push([tx, 2.0 * s, tz, s]);
    const baseC = new THREE.Color(leafCol);
    const lightC = baseC.clone().offsetHSL(0.01, 0.04, 0.07);
    const darkC = baseC.clone().offsetHSL(-0.01, 0.02, -0.07);

    const clusters = [
      [0, 1.72, 0, 0.88, baseC],
      [0.42, 2.15, -0.16, 0.62, lightC],
      [-0.45, 1.62, 0.26, 0.58, darkC],
      [0.24, 1.55, 0.44, 0.54, baseC],
      [-0.18, 2.12, -0.32, 0.56, lightC],
    ];
    for (const [cx, cy, cz, r, col] of clusters) {
      const lm = mat(col, { roughness: 0.86 });
      const cl = add(canopyGeo, lm, cx * s, cy * s, cz * s, tg);
      cl.scale.set(r * s * 1.05, r * s * 0.88, r * s * 1.05);
      cl.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    }
    sim.add(tg);
  }

  // Falling cherry blossom petals drifting near sakura trees
  const PETALS = 75, petalPos = new Float32Array(PETALS * 3), petalVel = [];
  const spawnPetal = (k, randomY = false) => {
    const src = petalSources[k % petalSources.length];
    const ang = rand() * Math.PI * 2, rad = rand() * 1.3 * src[3];
    petalPos[k * 3] = src[0] + Math.cos(ang) * rad;
    petalPos[k * 3 + 1] = randomY ? 0.2 + rand() * src[1] : src[1] + rand() * 0.5;
    petalPos[k * 3 + 2] = src[2] + Math.sin(ang) * rad;
  };
  for (let k = 0; k < PETALS; k++) { spawnPetal(k, true); petalVel.push([0.15 + rand() * 0.25, 0.35 + rand() * 0.25, rand() * 6]); }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalPts = new THREE.Points(petalGeo, new THREE.PointsMaterial({
    color: 0xffcce2, size: 0.11, map: pointSprite, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  sim.add(petalPts);

  // Sculpted bushes (multi-cluster)
  for (const [bx, bz] of [...BUSHES, [9.2, -10.5], [10.1, -10.8]]) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const yOff = bx > 8 && bz < -9 ? 0.3 : 0;
    for (const [dx, dy, dz, r, c] of [[0, 0.32, 0, 0.44, 0x62b75d], [-0.26, 0.24, 0.14, 0.32, 0x76c86f], [0.24, 0.26, -0.12, 0.34, 0x52a350]]) {
      const b = add(canopyGeo, mat(c, { roughness: 0.9 }), dx, dy + yOff, dz, bg);
      b.scale.set(r, r * 0.85, r);
    }
    sim.add(bg);
  }

  // Stylized Giant Mushrooms (stalk, gills, spotted dome cap)
  for (const [mx, mz, s, col] of MUSHROOMS) {
    const mg = new THREE.Group();
    mg.position.set(mx, 0, mz);
    add(new THREE.CylinderGeometry(0.10 * s, 0.15 * s, 0.72 * s, 14), mat(0xfbf1de, { roughness: 0.8 }), 0, 0.36 * s, 0, mg);
    const cap = add(new THREE.SphereGeometry(0.52 * s, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), mat(col, { roughness: 0.48 }), 0, 0.65 * s, 0, mg);
    cap.scale.set(1, 0.78, 1);
    const gills = add(new THREE.CircleGeometry(0.50 * s, 20), mat(0xefe1c6, { roughness: 0.9 }), 0, 0.66 * s, 0, mg);
    gills.rotation.x = Math.PI / 2;
    const spotMat = mat(0xfffaf0, { roughness: 0.75 });
    for (const [a, el, r] of [[0.3, 0.48, 0.08], [1.4, 0.56, 0.07], [2.6, 0.45, 0.09], [3.9, 0.52, 0.075], [5.1, 0.44, 0.08], [0.8, 0.88, 0.07]]) {
      const rr = 0.50 * s * Math.cos(el);
      add(new THREE.SphereGeometry(r * s, 10, 8), spotMat, Math.cos(a) * rr, 0.65 * s + 0.50 * s * 0.78 * Math.sin(el), Math.sin(a) * rr, mg).scale.set(1, 0.45, 1);
    }
    sim.add(mg);
  }

  // ---------- Instanced Swaying 3D Grass Tufts & Wildflowers ----------
  const grassUniforms = { uTime: { value: 0 } };
  (() => {
    // 5 crossed tapered grass blades per tuft with rich linear-space meadow greens
    const verts = [], norms = [], cols = [];
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2 + (b % 2) * 0.25;
      const ca = Math.cos(a), sa = Math.sin(a), bw = 0.026, bh = 0.16 + (b % 3) * 0.04;
      const ox = ca * 0.03, oz = sa * 0.03, tilt = 0.055;
      const p0 = [ox - sa * bw, 0, oz + ca * bw];
      const p1 = [ox + sa * bw, 0, oz - ca * bw];
      const p2 = [ox + ca * tilt, bh, oz + sa * tilt];
      verts.push(...p0, ...p1, ...p2);
      norms.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      cols.push(0.16, 0.40, 0.12, 0.16, 0.40, 0.12, 0.36, 0.66, 0.22);
    }
    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const tuftMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.3, side: THREE.DoubleSide });
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uTime * 2.1 + instanceMatrix[3][0] * 0.65 + instanceMatrix[3][2] * 0.55) * 0.05;
         transformed.x += sway * (transformed.y * 4.5);`
      );
    };
    const spots = [];
    for (let k = 0; k < 1650; k++) {
      const x = X0 + 1.1 + rand() * (SX - 2.2), z = Z0 + 1.1 + rand() * (SZ - 2.2);
      if (inPond(x, z) || onPath(x, z) || reachAt(x, z) > 0 || (x < -6.5 && z < -2.2)) continue;
      spots.push([x, z]);
    }
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, spots.length);
    grassInst.receiveShadow = true;
    spots.forEach(([x, z], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      const sc = 0.72 + rand() * 0.78;
      dummy.scale.set(sc, sc * (0.75 + rand() * 0.45), sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
    });
    sim.add(grassInst);
    disposables.push(tuftGeo, tuftMat);

    // Wildflowers (stem + colored blossom head)
    const fSpots = [];
    for (let k = 0; k < 140; k++) {
      const x = X0 + 1.2 + rand() * (SX - 2.4), z = Z0 + 1.2 + rand() * (SZ - 2.4);
      if (inPond(x, z) || onPath(x, z) || reachAt(x, z) > 0 || (x < -6.8 && z < -2.4)) continue;
      fSpots.push([x, z]);
    }
    const stemInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.01, 0.014, 0.14, 5), mat(0x4d9a42), fSpots.length);
    const bloomInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.055, 0), mat(0xffffff, { roughness: 0.65 }), fSpots.length);
    const palette = [0xff7eb6, 0xffd166, 0xffffff, 0xc4b5fd, 0xfda4af];
    fSpots.forEach(([x, z], i) => {
      const h = 0.85 + rand() * 0.55;
      dummy.position.set(x, 0.07 * h, z);
      dummy.rotation.set((rand() - 0.5) * 0.2, rand() * 6, (rand() - 0.5) * 0.2);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      stemInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 0.15 * h, z);
      dummy.scale.set(1.1, 0.65, 1.1);
      dummy.updateMatrix();
      bloomInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(palette[i % palette.length]);
      bloomInst.setColorAt(i, colTmp);
    });
    sim.add(stemInst, bloomInst);
  })();

  // ---------- Detailed Bridge, Pond Props, Benches, Lamp Posts, Flag ----------
  const woodMat = mat(0xffffff, { map: woodTex, roughness: 0.78 });
  const darkWoodMat = mat(0x7c5334, { map: woodTex, roughness: 0.82 });
  const ironMat = mat(0x2d333f, { roughness: 0.42, metalness: 0.72 });

  // Pond wooden bridge: slatted planks, support pilings, handrail posts & double rails
  (() => {
    const bg = new THREE.Group();
    const plankGeo = new THREE.BoxGeometry(1.62, 0.07, 0.24);
    for (let z = 2.55; z <= 10.95; z += 0.29) {
      add(plankGeo, woodMat, 10, 0.21, z, bg);
    }
    // Side beams under deck
    for (const sx of [9.3, 10.7]) add(new THREE.BoxGeometry(0.12, 0.14, 8.6), darkWoodMat, sx, 0.12, 6.75, bg);
    // Railing posts + pilings going down into pond
    for (let z = 2.65; z <= 10.9; z += 1.64) {
      for (const sx of [9.23, 10.77]) {
        add(new THREE.BoxGeometry(0.1, 0.92, 0.1), darkWoodMat, sx, 0.34, z, bg);
        add(new THREE.BoxGeometry(0.14, 0.05, 0.14), mat(0x5c3c24), sx, 0.81, z, bg);
      }
    }
    // Top and mid handrails
    for (const sx of [9.23, 10.77]) {
      add(new THREE.BoxGeometry(0.08, 0.06, 8.55), woodMat, sx, 0.74, 6.75, bg);
      add(new THREE.BoxGeometry(0.05, 0.04, 8.55), darkWoodMat, sx, 0.47, 6.75, bg);
    }
    sim.add(bg);
  })();

  // Bobbing duck, notched lily pads with lotus flowers, natural boulders
  const bobbers = [];
  (() => {
    const duck = new THREE.Group();
    duck.position.set(7.6, 0.12, 8.4);
    const yMat = mat(0xffd43b, { roughness: 0.4 });
    add(new THREE.SphereGeometry(0.21, 20, 14), yMat, 0, 0.02, 0, duck).scale.set(1.22, 0.85, 0.95);
    add(new THREE.SphereGeometry(0.125, 18, 12), yMat, 0.21, 0.21, 0, duck);
    const beak = add(new THREE.ConeGeometry(0.048, 0.12, 12), mat(0xff7b29, { roughness: 0.45 }), 0.34, 0.19, 0, duck);
    beak.rotation.z = -Math.PI / 2;
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.02, 8, 8), mat(0x111111, { roughness: 0.1 }), 0.28, 0.24, s * 0.08, duck);
    const dTail = add(new THREE.ConeGeometry(0.06, 0.14, 8), yMat, -0.24, 0.08, 0, duck);
    dTail.rotation.z = 0.85;
    sim.add(duck);
    bobbers.push({ obj: duck, baseY: 0.12, phase: 0 });

    // Notched lily pads + pink lotus blooms
    const padShape = new THREE.Shape();
    padShape.moveTo(0, 0);
    padShape.absarc(0, 0, 0.34, 0.28, Math.PI * 2 - 0.28, false);
    padShape.closePath();
    const padGeo = new THREE.ExtrudeGeometry(padShape, { depth: 0.022, bevelEnabled: false });
    padGeo.rotateX(-Math.PI / 2);
    const padMat = mat(0x3ca347, { roughness: 0.65 });
    const lotusMat = mat(0xfda4af, { roughness: 0.5 });
    [[12.6, 4.6, true], [7.4, 4.6, false], [13.0, 9.8, true], [7.2, 6.4, false], [11.6, 9.2, false]].forEach(([lx, lz, hasFlower], i) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.055, lz);
      lg.rotation.y = i * 1.4;
      const p = new THREE.Mesh(padGeo, padMat);
      p.receiveShadow = true;
      lg.add(p);
      if (hasFlower) {
        for (let k = 0; k < 6; k++) {
          const pet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), lotusMat);
          const a = (k / 6) * Math.PI * 2;
          pet.position.set(Math.cos(a) * 0.06, 0.05, Math.sin(a) * 0.06);
          pet.scale.set(1.2, 0.55, 0.7);
          pet.rotation.y = -a;
          lg.add(pet);
        }
        const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xfde047));
        ctr.position.y = 0.06;
        lg.add(ctr);
      }
      sim.add(lg);
      bobbers.push({ obj: lg, baseY: 0.055, phase: i * 1.1 });
    });

    // Natural faceted shoreline boulders
    const rockGeo = displaceGeo(new THREE.DodecahedronGeometry(0.45, 1), 0.18);
    disposables.push(rockGeo);
    ROCKS.forEach(([rx, rz], i) => {
      const r = add(rockGeo, mat(0x8c939e, { roughness: 0.92 }), rx, 0.04, rz);
      r.scale.set(0.95 + (i % 3) * 0.18, 0.65 + (i % 2) * 0.15, 0.85 + ((i + 1) % 3) * 0.15);
      r.rotation.set(i, i * 1.7, i * 0.5);
    });
  })();

  // Detailed park benches (slatted seat & backrest + cast-iron legs & armrests)
  for (const [bx, bz, rot] of BENCHES) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    if (rot) bg.rotation.y = Math.PI / 2;
    for (const dz of [-0.14, 0, 0.14]) add(new THREE.BoxGeometry(1.52, 0.045, 0.11), woodMat, 0, 0.42, dz, bg);
    for (const [dy, dz] of [[0.64, -0.22], [0.80, -0.25]]) {
      const sl = add(new THREE.BoxGeometry(1.52, 0.11, 0.04), woodMat, 0, dy, dz, bg);
      sl.rotation.x = -0.18;
    }
    for (const sx of [-0.62, 0.62]) {
      add(new THREE.BoxGeometry(0.06, 0.42, 0.44), ironMat, sx, 0.21, 0, bg);
      const backBar = add(new THREE.BoxGeometry(0.05, 0.52, 0.05), ironMat, sx, 0.64, -0.22, bg);
      backBar.rotation.x = -0.18;
      add(new THREE.BoxGeometry(0.06, 0.04, 0.46), ironMat, sx, 0.56, -0.02, bg);
    }
    sim.add(bg);
  }

  // Campus lamp posts with glowing lanterns, glow sprites & real warm PointLights
  const lampLights = [], lampHalos = [], lampGlassMats = [];
  for (const [lx, lz] of LAMPS) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    add(new THREE.CylinderGeometry(0.11, 0.17, 0.34, 12), ironMat, 0, 0.17, 0, lg);
    add(new THREE.CylinderGeometry(0.048, 0.075, 2.02, 12), ironMat, 0, 1.32, 0, lg);
    add(new THREE.CylinderGeometry(0.12, 0.07, 0.08, 12), ironMat, 0, 2.32, 0, lg);
    const gm = new THREE.MeshStandardMaterial({
      color: 0xfff5d6, emissive: 0xffd27d, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1,
    });
    lampGlassMats.push(gm);
    add(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 8), gm, 0, 2.50, 0, lg).castShadow = false;
    add(new THREE.ConeGeometry(0.22, 0.16, 8), ironMat, 0, 2.71, 0, lg);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite, color: 0xffe4a0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(0, 2.52, 0);
    halo.scale.set(1.25, 1.25, 1);
    lg.add(halo);
    lampHalos.push(halo);
    const pt = new THREE.PointLight(0xffcf82, 0.35, 11, 1.6);
    pt.position.set(0, 2.45, 0);
    lg.add(pt);
    lampLights.push(pt);
    sim.add(lg);
  }

  // Flagpole & vertex-animated waving red flag on the top terrace
  const poleMat = mat(0xd8dee9, { roughness: 0.25, metalness: 0.85 });
  add(new THREE.CylinderGeometry(0.036, 0.052, 2.28, 14), poleMat, 15, 2.04, -10.2);
  add(new THREE.SphereGeometry(0.08, 14, 10), mat(0xf4c430, { roughness: 0.25, metalness: 0.85 }), 15, 3.22, -10.2);
  const flagGeo = new THREE.PlaneGeometry(0.92, 0.54, 16, 6);
  flagGeo.translate(0.46, 0, 0);
  const flagBaseZ = new Float32Array(flagGeo.attributes.position.count);
  const flagMesh = add(flagGeo, mat(0xef4444, { roughness: 0.6, side: THREE.DoubleSide }), 15.02, 2.84, -10.2);

  // ---------- APRL Lab Detailed Props ----------
  // Desks with dual glowing monitors, keyboards, paper stacks, coffee towers, swivel chairs
  const deskLegMat = mat(0x272c36, { roughness: 0.4, metalness: 0.65 });
  const mugMat = mat(0xf5f1e6, { roughness: 0.6 });
  const lidMat = mat(0x27272a, { roughness: 0.5 });
  const sleeveMat = mat(0xb08968, { roughness: 0.9 });
  [-14, -10.3].forEach((dx, idxDesk) => {
    const dg = new THREE.Group();
    dg.position.set(dx, 0, -10.2);
    // Tabletop + steel legs
    add(new THREE.BoxGeometry(2.4, 0.07, 1.0), woodMat, 0, 0.69, 0, dg);
    for (const lx of [-1.1, 1.1]) for (const lz of [-0.42, 0.42]) {
      add(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 8), deskLegMat, lx, 0.34, lz, dg);
    }
    // Dual monitors with glowing screens
    const monConfigs = idxDesk === 0 ? [[-0.25, screenOverleaf, 0.14], [0.46, screenCuda, -0.18]] : [[-0.28, screenCuda, 0.14], [0.44, screenOverleaf, -0.16]];
    for (const [mx, tex, ry] of monConfigs) {
      const mg = new THREE.Group();
      mg.position.set(mx, 0.72, -0.25);
      mg.rotation.y = ry;
      add(new THREE.BoxGeometry(0.66, 0.41, 0.035), mat(0x1e222b, { roughness: 0.45, metalness: 0.4 }), 0, 0.31, 0, mg);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 0.36), new THREE.MeshStandardMaterial({
        map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.25,
      }));
      scr.position.set(0, 0.31, 0.02);
      mg.add(scr);
      add(new THREE.BoxGeometry(0.06, 0.14, 0.05), deskLegMat, 0, 0.07, -0.02, mg);
      add(new THREE.BoxGeometry(0.24, 0.018, 0.16), deskLegMat, 0, 0.01, 0, mg);
      dg.add(mg);
    }
    // Keyboard & mouse
    add(new THREE.BoxGeometry(0.38, 0.02, 0.14), mat(0x232730, { roughness: 0.5 }), 0.05, 0.735, 0.16, dg);
    add(new THREE.BoxGeometry(0.065, 0.024, 0.1), mat(0x232730, { roughness: 0.4 }), 0.35, 0.735, 0.16, dg);
    // Paper stacks
    for (let s = 0; s < 5; s++) {
      const sheet = add(new THREE.BoxGeometry(0.32, 0.095, 0.26), mat(0xf8fafc, { roughness: 0.92 }), -0.82 + (s % 2) * 0.02, 0.77 + s * 0.095, 0.16, dg);
      sheet.rotation.y = (s - 2) * 0.08;
    }
    for (let s = 0; s < 3; s++) {
      const sheet = add(new THREE.BoxGeometry(0.28, 0.095, 0.23), mat(0xf1f5f9, { roughness: 0.92 }), 0.8 + (s % 2) * 0.02, 0.77 + s * 0.095, 0.2, dg);
      sheet.rotation.y = -0.12 + s * 0.1;
    }
    // Towering takeout coffee cups with sleeves & lids
    for (let k = 0; k < 4; k++) {
      const cy = 0.72 + k * 0.125;
      add(new THREE.CylinderGeometry(0.048, 0.036, 0.115, 12), mugMat, 0.42, cy + 0.058, 0.32, dg);
      add(new THREE.CylinderGeometry(0.045, 0.041, 0.045, 12), sleeveMat, 0.42, cy + 0.058, 0.32, dg);
      add(new THREE.CylinderGeometry(0.051, 0.051, 0.016, 12), lidMat, 0.42, cy + 0.12, 0.32, dg);
    }
    // Swivel office chair pushed slightly back
    const ch = new THREE.Group();
    ch.position.set(0.05, 0, 0.85);
    ch.rotation.y = idxDesk === 0 ? 0.25 : -0.35;
    add(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), mat(0x282d38), 0, 0.44, 0, ch);
    add(new THREE.BoxGeometry(0.42, 0.46, 0.06), mat(0x282d38), 0, 0.70, 0.21, ch);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), deskLegMat, 0, 0.22, 0, ch);
    add(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 5), deskLegMat, 0, 0.04, 0, ch);
    dg.add(ch);
    sim.add(dg);
  });

  // Lab storage rack stocked with GPU box, LiDAR unit, batteries & toolboxes
  (() => {
    const sg = new THREE.Group();
    sg.position.set(-15.4, 0, -7.4);
    for (const sx of [-0.27, 0.27]) for (const sz of [-1.15, 1.15]) {
      add(new THREE.BoxGeometry(0.04, 1.56, 0.04), deskLegMat, sx, 0.78, sz, sg);
    }
    for (const sy of [0.12, 0.62, 1.10, 1.54]) {
      add(new THREE.BoxGeometry(0.58, 0.04, 2.38), mat(0x8892a4, { roughness: 0.5, metalness: 0.35 }), 0, sy, 0, sg);
    }
    // Props on shelves: NVIDIA-green GPU box, red toolbox, battery packs, spare LiDAR puck
    add(new THREE.BoxGeometry(0.36, 0.26, 0.48), mat(0x76b900, { roughness: 0.45 }), 0, 1.25, -0.6, sg);
    add(new THREE.BoxGeometry(0.34, 0.22, 0.52), mat(0xdc2626, { roughness: 0.45 }), 0, 0.75, 0.55, sg);
    add(new THREE.BoxGeometry(0.32, 0.28, 0.45), mat(0xd97706, { roughness: 0.8 }), 0, 0.28, -0.5, sg);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 16), mat(0x1f2937, { roughness: 0.3, metalness: 0.6 }), 0.04, 1.19, 0.35, sg);
    add(new THREE.BoxGeometry(0.22, 0.16, 0.32), mat(0x2563eb, { roughness: 0.5 }), 0, 0.72, -0.35, sg);
    sim.add(sg);
  })();

  // Whiteboard marker tray & colorful markers
  add(new THREE.BoxGeometry(2.6, 0.045, 0.12), mat(0x9ca3af, { roughness: 0.35, metalness: 0.6 }), -12, 0.55, -11.14);
  for (const [mx, col] of [[-12.6, 0xdc2626], [-12.3, 0x2563eb], [-11.9, 0x111827]]) {
    const mk = add(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 8), mat(col), mx, 0.585, -11.12);
    mk.rotation.z = Math.PI / 2;
  }

  // Striped traffic cones at APRL doorway
  for (const cx of [-12.95, -11.05]) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, -4.45);
    add(new THREE.BoxGeometry(0.36, 0.04, 0.36), mat(0x27272a), 0, 0.02, 0, cg);
    add(new THREE.ConeGeometry(0.15, 0.50, 18), mat(0xf97316, { roughness: 0.45 }), 0, 0.28, 0, cg);
    add(new THREE.CylinderGeometry(0.068, 0.096, 0.10, 18), mat(0xf8fafc, { roughness: 0.3, emissive: 0x333333 }), 0, 0.32, 0, cg);
    sim.add(cg);
  }

  // Arched sculpted tombstones (ExtrudeGeometry + engraved face)
  (() => {
    const gw = 0.72, gh = 0.88, gd = 0.16;
    const tShape = new THREE.Shape();
    tShape.moveTo(-gw / 2, 0);
    tShape.lineTo(gw / 2, 0);
    tShape.lineTo(gw / 2, gh - gw / 2);
    tShape.absarc(0, gh - gw / 2, gw / 2, 0, Math.PI, false);
    tShape.closePath();
    const tGeo = new THREE.ExtrudeGeometry(tShape, { depth: gd, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 });
    tGeo.translate(0, 0, -gd / 2);
    const baseStone = mat(0x7d8490, { roughness: 0.92 });
    const bodyStone = mat(0x949ba7, { roughness: 0.9 });
    for (const [gx, gz, text] of GRAVES) {
      const gg = new THREE.Group();
      gg.position.set(gx, 0, gz);
      add(new THREE.BoxGeometry(0.88, 0.11, 0.32), baseStone, 0, 0.055, 0, gg);
      add(tGeo, bodyStone, 0, 0.09, 0, gg);
      const faceTex = textTex({ text, style: 'stone' }, 0.62 / 0.72);
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.70), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.85 }));
      plaque.position.set(0, 0.47, gd / 2 + 0.022);
      gg.add(plaque);
      sim.add(gg);
    }
  })();

  // Twisted dead tree in the lab yard
  (() => {
    const dg = new THREE.Group();
    dg.position.set(-9.6, 0, -2.3);
    const deadMat = mat(0x4f4038, { roughness: 0.95 });
    add(new THREE.CylinderGeometry(0.085, 0.17, 1.9, 9), deadMat, 0, 0.95, 0, dg);
    for (const [h, az, ay, len] of [[1.25, 0.82, 0.3, 0.95], [1.55, -0.92, 1.8, 0.88], [1.82, 0.42, 3.6, 0.76], [1.08, -0.52, 5.0, 0.68], [1.65, 0.68, 4.4, 0.62]]) {
      const br = add(new THREE.CylinderGeometry(0.025, 0.06, len, 7), deadMat, 0, h + len * 0.3, 0, dg);
      br.rotation.set(0, ay, az);
      const twig = add(new THREE.CylinderGeometry(0.012, 0.025, len * 0.5, 5), deadMat, 0, len * 0.45, 0, br);
      twig.rotation.z = -az * 0.7;
    }
    sim.add(dg);
  })();

  // Neon sign glow point light + indoor APRL lab LED bar lights so the lab stays well-lit inside
  const neonLight = new THREE.PointLight(0xff2d55, 2.2, 8, 1.8);
  neonLight.position.set(-12, 1.4, -4.3);
  sim.add(neonLight);

  const labBarHousing = mat(0x2b303b, { roughness: 0.4, metalness: 0.65 });
  const labTubeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff, emissive: 0xdbeafe, emissiveIntensity: 2.2, roughness: 0.2,
  });
  // Sleek wall-top fluorescent LED bars along back & side walls of the lab
  for (const [fx, fy, fz, fw, fd] of [
    [-12, 1.66, -11.21, 5.2, 0.12],
    [-15.72, 1.66, -8.2, 0.12, 4.4],
    [-8.28, 1.66, -8.2, 0.12, 4.4],
  ]) {
    add(new THREE.BoxGeometry(fw, 0.07, fd), labBarHousing, fx, fy + 0.03, fz).castShadow = false;
    add(new THREE.BoxGeometry(fw > fd ? fw - 0.18 : 0.06, 0.045, fd > fw ? fd - 0.18 : 0.06), labTubeMat, fx, fy - 0.015, fz).castShadow = false;
  }
  const labMainLight = new THREE.PointLight(0xe8f1ff, 6.0, 15, 1.35);
  labMainLight.position.set(-12, 2.45, -7.8);
  sim.add(labMainLight);
  const labDeskLight = new THREE.PointLight(0xfff4e0, 4.5, 11, 1.4);
  labDeskLight.position.set(-12, 1.9, -10.25);
  sim.add(labDeskLight);

  // Cheerful APRL logo mounted in a neat frame right next to the grim neon sign
  new THREE.TextureLoader().load(new URL('media/easter/aprl-logo.png', import.meta.url).href, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    disposables.push(tex);
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 1.08),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, roughness: 0.55 })
    );
    logo.position.set(-10.35, 1.22, -4.84);
    sim.add(logo);
  }, undefined, () => {});

  // ---------- Dalgu (DGIST's otter): sculpted standing model ~1.3 m tall ----------
  function makeDalgu(gold = false) {
    const g = new THREE.Group();
    const GOLD = new THREE.MeshStandardMaterial({ color: 0xf4c430, metalness: 0.82, roughness: 0.2, emissive: 0x5c3d00, emissiveIntensity: 0.16 });
    const DARKGOLD = new THREE.MeshStandardMaterial({ color: 0x7c5a12, metalness: 0.75, roughness: 0.32 });
    const p = c => (gold ? (c === 0x1a1a1a || c === 0x2e4a7a ? DARKGOLD : GOLD) : mat(c, { roughness: c === 0x1a1a1a ? 0.15 : 0.62 }));
    const S = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => {
      const o = add(new THREE.SphereGeometry(r, 24, 16), p(c), x, y, z, parent);
      o.scale.set(sx, sy, sz);
      return o;
    };
    const CAP = (r, len, c, x, y, z, rx = 0, rz = 0, parent = g) => {
      const o = add(new THREE.CapsuleGeometry(r, len, 8, 14), p(c), x, y, z, parent);
      o.rotation.set(rx, 0, rz);
      return o;
    };
    S(0.115, C.dalgu, -0.13, 0.07, 0.07, 1, 0.58, 1.35);
    S(0.115, C.dalgu, 0.13, 0.07, 0.07, 1, 0.58, 1.35);
    S(0.33, C.dalgu, 0, 0.42, 0, 1, 1.15, 0.9);
    S(0.24, C.cream, 0, 0.4, 0.17, 1, 1.15, 0.55);
    const sash = add(new THREE.TorusGeometry(0.305, 0.028, 10, 36), p(0xffffff), 0, 0.42, 0.02, g);
    sash.rotation.set(Math.PI / 2, 0.55, 0);
    CAP(0.085, 0.22, C.dalgu, 0, 0.16, -0.31, 1.12);
    S(0.33, C.dalgu, 0, 0.98, 0, 1.2, 0.95, 1);
    S(0.175, C.cream, 0, 0.9, 0.23, 1.55, 0.95, 0.8);
    S(0.046, 0x1a1a1a, 0, 0.96, 0.375, 1.32, 0.85, 1);
    S(0.052, C.tongue, 0, 0.84, 0.335, 1, 0.8, 0.5);
    for (const s of [-1, 1]) {
      S(0.038, 0x1a1a1a, s * 0.14, 1.04, 0.295);
      if (!gold) S(0.013, 0xffffff, s * 0.152, 1.055, 0.326); // bright eye catchlight!
      S(0.052, C.blush, s * 0.27, 0.92, 0.2, 1, 0.7, 0.3);
      S(0.088, C.dalgu, s * 0.31, 1.2, -0.02);
      S(0.048, C.cream, s * 0.31, 1.2, 0.042, 1, 1, 0.5);
      CAP(0.013, 0.085, 0x2e4a7a, s * 0.04, 1.31, 0, 0, -s * 0.5);
      for (const dy of [0.022, -0.028]) {
        const w = add(new THREE.CapsuleGeometry(0.005, 0.11, 4, 6), p(0x2e4a7a), s * 0.21, 0.9 + dy, 0.305, g);
        w.rotation.z = Math.PI / 2 + s * dy * 4;
      }
    }
    CAP(0.072, 0.16, C.dalgu, -0.27, 0.48, 0.12, 0.6, 0.5);
    const arm = new THREE.Group();
    arm.position.set(0.3, 0.6, 0.05);
    arm.rotation.z = 2.3;
    g.add(arm);
    CAP(0.072, 0.18, C.dalgu, 0, -0.15, 0, 0, 0, arm);
    const fish = new THREE.Group();
    fish.position.set(0.02, -0.36, 0.06);
    arm.add(fish);
    S(0.14, C.fish, 0, 0, 0, 1.32, 0.85, 0.45, fish);
    const tail = add(new THREE.ConeGeometry(0.085, 0.15, 4), p(C.fish), -0.2, 0, 0, fish);
    tail.rotation.z = Math.PI / 2;
    S(0.018, 0x1a1a1a, 0.1, 0.04, 0.06, 1, 1, 1, fish);
    g.userData.fish = fish;
    return g;
  }

  // Pond Dalgu
  const pondDalgu = makeDalgu();
  pondDalgu.scale.setScalar(1.5);
  pondDalgu.rotation.order = 'YXZ';
  pondDalgu.rotation.set(-0.45, -Math.PI / 2, 0);
  pondDalgu.position.set(DALGU_POND.x, -0.32, DALGU_POND.z);
  sim.add(pondDalgu);

  // Classical Pedestal + Golden Dalgu Statue + Bronze Plaque + Uplight + Sparkles
  const pedStone = mat(0xd8d4cc, { roughness: 0.7 });
  const pedTrim = mat(0x9a7b38, { roughness: 0.35, metalness: 0.72 });
  add(new THREE.CylinderGeometry(1.08, 1.16, 0.18, 48), pedStone, STATUE.x, 0.09, STATUE.z);
  add(new THREE.CylinderGeometry(0.95, 0.98, 0.58, 48), pedStone, STATUE.x, 0.44, STATUE.z);
  add(new THREE.CylinderGeometry(1.04, 1.00, 0.12, 48), pedStone, STATUE.x, 0.77, STATUE.z);
  add(new THREE.TorusGeometry(0.97, 0.022, 8, 48), pedTrim, STATUE.x, 0.72, STATUE.z).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.99, 0.022, 8, 48), pedTrim, STATUE.x, 0.19, STATUE.z).rotation.x = Math.PI / 2;

  const plaque = add(
    new THREE.BoxGeometry(1.14, 0.44, 0.04),
    [pedTrim, pedTrim, pedTrim, pedTrim, pedTrim, new THREE.MeshStandardMaterial({ map: textTex({ text: 'DALGU\nGo wherever you want!', style: 'plaque' }, 1.1 / 0.42), roughness: 0.35, metalness: 0.45 })],
    STATUE.x, 0.44, STATUE.z - 0.98
  );
  plaque.castShadow = false;

  const statue = makeDalgu(true);
  statue.scale.setScalar(STATUE.s);
  statue.position.set(STATUE.x, 0.83, STATUE.z);
  sim.add(statue);

  const statueLight = new THREE.PointLight(0xffdd78, 0.8, 7, 1.5);
  statueLight.position.set(STATUE.x, 2.5, STATUE.z - 1.2);
  sim.add(statueLight);

  const sparkles = [];
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xfff5a8 });
  for (let k = 0; k < 18; k++) {
    const sp = add(new THREE.OctahedronGeometry(0.055), sparkleMat, STATUE.x, 1, STATUE.z);
    sp.castShadow = false;
    sparkles.push(sp);
  }

  // ---------- Lab Private Weather: Storm Cloud, Angled Rain, Forked Lightning, Ghost ----------
  const labC = { x: (LAB.x0 + LAB.x1) / 2, z: (LAB.z0 + LAB.z1) / 2 };
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.98, emissive: 0xcbe0ff, emissiveIntensity: 0 });
  const stormPuffs = [];
  for (const [dx, dy, dz, r] of [
    [0, 0.1, 0, 1.9], [-2.2, -0.2, 0.4, 1.5], [2.3, -0.1, -0.3, 1.6], [-1.0, 0.55, -1.2, 1.4],
    [1.2, 0.45, 1.3, 1.3], [-3.6, -0.35, -0.6, 1.15], [3.7, -0.25, 0.8, 1.15], [0.2, 0.7, 0.2, 1.35],
  ]) {
    const c = add(canopyGeo, cloudMat, labC.x + dx, 4.95 + dy, labC.z + dz);
    c.scale.set(r * 1.15, r * 0.72, r * 1.05);
    c.castShadow = false;
    stormPuffs.push({ m: c, bx: labC.x + dx, by: 4.95 + dy, bz: labC.z + dz, ph: rand() * 6 });
  }

  const RAIN = 220, rainPos = new Float32Array(RAIN * 6);
  const dropAt = (k, y) => {
    const x = LAB.x0 - 0.8 + Math.random() * (LAB.x1 - LAB.x0 + 1.6);
    const z = LAB.z0 - 0.8 + Math.random() * (LAB.z1 - LAB.z0 + 1.6);
    rainPos.set([x, y, z, x - 0.04, y - 0.28, z + 0.03], k * 6);
  };
  for (let k = 0; k < RAIN; k++) dropAt(k, Math.random() * 4.5);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  sim.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xb6c8e0, transparent: true, opacity: 0.42 })));

  // Forked lightning bolt (main stem + 2 branches)
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18 * 2 * 3), 3));
  const bolt = new THREE.LineSegments(boltGeo, new THREE.LineBasicMaterial({ color: 0xfef9c3 }));
  bolt.visible = false;
  sim.add(bolt);
  const boltLight = new THREE.PointLight(0xdbeafe, 0, 32);
  boltLight.position.set(labC.x, 4.2, labC.z);
  sim.add(boltLight);

  // Draped wavy-hem glowing ghost
  const ghost = new THREE.Group();
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5ff, transparent: true, opacity: 0.76, emissive: 0xbcd3ff, emissiveIntensity: 0.42, roughness: 0.4,
  });
  const ghostBodyGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.56, 20, 4, true);
  const gbp = ghostBodyGeo.attributes.position;
  for (let i = 0; i < gbp.count; i++) {
    if (gbp.getY(i) < -0.22) {
      const a = Math.atan2(gbp.getZ(i), gbp.getX(i));
      gbp.setY(i, gbp.getY(i) + Math.sin(a * 6) * 0.06);
    }
  }
  ghostBodyGeo.computeVertexNormals();
  add(new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat, 0, 0.2, 0, ghost).castShadow = false;
  add(ghostBodyGeo, ghostMat, 0, -0.08, 0, ghost).castShadow = false;
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.042, 10, 8), mat(0x0f172a, { roughness: 0.1 }), s * 0.088, 0.16, 0.22, ghost);
  add(new THREE.SphereGeometry(0.052, 10, 8), mat(0x0f172a), 0, 0.02, 0.24, ghost).scale.set(0.75, 1.35, 0.5);
  const ghostGlow = new THREE.PointLight(0x93c5fd, 0.5, 4.5);
  ghost.add(ghostGlow);
  sim.add(ghost);

  // ---------- Lab Robots: Spot, Go2, RB-Y1 (Real MuJoCo Menagerie Meshes) ----------
  const bots = Object.keys(ROBOTS).map(name => ({
    name, ...ROBOTS[name], hit: CYLS.find(c => c.robot === name), mesh: null, ring: null,
    heading: Math.random() * Math.PI * 2, target: null, wait: Math.random() * 2,
  }));
  const loadRobot = bot => fetch(new URL(`media/easter/robots/${bot.name}.bin`, import.meta.url))
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then(buf => {
      const [nV, nT, flags] = new Uint32Array(buf, 0, 3);
      let o = 12;
      const posArr = new Float32Array(buf, o, nV * 3); o += nV * 12;
      const rgb = new Uint8Array(buf, o, nV * 3); o += Math.ceil(nV * 3 / 4) * 4;
      const idxArr = flags & 1 ? new Uint16Array(buf, o, nT * 3) : new Uint32Array(buf, o, nT * 3);
      const col = new Float32Array(nV * 3);
      for (let k = 0; k < col.length; k++) {
        const c = rgb[k] / 255;
        col[k] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      geo.computeVertexNormals();
      const rg = new THREE.Group();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.38, metalness: 0.28, envMapIntensity: 1.15,
      }));
      m.castShadow = m.receiveShadow = true;
      rg.add(m);
      // Subtle glowing floor autonomy ring under each wandering robot
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(bot.r * 0.85, bot.r * 0.98, 28),
        new THREE.MeshBasicMaterial({ color: bot.accent, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.018;
      rg.add(ring);
      rg.position.set(bot.hit.x, 0, bot.hit.z);
      rg.rotation.y = bot.heading;
      sim.add(rg);
      bot.mesh = m;
      bot.group = rg;
      bot.ring = ring;
      disposables.push(geo);
    })
    .catch(() => {});
  bots.forEach(loadRobot);

  const botBlocked = (bot, x, z) => Math.hypot(x - pos.x, z - pos.z) < bot.r + 0.35
    || bots.some(o => o !== bot && Math.hypot(x - o.hit.x, z - o.hit.z) < bot.r + o.r + 0.12);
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
          b.heading += Math.sign(turn) * Math.min(Math.abs(turn), dt * 2.4);
          if (Math.abs(turn) < 0.5) {
            const step = Math.min(d, b.speed * dt);
            const nx = b.hit.x + Math.sin(b.heading) * step, nz = b.hit.z + Math.cos(b.heading) * step;
            if (botBlocked(b, nx, nz)) { b.target = null; b.wait = 0.5 + Math.random(); }
            else { b.hit.x = nx; b.hit.z = nz; }
          }
        }
      }
      if (!b.group) continue;
      const walking = b.target && b.wait <= 0;
      b.group.position.set(b.hit.x, 0, b.hit.z);
      b.group.rotation.y = b.heading;
      b.mesh.position.y = walking && b.name !== 'rby1' ? Math.abs(Math.sin(t * 9.5)) * 0.016 : 0;
      b.mesh.rotation.z = walking && b.name !== 'rby1' ? Math.sin(t * 9.5) * 0.032 : 0;
      if (b.ring) b.ring.material.opacity = walking ? 0.48 + Math.sin(t * 5) * 0.14 : 0.22;
    }
  }

  // ---------- Character: Chibi Bokeon + Detailed Mapping Backpack & Spinning LiDAR ----------
  const HAIR = mat(0x231b1c, { roughness: 0.55 });
  const SKIN = mat(0xefc0ad, { roughness: 0.72 });
  const KNIT = mat(0xffffff, { map: knitTex, roughness: 0.92 });
  const KNIT_RIB = mat(0xb69989, { roughness: 0.94 });
  const PANTS = mat(0x282b33, { roughness: 0.86 });
  const SHOE = mat(0xf6f7f9, { roughness: 0.5 });
  const SOLE = mat(0xd8dde4, { roughness: 0.85 });
  const PACK = mat(0x323845, { roughness: 0.62, metalness: 0.15 });
  const METAL = mat(0xa8b3c2, { roughness: 0.28, metalness: 0.82 });

  const me = new THREE.Group();
  me.rotation.order = 'YXZ';
  const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); me.add(p); return p; };
  const legL = pivot(-0.095, 0.4), legR = pivot(0.095, 0.4), armL = pivot(-0.245, 0.8), armR = pivot(0.245, 0.8);
  for (const leg of [legL, legR]) {
    add(new THREE.CapsuleGeometry(0.075, 0.18, 8, 14), PANTS, 0, -0.17, 0, leg);
    add(new THREE.SphereGeometry(0.088, 16, 10), SHOE, 0, -0.335, 0.03, leg).scale.set(1, 0.55, 1.45);
    add(new THREE.BoxGeometry(0.16, 0.03, 0.25), SOLE, 0, -0.37, 0.03, leg);
  }
  for (const arm of [armL, armR]) {
    add(new THREE.CapsuleGeometry(0.062, 0.18, 8, 14), KNIT, 0, -0.13, 0, arm);
    add(new THREE.CylinderGeometry(0.064, 0.064, 0.04, 12), KNIT_RIB, 0, -0.22, 0, arm);
    add(new THREE.SphereGeometry(0.062, 14, 10), SKIN, 0, -0.275, 0, arm);
  }
  // Knit sweater torso + ribbed crewneck collar + hem
  add(new THREE.CapsuleGeometry(0.195, 0.16, 10, 18), KNIT, 0, 0.62, 0, me);
  add(new THREE.TorusGeometry(0.115, 0.026, 8, 22), KNIT_RIB, 0, 0.84, 0, me).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.065, 0.075, 0.11, 14), SKIN, 0, 0.88, 0, me);

  // Head + layered dark bowl-fringe hair (matching profile.jpg)
  const head = new THREE.Group();
  head.position.set(0, 1.13, 0);
  me.add(head);
  add(new THREE.SphereGeometry(0.295, 32, 22), SKIN, 0, 0, 0, head);
  const hairBack = add(new THREE.SphereGeometry(0.316, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.64), HAIR, 0, 0.015, -0.012, head);
  hairBack.rotation.x = -0.48;
  // Layered textured fringe tufts
  for (const [fx, fy, fz, sx, sy, rz] of [
    [0, 0.15, 0.185, 1.38, 0.48, 0],
    [-0.14, 0.13, 0.17, 0.72, 0.45, 0.26],
    [0.14, 0.13, 0.17, 0.72, 0.45, -0.26],
    [-0.22, 0.05, 0.11, 0.45, 0.58, 0.18],
    [0.22, 0.05, 0.11, 0.45, 0.58, -0.18],
  ]) {
    const f = add(new THREE.SphereGeometry(0.16, 18, 12), HAIR, fx, fy, fz, head);
    f.scale.set(sx, sy, 0.55);
    f.rotation.z = rz;
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.098, -0.035, 0.272);
    add(new THREE.SphereGeometry(0.035, 14, 10), mat(0x161212, { roughness: 0.12 }), 0, 0, 0, eg);
    add(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.01, 0.012, 0.03, eg).castShadow = false;
    head.add(eg);
    eyes.push(eg);
    add(new THREE.SphereGeometry(0.048, 12, 8), mat(0xf49d9d, { roughness: 0.85 }), s * 0.165, -0.10, 0.242, head).scale.z = 0.28;
    // Ears
    add(new THREE.SphereGeometry(0.05, 10, 8), SKIN, s * 0.285, -0.04, -0.01, head).scale.set(0.55, 1, 0.85);
    // Backpack straps
    add(new THREE.BoxGeometry(0.042, 0.34, 0.035), PACK, s * 0.105, 0.68, 0.185, me);
  }
  add(new THREE.BoxGeometry(0.24, 0.032, 0.03), mat(0x1f242d), 0, 0.68, 0.195, me); // chest buckle

  // Detailed SLAM mapping backpack + status LED + mast + stereo camera + spinning 32ch LiDAR puck
  add(new THREE.BoxGeometry(0.36, 0.42, 0.18), PACK, 0, 0.68, -0.26, me);
  add(new THREE.BoxGeometry(0.30, 0.16, 0.05), mat(0x464e5e, { roughness: 0.5 }), 0, 0.58, -0.36, me); // battery bay
  const packLed = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  add(new THREE.SphereGeometry(0.018, 8, 8), packLed, 0.11, 0.82, -0.355, me).castShadow = false;
  add(new THREE.CylinderGeometry(0.022, 0.024, 1.02, 12), METAL, 0, 1.38, -0.30, me); // aluminum mast
  // Stereo RGB camera bar
  add(new THREE.BoxGeometry(0.20, 0.075, 0.13), PACK, 0, 1.84, -0.30, me);
  for (const lx of [-0.055, 0.055]) {
    const lens = add(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 14), mat(0x0ea5e9, { roughness: 0.1, metalness: 0.8 }), lx, 1.84, -0.23, me);
    lens.rotation.x = Math.PI / 2;
  }
  // Spinning Ouster/VLP-style LiDAR puck
  const puck = new THREE.Group();
  puck.position.set(0, 1.95, -0.30);
  me.add(puck);
  add(new THREE.CylinderGeometry(0.078, 0.078, 0.028, 24), METAL, 0, -0.042, 0, puck);
  add(new THREE.CylinderGeometry(0.076, 0.076, 0.06, 24), mat(0x11151d, { roughness: 0.15, metalness: 0.65 }), 0, 0.002, 0, puck);
  add(new THREE.CylinderGeometry(0.078, 0.078, 0.026, 24), METAL, 0, 0.046, 0, puck);
  add(new THREE.BoxGeometry(0.032, 0.042, 0.022), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, 0.002, 0.074, puck).castShadow = false;
  sim.add(me);

  // Footstep dust puff pool (when running / landing)
  const DUST_N = 28;
  const dustPool = [];
  const dustGeo = new THREE.SphereGeometry(0.08, 8, 6);
  for (let i = 0; i < DUST_N; i++) {
    const dm = new THREE.MeshBasicMaterial({ color: 0xf1ece1, transparent: true, opacity: 0, depthWrite: false });
    const d = new THREE.Mesh(dustGeo, dm);
    d.visible = false;
    sim.add(d);
    dustPool.push({ m: d, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let dustCur = 0;
  const emitDust = (x, y, z, count = 2) => {
    for (let k = 0; k < count; k++) {
      const p = dustPool[dustCur++ % DUST_N];
      p.m.position.set(x + (Math.random() - 0.5) * 0.22, y + 0.06, z + (Math.random() - 0.5) * 0.22);
      p.m.scale.setScalar(0.65 + Math.random() * 0.5);
      p.vx = (Math.random() - 0.5) * 0.6;
      p.vy = 0.45 + Math.random() * 0.45;
      p.vz = (Math.random() - 0.5) * 0.6;
      p.life = 0.45;
      p.m.visible = true;
    }
  };

  // ---------- Live 3D LiDAR Points + Active Laser Beam Fan ----------
  const sweep = new Float32Array(CH * AZ * 3).fill(-1000);
  const sweepCol = new Float32Array(CH * AZ * 3);
  const scanGeo = new THREE.BufferGeometry();
  scanGeo.setAttribute('position', new THREE.BufferAttribute(sweep, 3));
  scanGeo.setAttribute('color', new THREE.BufferAttribute(sweepCol, 3));
  const scanPts = new THREE.Points(scanGeo, new THREE.PointsMaterial({
    size: 0.072, vertexColors: true, map: pointSprite, transparent: true, opacity: 0.84, alphaTest: 0.08, depthWrite: false,
  }));
  scanPts.frustumCulled = false;
  sim.add(scanPts);

  // Subtle glowing laser rays shooting from the spinning puck to the latest active column
  const rayLinesPos = new Float32Array(CH * 6);
  const rayLinesGeo = new THREE.BufferGeometry();
  rayLinesGeo.setAttribute('position', new THREE.BufferAttribute(rayLinesPos, 3));
  const rayLines = new THREE.LineSegments(rayLinesGeo, new THREE.LineBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  rayLines.frustumCulled = false;
  sim.add(rayLines);
  let showRays = true;

  const simCam = new THREE.PerspectiveCamera(60, 1, 0.1, 160);

  // ---------- RViz / Foxglove-Style Interactive SLAM Map Scene (Inset) ----------
  const map = new THREE.Scene();
  map.background = new THREE.Color(0x090d16);

  // Subtle 2m reference grid + origin RGB coordinate axes
  const grid = new THREE.GridHelper(44, 22, 0x1e293b, 0x131c2e);
  grid.position.y = -0.02;
  map.add(grid);
  const axes = new THREE.AxesHelper(2.2);
  axes.position.y = 0.03;
  map.add(axes);

  const MAX = 500000;
  const mapPos = new Float32Array(MAX * 3);
  const mapCol = new Float32Array(MAX * 3);
  const mapMeta = new Float32Array(MAX * 2); // [y, dist] stored so colormap switching recolors instantly!
  const mapGeo = new THREE.BufferGeometry();
  mapGeo.setAttribute('position', new THREE.BufferAttribute(mapPos, 3));
  mapGeo.setAttribute('color', new THREE.BufferAttribute(mapCol, 3));
  mapGeo.setDrawRange(0, 0);
  const mapPts = new THREE.Points(mapGeo, new THREE.PointsMaterial({
    size: 0.12, vertexColors: true, map: pointSprite, transparent: true, alphaTest: 0.08, depthWrite: false,
  }));
  mapPts.frustumCulled = false;
  map.add(mapPts);

  // Highlight live scan ring inside SLAM map in crisp bright cyan-white
  const mapLivePts = new THREE.Points(scanGeo, new THREE.PointsMaterial({
    size: 0.14, color: 0xe0f2fe, map: pointSprite, transparent: true, opacity: 0.65, alphaTest: 0.1, depthWrite: false,
  }));
  mapLivePts.frustumCulled = false;
  map.add(mapLivePts);

  // Thick WebGL trajectory ribbon (triangle strip mesh, since WebGL ignores Line linewidth > 1)
  const MAX_TRAJ = 20000, TRAJ_HALF_W = 0.15;
  const trajPos = new Float32Array(MAX_TRAJ * 2 * 3);
  const trajIdx = new Uint32Array((MAX_TRAJ - 1) * 6);
  for (let i = 0; i < MAX_TRAJ - 1; i++) {
    const v = i * 2, o = i * 6;
    trajIdx[o] = v; trajIdx[o + 1] = v + 1; trajIdx[o + 2] = v + 2;
    trajIdx[o + 3] = v + 2; trajIdx[o + 4] = v + 1; trajIdx[o + 5] = v + 3;
  }
  const trajGeo = new THREE.BufferGeometry();
  trajGeo.setAttribute('position', new THREE.BufferAttribute(trajPos, 3));
  trajGeo.setIndex(new THREE.BufferAttribute(trajIdx, 1));
  trajGeo.setDrawRange(0, 0);
  const traj = new THREE.Mesh(trajGeo, new THREE.MeshBasicMaterial({ color: 0xff8c2a, side: THREE.DoubleSide }));
  traj.frustumCulled = false;
  traj.renderOrder = 2;
  map.add(traj);
  disposables.push(trajGeo);

  // Crisp pose marker (directional arrow + subtle glowing ring)
  const markerG = new THREE.Group();
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  marker.rotation.x = Math.PI / 2;
  markerG.add(marker);
  const mRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  mRing.rotation.x = -Math.PI / 2;
  mRing.position.y = -0.35;
  markerG.add(mRing);
  map.add(markerG);

  const mapCam = new THREE.PerspectiveCamera(45, 1, 0.1, 220);
  const MAP_MODES = ['Orbit', 'Follow', 'Top'];
  let mapCamMode = 2; // default: Top-down
  let mapYaw = 0.55, mapPitch = 0.78, mapDist = 34, mapManual = false;

  // ---------- Color Modes ----------
  const COLOR_MODES = [
    { name: 'Turbo', fn: (y) => turbo(0.06 + y / 3.6) },
    { name: 'Cyber', fn: (y) => cyberColor(y / 3.2) },
    { name: 'Heat',  fn: (y, r) => thermalColor(1 - r / 24) },
  ];
  let colorIdx = 0;
  const recolorMap = () => {
    const fn = COLOR_MODES[colorIdx].fn;
    for (let i = 0; i < nPts; i++) {
      mapCol.set(fn(mapMeta[i * 2], mapMeta[i * 2 + 1]), i * 3);
    }
    mapGeo.attributes.color.needsUpdate = true;
  };

  // ---------- Simulation State ----------
  const pos = { x: -3.6, z: 1 }, voxels = new Set(), sensor = new THREE.Vector3();
  let heading = Math.PI, camYaw = Math.PI, camPitch = 0, camZoom = 1.0, lean = 0, feet = 0, vy = 0, phase = 0;
  let nPts = 0, nTraj = 0, turns = 0, dist = 0, azCursor = 0;
  let lastT = performance.now(), lastTraj = { x: NaN, z: NaN }, mood = 0, nextBolt = 2.5, boltT = 0;
  let camMode = 2; // 0: 3rd-person, 1: 1st-person, 2: Wide cinematic (default)
  const CAM_LABELS = ['Cam: 3rd', 'Cam: 1st', 'Cam: Wide'];
  let wasAir = false, stepDustTimer = 0, blinkTimer = 2.8, blinkT = 0;
  let fpsFrames = 0, fpsAcc = 0;

  // Smoothed time-of-day current colors (initialized to default timeIdx)
  const curTop = initTM.top.clone();
  const curMid = initTM.mid.clone();
  const curHor = initTM.horizon.clone();
  const curBot = initTM.bottom.clone();
  const curFog = initTM.fog.clone();
  const curSunPos = new THREE.Vector3(...initTM.sunPos);
  const curSunCol = initTM.sunCol.clone();
  const curHemiSky = initTM.hemiSky.clone();
  const curHemiGnd = initTM.hemiGnd.clone();
  let curFogD = initTM.fogD, curSunInt = initTM.sunInt, curHemiInt = initTM.hemiInt;
  let curLampInt = initTM.lampInt, curStars = initTM.stars, curSunStr = initTM.sunStrength, curExp = initTM.exp;

  const addTraj = () => {
    if (nTraj >= MAX_TRAJ) return;
    const y = feet + 0.16;
    if (nTraj === 0) {
      lastTraj = { x: pos.x, y, z: pos.z };
      nTraj = 1;
      return;
    }
    const dx = pos.x - lastTraj.x, dz = pos.z - lastTraj.z, d = Math.hypot(dx, dz);
    if (d < 0.12) return;
    const px = (-dz / d) * TRAJ_HALF_W, pz = (dx / d) * TRAJ_HALF_W;
    if (nTraj === 1) {
      trajPos.set([lastTraj.x - px, lastTraj.y, lastTraj.z - pz, lastTraj.x + px, lastTraj.y, lastTraj.z + pz], 0);
    }
    trajPos.set([pos.x - px, y, pos.z - pz, pos.x + px, y, pos.z + pz], nTraj * 6);
    nTraj++;
    trajGeo.setDrawRange(0, (nTraj - 1) * 6);
    trajGeo.attributes.position.needsUpdate = true;
    lastTraj = { x: pos.x, y, z: pos.z };
  };

  const resetMap = () => {
    voxels.clear();
    nPts = 0; nTraj = 0; turns = 0; dist = 0;
    lastTraj = { x: NaN, z: NaN };
    sweep.fill(-1000);
    scanGeo.attributes.position.needsUpdate = true;
    mapGeo.setDrawRange(0, 0);
    trajGeo.setDrawRange(0, 0);
    addTraj();
  };

  // ---------- HUD Toolbar & Keyboard Actions ----------
  const handleAction = (act) => {
    if (act === 'close') { close(); return; }
    if (act === 't') {
      timeIdx = (timeIdx + 1) % TIME_MODES.length;
      btnT.innerHTML = `${TIME_MODES[timeIdx].name} <kbd>T</kbd>`;
    } else if (act === 'v') {
      camMode = (camMode + 1) % CAM_LABELS.length;
      btnV.innerHTML = `${CAM_LABELS[camMode]} <kbd>V</kbd>`;
      me.visible = camMode !== 1;
    } else if (act === 'l') {
      showRays = !showRays;
      rayLines.visible = showRays;
      btnL.classList.toggle('active', showRays);
    } else if (act === 'c') {
      colorIdx = (colorIdx + 1) % COLOR_MODES.length;
      btnC.innerHTML = `${COLOR_MODES[colorIdx].name} <kbd>C</kbd>`;
      recolorMap();
    } else if (act === 'm') {
      mapExpanded = !mapExpanded;
      mapExpBtn.textContent = mapExpanded ? '⤡' : '⤢';
      layout();
    } else if (act === 'r') {
      resetMap();
    }
  };
  onActionKey = handleAction;
  ov.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => handleAction(b.dataset.act)));
  mapCamBtn.addEventListener('click', () => {
    mapCamMode = (mapCamMode + 1) % MAP_MODES.length;
    mapManual = false;
    mapCamBtn.textContent = MAP_MODES[mapCamMode];
  });
  mapExpBtn.addEventListener('click', () => handleAction('m'));

  // ---------- Pointer / Wheel / Touch Controls (Main View + Interactive SLAM Map Inset) ----------
  let dragMode = null, dragX = 0, dragY = 0;
  const cv = renderer.domElement;
  const inInsetRect = (cx, cy) => cx >= W - iw - 14 && cx <= W - 14 && cy >= H - ih - 14 && cy <= H - 14;

  cv.addEventListener('pointerdown', e => {
    dragMode = inInsetRect(e.clientX, e.clientY) ? 'map' : 'sim';
    dragX = e.clientX; dragY = e.clientY;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!dragMode) return;
    const dx = e.clientX - dragX, dy = e.clientY - dragY;
    dragX = e.clientX; dragY = e.clientY;
    if (dragMode === 'map') {
      if (mapCamMode === 2) {
        mapCamMode = 0;
        mapCamBtn.textContent = MAP_MODES[0];
        mapPitch = 1.35;
      }
      mapManual = true;
      mapYaw -= dx * 0.008;
      mapPitch = Math.max(0.2, Math.min(1.48, mapPitch + dy * 0.007));
    } else {
      heading -= dx * 0.0055;
      camPitch = Math.max(-0.45, Math.min(0.6, camPitch + dy * 0.004));
    }
  });
  const endDrag = () => { dragMode = null; };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (inInsetRect(e.clientX, e.clientY)) {
      mapDist = Math.max(10, Math.min(62, mapDist + e.deltaY * 0.025));
    } else {
      camZoom = Math.max(0.65, Math.min(1.85, camZoom + e.deltaY * 0.0008));
    }
  }, { passive: false });

  // Virtual touch joystick for mobile
  let joyFwd = 0, joyTurn = 0, joyId = null;
  const joyEl = ov.querySelector('.joy'), knobEl = ov.querySelector('.joy-knob');
  const jumpBtn = ov.querySelector('.jump-btn');
  const updateJoy = (e) => {
    const r = joyEl.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const maxR = r.width * 0.36, d = Math.hypot(dx, dy), cl = Math.min(d, maxR);
    const nx = d > 1 ? dx / d * cl : 0, ny = d > 1 ? dy / d * cl : 0;
    knobEl.style.transform = `translate(${nx}px, ${ny}px)`;
    joyFwd = -ny / maxR;
    joyTurn = -nx / maxR;
  };
  joyEl.addEventListener('pointerdown', e => { joyId = e.pointerId; joyEl.setPointerCapture(joyId); updateJoy(e); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) updateJoy(e); });
  const resetJoy = e => { if (e.pointerId !== joyId) return; joyId = null; joyFwd = joyTurn = 0; knobEl.style.transform = ''; };
  joyEl.addEventListener('pointerup', resetJoy);
  joyEl.addEventListener('pointercancel', resetJoy);
  jumpBtn.addEventListener('pointerdown', () => keys.add(' '));
  jumpBtn.addEventListener('pointerup', () => keys.delete(' '));
  jumpBtn.addEventListener('pointercancel', () => keys.delete(' '));

  // ---------- LiDAR Sweep ----------
  function sweepLidar(dt) {
    puck.getWorldPosition(sensor);
    let steps = Math.min(AZ, Math.round(dt * HZ * AZ));
    let added = false;
    const colorFn = COLOR_MODES[colorIdx].fn;
    let lastA = azCursor;
    while (steps-- > 0) {
      const a = azCursor, h = a / AZ * Math.PI * 2;
      lastA = a;
      for (let c = 0; c < CH; c++) {
        const v = VDIR[c], cvv = Math.cos(v);
        const dx = cvv * Math.sin(h), dy = Math.sin(v), dz = cvv * Math.cos(h);
        const t = castRay(sensor.x, sensor.y, sensor.z, dx, dy, dz), k = (a * CH + c) * 3;
        if (t < 0) { sweep[k + 1] = -1000; continue; }
        const r = t + (Math.random() - 0.5) * 0.025;
        const x = sensor.x + dx * r, y = sensor.y + dy * r, z = sensor.z + dz * r;
        sweep[k] = x; sweep[k + 1] = y; sweep[k + 2] = z;
        const col = colorFn(y, r);
        sweepCol[k] = col[0]; sweepCol[k + 1] = col[1]; sweepCol[k + 2] = col[2];
        const key = (Math.round(x * 10) + 500) * 1e6 + (Math.round(y * 10) + 50) * 1e3 + (Math.round(z * 10) + 500);
        if (nPts >= MAX || voxels.has(key)) continue;
        voxels.add(key);
        mapPos[nPts * 3] = x; mapPos[nPts * 3 + 1] = y; mapPos[nPts * 3 + 2] = z;
        mapCol.set(col, nPts * 3);
        mapMeta[nPts * 2] = y; mapMeta[nPts * 2 + 1] = r;
        nPts++;
        added = true;
      }
      azCursor = (azCursor + 1) % AZ;
      if (!azCursor) turns++;
    }
    // Update active 3D laser beam fan for the latest azimuth column
    if (showRays) {
      for (let c = 0; c < CH; c++) {
        const k = (lastA * CH + c) * 3, o = c * 6;
        if (sweep[k + 1] < -500) {
          rayLinesPos[o] = rayLinesPos[o + 3] = sensor.x;
          rayLinesPos[o + 1] = rayLinesPos[o + 4] = sensor.y;
          rayLinesPos[o + 2] = rayLinesPos[o + 5] = sensor.z;
        } else {
          rayLinesPos[o] = sensor.x; rayLinesPos[o + 1] = sensor.y; rayLinesPos[o + 2] = sensor.z;
          rayLinesPos[o + 3] = sweep[k]; rayLinesPos[o + 4] = sweep[k + 1]; rayLinesPos[o + 5] = sweep[k + 2];
        }
      }
      rayLinesGeo.attributes.position.needsUpdate = true;
    }
    scanGeo.attributes.position.needsUpdate = true;
    scanGeo.attributes.color.needsUpdate = true;
    if (added) {
      mapGeo.setDrawRange(0, nPts);
      mapGeo.attributes.position.needsUpdate = mapGeo.attributes.color.needsUpdate = true;
    }
    statsEl.textContent = `${(nPts / 1000).toFixed(1)}k pts · ${dist.toFixed(0)} m · ${turns} scans`;
  }

  // ---------- Forked Lightning Strike ----------
  function strike() {
    const p = boltGeo.attributes.position.array;
    let x = labC.x + (Math.random() - 0.5) * 5.6, z = labC.z + (Math.random() - 0.5) * 3.8;
    let seg = 0, bx = x, by = 3.2, bz = z;
    // Main trunk (10 segments)
    for (let k = 0; k < 10; k++) {
      const nx = x + (Math.random() - 0.5) * 0.65, ny = 4.7 - (k + 1) * 0.47, nz = z + (Math.random() - 0.5) * 0.65;
      p.set([x, 4.7 - k * 0.47, z, nx, ny, nz], seg++ * 6);
      if (k === 3) { bx = nx; by = ny; bz = nz; }
      x = nx; z = nz;
    }
    // 2 jagged forks branching off mid-bolt
    for (let f = 0; f < 2; f++) {
      let fx = bx, fy = by, fz = bz;
      const dir = f === 0 ? 1 : -1;
      for (let k = 0; k < 4; k++) {
        const nx = fx + dir * (0.25 + Math.random() * 0.35), ny = fy - 0.42, nz = fz + (Math.random() - 0.5) * 0.5;
        p.set([fx, fy, fz, nx, ny, nz], seg++ * 6);
        fx = nx; fy = ny; fz = nz;
      }
    }
    boltGeo.attributes.position.needsUpdate = true;
    bolt.visible = true;
    boltT = 0.2;
    if (mood > 0.25) flashEl.animate([{ opacity: 0.28 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' });
  }

  // Current zone badge helper
  const getZone = (x, z) => {
    if (inLab(x, z)) return ['APRL Lab ⛈', true];
    if (x > 8.8 && x < 11.2 && z > 2.4 && z < 11) return ['Pond Bridge', false];
    if (Math.hypot(x - STATUE.x, z - STATUE.z) < 3.4) return ['Dalgu Plaza', false];
    if (x > 7.5 && z < -3.5) return ['Viewpoint Terrace', false];
    if (Math.hypot(x - DGIST_PLINTH.x, z - DGIST_PLINTH.z) < 4.5) return ['DGIST Monument', false];
    return ['DGIST Park', false];
  };

  // ---------- Main Animation Loop ----------
  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now / 1000;

    // FPS counter
    fpsFrames++; fpsAcc += dt;
    if (fpsAcc >= 0.4) {
      fpsEl.textContent = `${Math.round(fpsFrames / fpsAcc)} fps`;
      fpsFrames = 0; fpsAcc = 0;
    }

    // Movement input (keyboard + mobile joystick)
    let fwd = (keys.has('ArrowUp') || keys.has('w') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('s') ? 1 : 0);
    let turn = (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('d') ? 1 : 0);
    if (Math.abs(joyFwd) > 0.08) fwd = joyFwd;
    if (Math.abs(joyTurn) > 0.08) turn = joyTurn;

    const run = keys.has('Shift') || Math.abs(joyFwd) > 0.85;
    heading += turn * 3.0 * dt;
    const onGround = feet <= groundAt(pos.x, pos.z) + 0.01 && vy <= 0;
    if (keys.has(' ') && onGround) vy = 5.5;

    const speed = (fwd > 0 ? (run ? 9.5 : 6.0) : 3.2) * dt;
    let moved = 0;
    if (Math.abs(fwd) > 0.01) {
      const mx = Math.sin(heading) * fwd, mz = Math.cos(heading) * fwd, ox = pos.x, oz = pos.z;
      const can = (x, z) => reachAt(x, z) - feet <= STEP && !bots.some(b => Math.hypot(x - b.hit.x, z - b.hit.z) < b.r + 0.3);
      if (can(pos.x + mx * speed, pos.z)) pos.x += mx * speed;
      if (can(pos.x, pos.z + mz * speed)) pos.z += mz * speed;
      moved = Math.hypot(pos.x - ox, pos.z - oz);
      dist += moved;
      phase += moved * 5.4 * Math.sign(fwd);
    } else phase *= 0.85;

    // Vertical gravity & stepping
    const g = groundAt(pos.x, pos.z);
    if (vy > 0 || feet > g + 0.01) {
      vy -= 15.2 * dt;
      feet += vy * dt;
      if (feet <= g) { feet = g; vy = 0; }
    } else {
      feet += (g - feet) * Math.min(1, dt * 18);
    }
    const air = feet > g + 0.05;
    if (wasAir && !air) emitDust(pos.x, feet, pos.z, 5);
    wasAir = air;
    if (moved > 0.01 && !air && run) {
      stepDustTimer -= dt;
      if (stepDustTimer <= 0) { emitDust(pos.x, feet, pos.z, 1); stepDustTimer = 0.14; }
    }

    // Animate footstep dust
    for (const p of dustPool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.m.visible = false; continue; }
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.addScalar(dt * 1.4);
      p.m.material.opacity = (p.life / 0.45) * 0.52;
    }

    // Character limb animation + blinking + LiDAR rotation
    const swing = air ? 0.5 : Math.sin(phase) * (moved ? (run ? 1.1 : 0.9) : 0);
    legL.rotation.x = swing; legR.rotation.x = air ? -0.5 : -swing;
    armL.rotation.x = air ? -2.4 : -swing * 0.9; armR.rotation.x = air ? -2.4 : swing * 0.9;
    const breathe = moved || air ? 0 : Math.sin(t * 2.4) * 0.012;
    me.position.set(pos.x, feet + (air ? 0 : Math.abs(Math.sin(phase)) * 0.075) + breathe, pos.z);
    me.rotation.y = heading;
    lean += ((moved && fwd > 0 ? (run ? 0.26 : 0.16) : 0) - lean) * Math.min(1, dt * 10);
    me.rotation.x = lean;
    puck.rotation.y += dt * Math.PI * 2 * 2.0;

    // Periodic cute blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0) { blinkT = 0.13; blinkTimer = 2.6 + Math.random() * 3.5; }
    if (blinkT > 0) {
      blinkT -= dt;
      const scY = blinkT > 0 ? Math.max(0.12, Math.abs(blinkT - 0.065) / 0.065) : 1;
      for (const eg of eyes) eg.scale.y = scY;
    }

    moveBots(dt, t);
    me.updateMatrixWorld();
    addTraj();
    markerG.position.set(pos.x, feet + 0.6, pos.z);
    markerG.rotation.y = heading;

    // Park ambient animations: water shader, grass wind, waving flag, clouds, cherry petals, Dalgu, sparkles
    waterUniforms.uTime.value = t;
    grassUniforms.uTime.value = t;
    skyUniforms.uTime.value = t;

    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const fx = fp.getX(i);
      fp.setZ(i, Math.sin(fx * 6.5 - t * 6.2) * 0.085 * fx);
    }
    fp.needsUpdate = true;
    flagGeo.computeVertexNormals();

    for (const c of skyClouds) {
      c.g.position.x += c.speed * dt;
      if (c.g.position.x > 26) c.g.position.x = -26;
    }

    for (let k = 0; k < PETALS; k++) {
      const v = petalVel[k];
      petalPos[k * 3] += Math.sin(t * 1.4 + v[2]) * 0.25 * dt + v[0] * dt;
      petalPos[k * 3 + 1] -= v[1] * dt;
      petalPos[k * 3 + 2] += Math.cos(t * 1.1 + v[2]) * 0.2 * dt;
      if (petalPos[k * 3 + 1] < 0.05) spawnPetal(k, false);
    }
    petalGeo.attributes.position.needsUpdate = true;

    for (const b of bobbers) {
      b.obj.position.y = b.baseY + Math.sin(t * 2.2 + b.phase) * 0.018;
      b.obj.rotation.z = Math.sin(t * 1.6 + b.phase) * 0.04;
    }
    pondDalgu.position.y = -0.32 + Math.sin(t * 1.6) * 0.05;
    pondDalgu.rotation.z = Math.sin(t * 0.7) * 0.12;
    pondDalgu.userData.fish.rotation.z = Math.sin(t * 3.2) * 0.32;
    statue.rotation.y = Math.PI + Math.sin(t * 0.45) * 0.35;
    sparkles.forEach((sp, k) => {
      const a = t * 0.9 + k * 0.35, r = 1.35 + Math.sin(t * 1.4 + k) * 0.25;
      sp.position.set(STATUE.x + Math.cos(a) * r, 1.15 + ((t * 0.55 + k * 0.19) % 1) * 2.9, STATUE.z + Math.sin(a) * r);
      sp.rotation.y = t * 3.2 + k;
      sp.scale.setScalar(0.75 + Math.sin(t * 5 + k) * 0.35);
    });

    // Lab weather & ghost
    const neonOn = Math.random() >= 0.055;
    flicker.forEach(m => { m.emissiveIntensity = neonOn ? 1.45 : 0.12; });
    neonLight.intensity = (neonOn ? 2.4 : 0.2) * (1 + mood * 0.8 + curStars * 0.6);

    for (const cp of stormPuffs) {
      cp.m.position.y = cp.by + Math.sin(t * 1.1 + cp.ph) * 0.08;
    }
    for (let k = 0; k < RAIN; k++) {
      const y = rainPos[k * 6 + 1] - dt * 8.5;
      if (y < 0) dropAt(k, 4.5);
      else {
        rainPos[k * 6] -= dt * 0.4; rainPos[k * 6 + 1] = y;
        rainPos[k * 6 + 3] -= dt * 0.4; rainPos[k * 6 + 4] = y - 0.28;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;

    nextBolt -= dt;
    if (nextBolt < 0) { strike(); nextBolt = 6 + Math.random() * 7; }
    if (boltT > 0) { boltT -= dt; if (boltT <= 0) bolt.visible = false; }
    boltLight.intensity = bolt.visible ? 75 : 0;
    cloudMat.emissiveIntensity = bolt.visible ? 0.85 : 0;

    ghost.position.set(-12 + Math.sin(t * 0.5) * 2.2, 1.38 + Math.sin(t * 1.8) * 0.16, -8.2 + Math.cos(t * 0.5) * 1.6);
    ghost.rotation.y = Math.atan2(pos.x - ghost.position.x, pos.z - ghost.position.z);

    // Smooth Time-of-Day + APRL Lab Storm Mood Interpolation
    const tm = TIME_MODES[timeIdx];
    const inside = inLab(pos.x, pos.z);
    mood += ((inside ? 1 : 0) - mood) * Math.min(1, dt * 2.5);
    const tr = Math.min(1, dt * 3.0);

    curTop.lerp(tm.top, tr);
    curMid.lerp(tm.mid, tr);
    curHor.lerp(tm.horizon, tr);
    curBot.lerp(tm.bottom, tr);
    curFog.lerp(tm.fog, tr);
    curSunPos.lerp(new THREE.Vector3(...tm.sunPos), tr);
    curSunCol.lerp(tm.sunCol, tr);
    curHemiSky.lerp(tm.hemiSky, tr);
    curHemiGnd.lerp(tm.hemiGnd, tr);
    curFogD += (tm.fogD - curFogD) * tr;
    curSunInt += (tm.sunInt - curSunInt) * tr;
    curHemiInt += (tm.hemiInt - curHemiInt) * tr;
    curLampInt += (tm.lampInt - curLampInt) * tr;
    curStars += (tm.stars - curStars) * tr;
    curSunStr += (tm.sunStrength - curSunStr) * tr;
    curExp += (tm.exp - curExp) * tr;

    const wantEnv = mood > 0.5 ? envStorm : envMaps[timeIdx];
    if (sim.environment !== wantEnv) sim.environment = wantEnv;

    skyUniforms.uTop.value.copy(curTop).lerp(GLOOM_TOP, mood);
    skyUniforms.uMid.value.copy(curMid).lerp(GLOOM_MID, mood);
    skyUniforms.uHorizon.value.copy(curHor).lerp(GLOOM_HOR, mood);
    skyUniforms.uBottom.value.copy(curBot).lerp(GLOOM_FOG, mood);
    skyUniforms.uSunDir.value.copy(curSunPos).normalize();
    skyUniforms.uSunColor.value.copy(curSunCol);
    skyUniforms.uSunStrength.value = curSunStr * (1 - mood * 0.92);
    skyUniforms.uStars.value = curStars * (1 - mood * 0.85);

    waterUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);
    waterUniforms.uSunColor.value.copy(curSunCol);
    waterUniforms.uSkyColor.value.copy(skyUniforms.uHorizon.value);

    sim.fog.color.copy(curFog).lerp(GLOOM_FOG, mood);
    sim.fog.density = curFogD + 0.016 * mood;

    sun.position.copy(curSunPos);
    sun.color.copy(curSunCol);
    sun.intensity = curSunInt * (1 - 0.78 * mood);
    hemi.color.copy(curHemiSky);
    hemi.groundColor.copy(curHemiGnd);
    hemi.intensity = curHemiInt * (1 - 0.35 * mood);
    rimLight.intensity = tm.rimInt * (1 - 0.45 * mood);
    renderer.toneMappingExposure = curExp - 0.03 * mood;

    // Indoor lab LED bars brighten warmly/crisply when entering the lab or at night
    labMainLight.intensity = 4.2 + mood * 6.8 + curStars * 3.0;
    labDeskLight.intensity = 3.2 + mood * 4.5 + curStars * 2.0;
    labTubeMat.emissiveIntensity = 1.6 + mood * 1.4 + curStars * 0.8;

    const lampGlow = curLampInt + mood * 2.2;
    for (let i = 0; i < lampLights.length; i++) {
      lampLights[i].intensity = lampGlow;
      lampHalos[i].material.opacity = Math.min(0.95, 0.22 + lampGlow * 0.1);
      lampGlassMats[i].emissiveIntensity = 0.6 + lampGlow * 0.25;
    }
    statueLight.intensity = 0.6 + curStars * 2.8 + mood * 0.6;
    fluffyCloudMat.color.copy(curHor).lerp(new THREE.Color(0xffffff), 0.55 - curStars * 0.45);

    // Zone HUD update
    const [zName, isStorm] = getZone(pos.x, pos.z);
    if (zoneEl.textContent !== zName) {
      zoneEl.textContent = zName;
      zoneEl.classList.toggle('storm', isStorm);
      dotEl.classList.toggle('storm', isStorm);
    }

    // LiDAR scan sweep
    sweepLidar(dt);

    // ---------- Main Camera (3rd-person / 1st-person / Wide) ----------
    let dy = heading - camYaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    camYaw += dy * Math.min(1, dt * 6);
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;

    if (camMode === 1) {
      // First-person sensor-rig view
      simCam.position.set(pos.x + fx * 0.25, feet + 1.48, pos.z + fz * 0.25);
      simCam.lookAt(pos.x + fx * 8, feet + 1.48 - Math.sin(camPitch) * 6, pos.z + fz * 8);
    } else {
      const zScale = camMode === 2 ? 1.55 * camZoom : camZoom;
      const back = (3.7 - 0.8 * mood) * zScale;
      const up = (2.25 + 2.25 * mood + camPitch * 2.2) * (camMode === 2 ? 1.25 : 1.0);
      const want = new THREE.Vector3(pos.x - fx * back + rx * 0.65, Math.max(feet + 0.85, feet + up), pos.z - fz * back + rz * 0.65);

      const blockedBy = (cx, cy, cz) => {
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
          const s = 1 - k * 0.07;
          const cx = pos.x + (want.x - pos.x) * s, cy = want.y + k * 0.7, cz = pos.z + (want.z - pos.z) * s;
          if (blockedBy(cx, cy, cz) >= 1) { want.set(cx, cy, cz); lifted = true; }
        }
        if (!lifted) {
          const f = Math.max(0.35, blockedBy(want.x, want.y, want.z));
          want.set(pos.x + (want.x - pos.x) * f, feet + 1.6 + (want.y - feet - 1.6) * f, pos.z + (want.z - pos.z) * f);
        }
      }
      simCam.position.lerp(want, Math.min(1, dt * (adjusted ? 8 : 10)));
      const ahead = 5 - 2.8 * mood;
      simCam.lookAt(pos.x + fx * ahead + rx * 0.3, feet + 1.2 - 0.45 * mood - camPitch * 1.4, pos.z + fz * ahead + rz * 0.3);
    }

    // ---------- Interactive SLAM Map Camera ----------
    if (mapCamMode === 0) {
      if (!mapManual) mapYaw += dt * 0.06;
      const rH = Math.cos(mapPitch) * mapDist, rY = Math.sin(mapPitch) * mapDist;
      mapCam.position.set(Math.sin(mapYaw) * rH, rY, Math.cos(mapYaw) * rH);
      mapCam.lookAt(0, 0, 0);
    } else if (mapCamMode === 1) {
      const rH = Math.cos(mapPitch) * (mapDist * 0.55), rY = Math.sin(mapPitch) * (mapDist * 0.55);
      mapCam.position.set(pos.x + Math.sin(mapYaw) * rH, feet + rY, pos.z + Math.cos(mapYaw) * rH);
      mapCam.lookAt(pos.x, feet + 0.5, pos.z);
    } else {
      mapCam.position.set(pos.x, mapDist * 0.9, pos.z + 0.01);
      mapCam.lookAt(pos.x, 0, pos.z);
    }

    // Render full-screen simulation + SLAM map inset
    const views = [[sim, simCam, 0, 0, W, H], [map, mapCam, W - iw - 14, 14, iw, ih]];
    for (const [scene, cam, vx, vy0, vw, vh] of views) {
      cam.aspect = vw / vh;
      cam.updateProjectionMatrix();
      renderer.setViewport(vx, vy0, vw, vh);
      renderer.setScissor(vx, vy0, vw, vh);
      renderer.render(scene, cam);
    }
  }

  simCam.position.set(pos.x, 2.8, pos.z + 5.7);
  raf = requestAnimationFrame(step);
}
