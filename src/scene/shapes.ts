import { sceneState, type DocStep, type Gesture, type MapLayer } from "./state";

/*
 * Every shape describes the same COUNT points, so the engine can move the
 * cloud from one shape to the next by interpolating point by point.
 */
export type Frame = {
  t: number;
  /** Seconds since the last frame, for easing towards a target. */
  dt: number;
  /** Like dt, but zero while motion is paused. */
  step: number;
  /** Pointer position, -1 to 1 on both axes. */
  px: number;
  py: number;
};

export type Shape = {
  pos: Float32Array;
  /** 0 = base colour, 1 = accent colour. */
  tint: Float32Array;
  alpha: Float32Array;
  /** Points sharing a group id get one bounding box; -1 means none. */
  group: Int16Array;
  boxes: { label: string }[];
  /** Text pinned to a point in shape space. */
  pins: { label: string; at: [number, number, number] }[];
  tilt: number;
  spin: (f: Frame) => number;
  size: number;
  /** Which buffers update() rewrites, so the engine uploads nothing else. */
  dirty: { pos?: boolean; look?: boolean };
  /** Fills the viewport instead of sitting beside the text. */
  wide?: boolean;
  update: (f: Frame) => void;
};

type V3 = [number, number, number];

/* Seeded, so the figures look the same on every visit. */
const makeRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

const blank = (count: number) => ({
  pos: new Float32Array(count * 3),
  tint: new Float32Array(count),
  alpha: new Float32Array(count).fill(1),
  group: new Int16Array(count).fill(-1),
  boxes: [] as Shape["boxes"],
  pins: [] as Shape["pins"],
});

const onSphere = (r: () => number): V3 => {
  const z = r() * 2 - 1;
  const a = r() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return [Math.cos(a) * s, z, Math.sin(a) * s];
};

const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

/* ---------------- landscape with a route ---------------- */

export const landscape = (count: number): Shape => {
  const r = makeRandom(7);
  const base = blank(count);
  const { pos, tint, alpha } = base;
  const route = Math.floor(count * 0.09);
  const height = (x: number, z: number) =>
    0.42 * Math.sin(x * 0.9 + 1.3) * Math.cos(z * 0.75) +
    0.24 * Math.sin(x * 1.9 - z * 1.3) +
    0.1 * Math.sin(x * 4.1 + z * 2.7) +
    Math.max(0, -z - 2) * 0.13;
  const routeX = (z: number) => 0.8 * Math.sin(z * 0.62 + 0.6) - z * 0.16 + 0.9;
  const along = new Float32Array(route);

  const cols = Math.round(Math.sqrt((count - route) * 1.6));
  for (let i = 0; i < count; i++) {
    let x: number;
    let z: number;
    if (i < route) {
      along[i] = r();
      z = 3 - along[i] * 10;
      x = routeX(z) + (r() - 0.5) * 0.09;
      tint[i] = 1;
    } else {
      const k = i - route;
      const rows = Math.ceil((count - route) / cols);
      const depth = Math.floor(k / cols) / rows;
      z = 3 - depth * 11;
      x = (((k % cols) + (Math.floor(k / cols) % 2) * 0.5) / cols - 0.5) * (9 + depth * 11);
    }
    pos.set([x, height(x, z) - 1.55 + (i < route ? 0.04 : 0), z], i * 3);
    alpha[i] = i < route ? 1 : 0.85 - ((3 - z) / 11) * 0.45;
  }

  return {
    ...base,
    tilt: 0.16,
    spin: (f) => f.px * 0.05,
    size: 0.8,
    wide: true,
    dirty: { look: true },
    update: ({ t }) => {
      /* A pulse travels the route; the rest of the road stays dim. */
      const head = (t * 0.16) % 1.25;
      for (let i = 0; i < route; i++) {
        const gap = head - along[i];
        alpha[i] = gap > 0 && gap < 0.3 ? 1 : 0.5;
      }
    },
  };
};

/* ---------------- cat ---------------- */

type Ellipsoid = { c: V3; r: V3; head?: boolean };

export const cat = (count: number): Shape => {
  const r = makeRandom(21);
  const base = blank(count);
  const { pos, tint, alpha, group } = base;
  group.fill(0);
  base.boxes.push({ label: "cat" });

  const parts: Ellipsoid[] = [
    { c: [0, -0.5, -0.05], r: [0.5, 0.68, 0.52] },
    { c: [0, -0.18, 0.12], r: [0.36, 0.48, 0.36] },
    { c: [-0.4, -0.88, 0.05], r: [0.26, 0.32, 0.44] },
    { c: [0.4, -0.88, 0.05], r: [0.26, 0.32, 0.44] },
    { c: [-0.17, -0.72, 0.42], r: [0.12, 0.5, 0.13] },
    { c: [0.17, -0.72, 0.42], r: [0.12, 0.5, 0.13] },
    { c: [-0.18, -1.15, 0.54], r: [0.15, 0.09, 0.2] },
    { c: [0.18, -1.15, 0.54], r: [0.15, 0.09, 0.2] },
    { c: [0, 0.6, 0.2], r: [0.46, 0.38, 0.38], head: true },
    { c: [-0.09, 0.47, 0.55], r: [0.12, 0.09, 0.09], head: true },
    { c: [0.09, 0.47, 0.55], r: [0.12, 0.09, 0.09], head: true },
  ];
  const areas = parts.map(({ r: [a, b, c] }) => a * b + b * c + a * c);
  const total = areas.reduce((a, b) => a + b, 0);
  const inside = (p: V3, skip: number) =>
    parts.some(
      (e, i) =>
        i !== skip &&
        ((p[0] - e.c[0]) / e.r[0]) ** 2 +
          ((p[1] - e.c[1]) / e.r[1]) ** 2 +
          ((p[2] - e.c[2]) / e.r[2]) ** 2 < 0.97,
    );

  const rest = new Float32Array(count * 3);
  const kind = new Uint8Array(count); // 0 body, 1 head, 2 tail
  const tailU = new Float32Array(count);
  const nTail = Math.floor(count * 0.09);
  const nEars = Math.floor(count * 0.08);
  const nEyes = Math.floor(count * 0.035);
  const nWhiskers = Math.floor(count * 0.02);

  for (let i = 0; i < count; i++) {
    let p: V3 = [0, 0, 0];
    if (i < nTail) {
      kind[i] = 2;
      tailU[i] = r();
      const n = onSphere(r);
      p = [n[0] * 0.085, n[1] * 0.085, n[2] * 0.085];
    } else if (i < nTail + nEars) {
      kind[i] = 1;
      const side = i % 2 ? 1 : -1;
      const h = 1 - Math.sqrt(r());
      const a = r() * Math.PI * 2;
      const w = (1 - h) * 0.19;
      p = [
        side * (0.27 + h * 0.08) + Math.cos(a) * w,
        0.82 + h * 0.42,
        0.16 + Math.sin(a) * w * 0.55,
      ];
    } else if (i < nTail + nEars + nEyes) {
      kind[i] = 1;
      tint[i] = 1;
      const side = i % 2 ? 1 : -1;
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(r());
      p = [side * 0.18 + Math.cos(a) * q * 0.085, 0.67 + Math.sin(a) * q * 0.075, 0.56];
    } else if (i < nTail + nEars + nEyes + nWhiskers) {
      kind[i] = 1;
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(r() * 3) - 1;
      const u = r();
      p = [side * (0.18 + u * 0.46), 0.47 + row * (0.03 + u * 0.07), 0.58 - u * 0.12];
    } else {
      for (let tries = 0; tries < 30; tries++) {
        let pick = r() * total;
        let k = 0;
        while (k < parts.length - 1 && (pick -= areas[k]) > 0) k++;
        const e = parts[k];
        const n = onSphere(r);
        p = [e.c[0] + n[0] * e.r[0], e.c[1] + n[1] * e.r[1], e.c[2] + n[2] * e.r[2]];
        kind[i] = e.head ? 1 : 0;
        if (!inside(p, k)) break;
      }
      /* Tabby stripes along the back and the forehead. */
      if (Math.sin(p[1] * 17 + Math.abs(p[0]) * 5) > 0.55 && p[2] < 0.35) alpha[i] = 0.35;
    }
    rest.set(p, i * 3);
  }

  let yaw = 0;
  let pitch = 0;
  return {
    ...base,
    tilt: 0.08,
    spin: () => -0.38,
    size: 1,
    dirty: { pos: true },
    update: ({ t, dt, px, py }) => {
      yaw = damp(yaw, px * 0.75 + 0.1, 5, dt);
      pitch = damp(pitch, -py * 0.35, 5, dt);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cx = Math.cos(pitch), sx = Math.sin(pitch);
      const breath = 1 + Math.sin(t * 1.8) * 0.012;
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        const x = rest[o], y = rest[o + 1], z = rest[o + 2];
        if (kind[i] === 1) {
          /* The head turns about the neck to follow the pointer. */
          const ly = y - 0.4, lz = z - 0.12;
          const y1 = ly * cx - lz * sx, z1 = ly * sx + lz * cx;
          pos[o] = x * cy + z1 * sy;
          pos[o + 1] = y1 + 0.4;
          pos[o + 2] = -x * sy + z1 * cy + 0.12;
        } else if (kind[i] === 2) {
          const u = tailU[i];
          const lift = u * u;
          const sway = Math.sin(t * 1.5 - u * 2.4) * 0.24 * lift;
          const thin = 1 - u * 0.35;
          pos[o] = 0.35 + Math.sin(u * 2.3) * 0.62 + sway + x * thin;
          pos[o + 1] = -1.02 + lift * 1.15 + y * thin;
          pos[o + 2] = -0.4 - Math.sin(u * 3) * 0.12 + z * thin;
        } else {
          pos[o] = x * breath;
          pos[o + 1] = y;
          pos[o + 2] = z * breath;
        }
      }
    },
  };
};

/* ---------------- people crossing a line ---------------- */

export const crowd = (count: number): Shape => {
  const r = makeRandom(5);
  const base = blank(count);
  const { pos, tint, alpha, group } = base;
  const PEOPLE = 7;
  const REACH = 2.1;
  const nLine = Math.floor(count * 0.06);
  const local = new Float32Array(count * 3);
  const limb = new Int8Array(count); // 0 torso and head, ±1 legs, ±2 arms

  for (let i = 0; i < count; i++) {
    if (i < nLine) {
      tint[i] = 1;
      local.set([(r() - 0.5) * 3.5, (r() - 0.5) * 0.015, (r() - 0.5) * 0.05], i * 3);
      continue;
    }
    group[i] = i % PEOPLE;
    const n = onSphere(r);
    const u = r();
    const side = r() < 0.5 ? -1 : 1;
    let p: V3;
    if (u < 0.15) p = [n[0] * 0.1, 0.98 + n[1] * 0.12, n[2] * 0.11];
    else if (u < 0.5) p = [n[0] * 0.165, 0.63 + n[1] * 0.25, n[2] * 0.12];
    else if (u < 0.8) {
      limb[i] = side;
      const a = r() * Math.PI * 2;
      p = [side * 0.085 + Math.cos(a) * 0.065, r() * 0.46, Math.sin(a) * 0.065];
    } else {
      limb[i] = side * 2;
      const a = r() * Math.PI * 2;
      p = [side * 0.19 + Math.cos(a) * 0.036, 0.4 + r() * 0.4, Math.sin(a) * 0.045];
    }
    local.set(p, i * 3);
  }

  const people = Array.from({ length: PEOPLE }, (_, i) => ({
    x: ((i + 0.5) / PEOPLE - 0.5) * 2.9,
    z: (((i * 0.37) % 1) * 2 - 1) * REACH,
    dir: i % 3 === 1 ? -1 : 1,
    speed: 0.42 + r() * 0.3,
    id: i + 1,
  }));
  base.boxes.push(...people.map(({ id }) => ({ label: `ID ${id}` })));
  /* cos and sin of each person's leg and arm swing. */
  const swings = new Float32Array(PEOPLE * 4);
  let nextId = PEOPLE + 1;
  let entered = 0;
  let left = 0;

  return {
    ...base,
    tilt: 0.62,
    spin: () => -0.2,
    size: 0.84,
    dirty: { pos: true, look: true },
    update: ({ t, step }) => {
      people.forEach((p, k) => {
        const before = p.z;
        p.z += p.dir * p.speed * step;
        if (step > 0 && before < 0 !== p.z < 0) {
          if (p.dir > 0) entered++;
          else left++;
          sceneState.onCount?.(entered, left);
        }
        if (Math.abs(p.z) > REACH && Math.sign(p.z) === p.dir) {
          p.z = -p.dir * REACH;
          p.id = nextId++;
          base.boxes[k].label = `ID ${p.id}`;
        }
      });
      people.forEach((p, k) => {
        const swing = Math.sin(t * p.speed * 11 + p.id) * 0.55;
        swings.set([Math.cos(swing), Math.sin(swing), Math.cos(swing * 0.8), Math.sin(swing * 0.8)], k * 4);
      });
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        const x = local[o];
        let y = local[o + 1], z = local[o + 2];
        if (group[i] < 0) {
          pos[o] = x;
          pos[o + 1] = y - 0.55;
          pos[o + 2] = z;
          continue;
        }
        const p = people[group[i]];
        if (limb[i]) {
          const leg = Math.abs(limb[i]) === 1;
          const pivot = leg ? 0.48 : 0.8;
          const w = group[i] * 4 + (leg ? 0 : 2);
          const ca = swings[w];
          const sa = swings[w + 1] * (limb[i] > 0 === leg ? 1 : -1);
          const dy = y - pivot;
          y = pivot + dy * ca + z * sa;
          z = z * ca - dy * sa;
        }
        /* People shrink in and out at the edges instead of popping. */
        const s = Math.min(1, Math.max(0, (REACH - Math.abs(p.z)) * 2.5));
        pos[o] = p.x + x * s;
        pos[o + 1] = y * s - 0.55;
        pos[o + 2] = p.z + z * s * p.dir;
        alpha[i] = s;
      }
    },
  };
};

/* ---------------- hand ---------------- */

/* Thumb first, 0 = straight, 1 = fully curled. */
const CURL: Record<Gesture, number[]> = {
  "Open palm": [0, 0, 0, 0, 0],
  Fist: [1, 1, 1, 1, 1],
  Peace: [1, 0, 0, 1, 1],
  Pointing: [1, 0, 1, 1, 1],
};
const FINGERS: { root: V3; angle: number; bones: number[]; r: number }[] = [
  { root: [-0.36, -0.42, 0.06], angle: -0.85, bones: [0.38, 0.32, 0.26], r: 0.115 },
  { root: [-0.33, 0.22, 0], angle: -0.13, bones: [0.42, 0.28, 0.21], r: 0.095 },
  { root: [-0.11, 0.28, 0], angle: -0.03, bones: [0.47, 0.31, 0.22], r: 0.1 },
  { root: [0.12, 0.25, 0], angle: 0.07, bones: [0.43, 0.29, 0.21], r: 0.095 },
  { root: [0.33, 0.15, 0], angle: 0.2, bones: [0.32, 0.22, 0.18], r: 0.082 },
];

export const hand = (count: number, waving = false): Shape => {
  const r = makeRandom(11);
  const base = blank(count);
  const { pos, tint, alpha, group } = base;
  group.fill(0);
  if (!waving) base.boxes.push({ label: sceneState.gesture });

  /* Each point belongs to a bone (finger * 3 + bone), the palm or a landmark. */
  const bone = new Int16Array(count).fill(-1);
  const joint = new Int16Array(count).fill(-1);
  const u = new Float32Array(count);
  const rest = new Float32Array(count * 3);
  const nJoints = Math.floor(count * 0.16);
  const nPalm = Math.floor(count * 0.34);

  for (let i = 0; i < count; i++) {
    const n = onSphere(r);
    if (i < nJoints) {
      joint[i] = i % 21;
      tint[i] = 1;
      rest.set([n[0] * 0.05, n[1] * 0.05, n[2] * 0.05], i * 3);
    } else if (i < nJoints + nPalm) {
      const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
      if (r() < 0.24) {
        const a = r() * Math.PI * 2;
        const down = r();
        rest.set(
          [Math.cos(a) * (0.25 + down * 0.03), -0.62 - down * 0.55, Math.sin(a) * 0.15],
          i * 3,
        );
        alpha[i] = 0.6 * (1 - down * 0.8);
        continue;
      }
      const y = sq(n[1]) * 0.47;
      rest.set([sq(n[0]) * (0.39 + y * 0.16), y - 0.2, n[2] * 0.15], i * 3);
      alpha[i] = 0.6;
    } else {
      const pick = r();
      const finger = i % 5;
      bone[i] = finger * 3 + (pick < 0.44 ? 0 : pick < 0.76 ? 1 : 2);
      u[i] = r();
      const a = r() * Math.PI * 2;
      rest.set([Math.cos(a), 0, Math.sin(a)], i * 3);
      alpha[i] = 0.6;
    }
  }

  /* Fingers taper, and the last bone ends in a rounded tip. */
  const radius = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (bone[i] < 0) continue;
    const b = bone[i] % 3;
    const tip = b === 2 ? Math.sqrt(Math.max(0, 1 - Math.max(0, (u[i] - 0.6) / 0.4) ** 2)) : 1;
    radius[i] = FINGERS[Math.floor(bone[i] / 3)].r * (1 - (b + u[i]) * 0.09) * tip;
  }

  const curl = [0, 0, 0, 0, 0];
  const joints = new Float32Array(21 * 3);
  const dirs = new Float32Array(15 * 3);
  /* Two directions perpendicular to each bone. */
  const sides = new Float32Array(15 * 6);

  return {
    ...base,
    tilt: 0,
    spin: (f) => (waving ? 0.12 : -0.25) + f.px * 0.35 + Math.sin(f.t * 0.6) * 0.12,
    size: 1.05,
    dirty: { pos: true },
    update: ({ t, dt }) => {
      const goal = CURL[waving ? "Open palm" : sceneState.gesture];
      if (!waving) base.boxes[0].label = sceneState.gesture;
      joints.set([0, -0.66, 0], 0);
      FINGERS.forEach((f, k) => {
        curl[k] = damp(curl[k], goal[k], 7, dt);
        const flex = curl[k] + 0.05 + Math.sin(t * 1.3 + k) * 0.025;
        let [x, y, z] = f.root;
        joints.set([x, y, z], (1 + k * 4) * 3);
        for (let b = 0; b < 3; b++) {
          let d: V3;
          if (k === 0) {
            /* The thumb folds across the palm rather than down onto it. */
            const a = f.angle + flex * (0.75 + b * 0.75);
            const fwd = flex * 0.55;
            d = [Math.sin(a) * (1 - fwd * 0.3), Math.cos(a), fwd * (b === 0 ? 1.3 : 0.2)];
            const l = Math.hypot(...d);
            d = [d[0] / l, d[1] / l, d[2] / l];
          } else {
            const a = flex * (1.35 + b * 1.35);
            const spread = f.angle * (1 - flex * 0.7);
            d = [Math.sin(spread) * Math.cos(a), Math.cos(spread) * Math.cos(a), Math.sin(a)];
          }
          dirs.set(d, (k * 3 + b) * 3);
          const sl = Math.hypot(d[1] + 0.001, d[0]);
          const sx = (d[1] + 0.001) / sl, sy = -d[0] / sl;
          sides.set([sx, sy, 0, sy * d[2], -sx * d[2], sx * d[1] - sy * d[0]], (k * 3 + b) * 6);
          x += d[0] * f.bones[b];
          y += d[1] * f.bones[b];
          z += d[2] * f.bones[b];
          joints.set([x, y, z], (2 + k * 4 + b) * 3);
        }
      });

      const wave = waving ? Math.sin(t * 3.2) * 0.26 : 0;
      const cw = Math.cos(wave), sw = Math.sin(wave);
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        let x = rest[o], y = rest[o + 1], z = rest[o + 2];
        if (joint[i] >= 0) {
          const j = joint[i] * 3;
          x += joints[j];
          y += joints[j + 1];
          z += joints[j + 2];
        } else if (bone[i] >= 0) {
          const k = Math.floor(bone[i] / 3), b = bone[i] % 3;
          const d = bone[i] * 3, j = (1 + k * 4 + b) * 3;
          const dx = dirs[d], dy = dirs[d + 1], dz = dirs[d + 2];
          const q = bone[i] * 6;
          const sx = sides[q], sy = sides[q + 1];
          const nx = sides[q + 3], ny = sides[q + 4], nz = sides[q + 5];
          const rad = radius[i];
          const len = u[i] * FINGERS[k].bones[b] * (b === 2 ? 1.15 : 1);
          const ca = x * rad, sa = z * rad;
          x = joints[j] + dx * len + sx * ca + nx * sa;
          y = joints[j + 1] + dy * len + sy * ca + ny * sa;
          z = joints[j + 2] + dz * len + nz * sa;
        }
        const ly = y + 0.9;
        pos[o] = x * cw - ly * sw;
        pos[o + 1] = x * sw + ly * cw - 1.15;
        pos[o + 2] = z;
      }
    },
  };
};

/* ---------------- a star with one arm per rating point ---------------- */

export const star = (count: number): Shape => {
  const r = makeRandom(3);
  const base = blank(count);
  const { pos, tint, alpha } = base;
  const arm = new Uint8Array(count);
  const rest = new Float32Array(count * 3);
  const R = 1.3, INNER = 0.56, DEPTH = 0.34;

  for (let i = 0; i < count; i++) {
    const k = i % 5;
    arm[i] = k;
    const tip = Math.PI / 2 - (k * Math.PI * 2) / 5;
    const side = r() < 0.5 ? -1 : 1;
    const valley = tip + (side * Math.PI) / 5;
    let a = r(), b = r();
    if (a + b > 1) [a, b] = [1 - a, 1 - b];
    /* A quarter of the points trace the outline and ridges to keep it crisp. */
    if (r() < 0.26) {
      const e = r();
      if (e < 0.6) b = 1 - a;
      else if (e < 0.8) b = 0;
      else a = 0;
    }
    const face = r() < 0.6 ? 1 : -1;
    rest.set(
      [
        Math.cos(tip) * R * a + Math.cos(valley) * INNER * b,
        Math.sin(tip) * R * a + Math.sin(valley) * INNER * b,
        face * DEPTH * (1 - a - b),
      ],
      i * 3,
    );
  }

  const lit = [0, 0, 0, 0, 0];
  return {
    ...base,
    tilt: 0.05,
    spin: (f) => Math.sin(f.t * 0.7) * 0.45 + f.px * 0.3,
    size: 0.96,
    dirty: { pos: true, look: true },
    update: ({ t, dt }) => {
      for (let k = 0; k < 5; k++) lit[k] = damp(lit[k], k < sceneState.rating ? 1 : 0, 8, dt);
      for (let i = 0; i < count; i++) {
        const o = i * 3, l = lit[arm[i]];
        /* Unlit arms loosen, lit arms pull tight. */
        const loose = (1 - l) * 0.07;
        tint[i] = l;
        alpha[i] = 0.32 + l * 0.68;
        if (loose < 0.0005) {
          pos[o] = rest[o];
          pos[o + 1] = rest[o + 1];
          pos[o + 2] = rest[o + 2];
          continue;
        }
        pos[o] = rest[o] + Math.sin(i * 12.9 + t) * loose;
        pos[o + 1] = rest[o + 1] + Math.sin(i * 78.2 + t * 1.1) * loose;
        pos[o + 2] = rest[o + 2] + Math.sin(i * 37.7 + t * 0.9) * loose;
      }
    },
  };
};

/* ---------------- knowledge graph ---------------- */

export const graph = (count: number): Shape => {
  const r = makeRandom(40);
  const base = blank(count);
  const { pos, tint, alpha } = base;
  const NODES = 16;
  const nodes: V3[] = Array.from({ length: NODES }, (_, i) => {
    const y = 1 - ((i + 0.5) / NODES) * 2;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    const d = 1.12 + r() * 0.25;
    return [Math.cos(a) * s * d, y * d * 0.92, Math.sin(a) * s * d];
  });

  /* Link every node to its nearest neighbours. */
  const edges: [number, number][] = [];
  nodes.forEach((n, i) => {
    nodes
      .map((m, j) => ({ j, d: Math.hypot(n[0] - m[0], n[1] - m[1], n[2] - m[2]) }))
      .filter(({ j }) => j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .forEach(({ j }) => {
        if (!edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i)))
          edges.push([i, j]);
      });
  });

  const names = ["Alice", "Bob"];
  const path = edges.find(([a, b]) => nodes[a][2] + nodes[b][2] > 1.2) ?? edges[0];
  path.forEach((n, k) => base.pins.push({ label: names[k], at: nodes[n] }));
  base.pins.push({
    label: "knows",
    at: nodes[path[0]].map((v, k) => (v + nodes[path[1]][k]) / 2) as V3,
  });

  const nNodes = Math.floor(count * 0.5);
  const edgeOf = new Int16Array(count).fill(-1);
  const u = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (i < nNodes) {
      const k = i % NODES;
      const n = onSphere(r);
      const hot = path.includes(k);
      const s = hot ? 0.17 : 0.085 + (k % 4) * 0.017;
      pos.set(nodes[k].map((c, q) => c + n[q] * s), i * 3);
      tint[i] = hot ? 1 : 0;
    } else {
      const e = i % edges.length;
      edgeOf[i] = e;
      u[i] = r();
      const [a, b] = edges[e];
      pos.set(
        nodes[a].map((c, q) => c + (nodes[b][q] - c) * u[i] + (r() - 0.5) * 0.02),
        i * 3,
      );
      tint[i] = edges[e] === path ? 1 : 0;
    }
  }

  return {
    ...base,
    tilt: 0.1,
    spin: (f) => Math.sin(f.t * 0.25) * 0.5 + f.px * 0.35,
    size: 1.05,
    dirty: { look: true },
    update: ({ t }) => {
      for (let i = nNodes; i < count; i++) {
        const head = (t * 0.45 + edgeOf[i] * 0.37) % 1.4;
        const gap = head - u[i];
        alpha[i] = tint[i] || (gap > 0 && gap < 0.22) ? 1 : 0.3;
      }
    },
  };
};

/* ---------------- a face that reacts ---------------- */

export const face = (count: number): Shape => {
  const r = makeRandom(9);
  const base = blank(count);
  const { pos, tint, alpha, group } = base;
  group.fill(0);
  base.boxes.push({ label: "positive" });
  const R = 1.12;
  const nMouth = Math.floor(count * 0.13);
  const nEyes = Math.floor(count * 0.09);
  const rest = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const n = onSphere(r);
    if (i < nMouth) {
      tint[i] = 1;
      rest.set([r() * 2 - 1, n[1] * 0.055, n[2] * 0.055], i * 3);
    } else if (i < nMouth + nEyes) {
      tint[i] = 1;
      rest.set([(i % 2 ? 1 : -1) * 0.36 + n[0] * 0.11, n[1] * 0.19, n[2] * 0.05], i * 3);
    } else {
      rest.set([n[0] * R, n[1] * R, n[2] * R], i * 3);
      alpha[i] = 0.55;
    }
  }

  let mood = 1;
  let yaw = 0;
  let pitch = 0;
  return {
    ...base,
    tilt: 0,
    spin: () => 0,
    size: 0.98,
    dirty: { pos: true },
    update: ({ t, dt, px, py }) => {
      mood = damp(mood, sceneState.sentiment, 6, dt);
      yaw = damp(yaw, px * 0.6 - 0.15, 5, dt);
      pitch = damp(pitch, -py * 0.4 + (1 - mood) * 0.1, 5, dt);
      base.boxes[0].label = sceneState.sentiment > 0 ? "positive" : "negative";
      const blink = t % 4.2 < 0.14 ? 0.12 : 1;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cx = Math.cos(pitch), sx = Math.sin(pitch);
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        let x = rest[o], y = rest[o + 1], z = rest[o + 2];
        if (i < nMouth + nEyes) {
          if (i < nMouth) {
            const q = x;
            x = q * 0.52;
            y += -0.4 + (q * q - 0.45) * 0.36 * mood;
          } else y = y * blink + 0.24;
          z += Math.sqrt(Math.max(0, R * R - x * x - y * y)) + 0.02;
        }
        const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
        pos[o] = x * cy + z1 * sy;
        pos[o + 1] = y1;
        pos[o + 2] = -x * sy + z1 * cy;
      }
    },
  };
};

/* ---------------- a town seen from above ---------------- */

export const town = (count: number): Shape => {
  const r = makeRandom(17);
  const base = blank(count);
  const { pos, tint, alpha } = base;
  const HALF = 1.45;
  const ROAD = 0.085;
  const roads = [-0.62, 0.3];
  const riverX = (z: number) => -1.1 + 0.16 * Math.sin(z * 2.2);
  const onRoad = (x: number, z: number) =>
    roads.some((c) => Math.abs(z - c) < ROAD) ||
    Math.abs(x + 0.2) < ROAD ||
    (Math.abs(x - 0.72) < ROAD && z > -0.62);

  /* Buildings fill the blocks between the roads; the far right stays green. */
  const buildings: { x: number; z: number; w: number; d: number; h: number }[] = [];
  for (let gx = -0.66; gx < 1.4; gx += 0.33)
    for (let gz = -1.25; gz < 1.35; gz += 0.36) {
      const b = {
        x: gx + (r() - 0.5) * 0.04,
        z: gz + (r() - 0.5) * 0.04,
        w: 0.095 + r() * 0.03,
        d: 0.095 + r() * 0.045,
        h: 0.14 + r() * r() * 0.42,
      };
      const clear = [-1, 0, 1].every((i) =>
        [-1, 0, 1].every((j) => !onRoad(b.x + i * (b.w + 0.01), b.z + j * (b.d + 0.01))),
      );
      const park = b.x > 0.85 && b.z < -0.1;
      if (clear && !park && b.x + b.w < HALF) buildings.push(b);
    }
  const areas = buildings.map((b) => b.w * b.d * 4 + (b.w + b.d) * 4 * b.h);
  const total = areas.reduce((a, b) => a + b, 0);

  /* 0 open ground, 1 building, 2 road, 3 water, 4 trees */
  const kind = new Uint8Array(count);
  const rest = new Float32Array(count * 3);
  const nBuildings = Math.floor(count * 0.58);
  for (let i = 0; i < count; i++) {
    if (i < nBuildings) {
      kind[i] = 1;
      let pick = r() * total;
      let k = 0;
      while (k < buildings.length - 1 && (pick -= areas[k]) > 0) k++;
      const b = buildings[k];
      let x = r() * 2 - 1, z = r() * 2 - 1, y = b.h;
      const sx = r() < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1;
      const part = r();
      if (part < 0.42) {
        /* Roof outline. */
        if (r() < 0.5) x = sx;
        else z = sz;
      } else if (part < 0.62) {
        /* Corners. */
        x = sx;
        z = sz;
        y = r() * b.h;
      } else if (part < 0.74) {
        /* Footprint on the ground. */
        if (r() < 0.5) x = sx;
        else z = sz;
        y = 0;
      } else if (part < 0.88) {
        /* The two walls facing the camera. */
        y = r() * b.h;
        if (r() < 0.5) x = 1;
        else z = 1;
      }
      rest.set([b.x + x * b.w, y, b.z + z * b.d], i * 3);
      continue;
    }
    let x = 0, z = 0;
    for (let tries = 0; tries < 20; tries++) {
      x = (r() * 2 - 1) * HALF;
      z = (r() * 2 - 1) * HALF;
      const water = Math.abs(x - riverX(z)) < 0.17;
      const road = onRoad(x, z);
      const built = buildings.some((b) => Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d);
      if (built && !road) continue;
      kind[i] = road ? 2 : water ? 3 : x > 0.85 && z < -0.1 ? 4 : 0;
      /* Keep plain ground sparse so the features stand out. */
      if (kind[i] || r() < 0.3) break;
    }
    const y = kind[i] === 4 ? r() * 0.13 : 0;
    rest.set([x, y, z], i * 3);
  }

  const looks: Record<MapLayer, { height: number; tint: number[]; alpha: number[] }> = {
    Buildings: { height: 1, tint: [0, 1, 0, 0, 0], alpha: [0.3, 1, 0.35, 0.4, 0.45] },
    Roads: { height: 0, tint: [0, 0, 1, 0, 0], alpha: [0.25, 0.28, 1, 0.3, 0.35] },
    "Land cover": { height: 0, tint: [0.25, 1, 0.75, 0, 0.45], alpha: [0.4, 1, 0.8, 1, 1] },
  };
  const covers: Shape["pins"] = [
    { label: "Water", at: [-1.15, 0, 0.75] },
    { label: "Vegetation", at: [0.62, 0.1, -1.0] },
    { label: "Built-up", at: [0.15, 0, 0.75] },
  ];
  let height = 1;
  const t5 = [0, 1, 0, 0, 0];
  const a5 = [...looks.Buildings.alpha];
  return {
    ...base,
    tilt: 0.8,
    spin: (f) => -0.5 + Math.sin(f.t * 0.22) * 0.18 + f.px * 0.25,
    size: 0.74,
    dirty: { pos: true, look: true },
    update: ({ dt }) => {
      const look = looks[sceneState.layer];
      base.pins.length = 0;
      if (sceneState.layer === "Land cover") base.pins.push(...covers);
      height = damp(height, look.height, 5, dt);
      for (let k = 0; k < 5; k++) {
        t5[k] = damp(t5[k], look.tint[k], 6, dt);
        a5[k] = damp(a5[k], look.alpha[k], 6, dt);
      }
      for (let i = 0; i < count; i++) {
        const o = i * 3, k = kind[i];
        pos[o] = rest[o];
        /* Buildings sink into their footprints when another layer is chosen. */
        pos[o + 1] = rest[o + 1] * (k === 1 ? height : 1) - 0.12;
        pos[o + 2] = rest[o + 2];
        tint[i] = t5[k];
        alpha[i] = a5[k];
      }
    },
  };
};

/* ---------------- a document being split and summarised ---------------- */

export const pages = (count: number): Shape => {
  const r = makeRandom(29);
  const base = blank(count);
  const { pos, tint, alpha } = base;
  const W = 0.92, H = 1.24, LINES = 20, CHUNKS = 4;
  const nEdge = Math.floor(count * 0.16);
  const nKey = Math.floor(count * 0.24);

  /* One position per step for every point, so changing step is a blend. */
  const spots: Record<DocStep, Float32Array> = {
    Read: new Float32Array(count * 3),
    Split: new Float32Array(count * 3),
    Summarise: new Float32Array(count * 3),
  };
  const fade = new Float32Array(count).fill(1);
  const chunkY = (c: number) => (1.5 - c) * 0.7;
  const lineLength = Array.from({ length: LINES }, (_, i) => (i % 5 === 4 ? 0.45 : 0.86 + r() * 0.14));
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    if (i < nEdge) {
      /* Page outline, which becomes an outline around each chunk. */
      const u = r() * 2 - 1, side = r() < 0.5 ? -1 : 1, across = r() < W / (W + H);
      const c = i % CHUNKS;
      spots.Read.set(across ? [u * W, side * H, 0] : [side * W, u * H, 0], o);
      spots.Split.set(
        across
          ? [u * W, chunkY(c) + side * 0.27, (c - 1.5) * 0.22]
          : [side * W, chunkY(c) + u * 0.27, (c - 1.5) * 0.22],
        o,
      );
      spots.Summarise.set(across ? [u * W, side * 0.5, 0] : [side * W, u * 0.5, 0], o);
      continue;
    }
    const line = i % LINES;
    const c = Math.floor(line / (LINES / CHUNKS));
    const u = r();
    const x = -W * 0.82 + u * W * 1.64 * lineLength[line];
    const jitter = (r() - 0.5) * 0.045;
    const depth = (r() - 0.5) * 0.03;
    spots.Read.set([x, H * 0.86 - (line / (LINES - 1)) * H * 1.72 + jitter, depth], o);
    spots.Split.set(
      [x, chunkY(c) + (2 - (line % 5)) * 0.1 + jitter, (c - 1.5) * 0.22 + depth],
      o,
    );
    /* A quarter of the text carries the meaning and survives the summary. */
    if (i < nEdge + nKey) {
      tint[i] = 1;
      const row = i % 3;
      spots.Summarise.set(
        [-W * 0.82 + u * W * 1.64 * (row === 2 ? 0.6 : 1), (1 - row) * 0.27 + jitter * 1.5, depth],
        o,
      );
    } else {
      fade[i] = 0;
      spots.Summarise.set([x * 1.5, spots.Read[o + 1] * 1.15, -0.9 - r() * 0.5], o);
    }
  }
  pos.set(spots.Read);

  let gone = 0;
  let glow = 0;
  return {
    ...base,
    tilt: 0.06,
    spin: (f) => -0.42 + Math.sin(f.t * 0.5) * 0.16 + f.px * 0.35,
    size: 0.98,
    dirty: { pos: true, look: true },
    update: ({ dt }) => {
      const goal = spots[sceneState.step];
      const k = 1 - Math.exp(-4.5 * dt);
      gone = damp(gone, sceneState.step === "Summarise" ? 1 : 0, 5, dt);
      glow = damp(glow, sceneState.step === "Read" ? 0 : 1, 5, dt);
      for (let i = 0; i < pos.length; i++) pos[i] += (goal[i] - pos[i]) * k;
      for (let i = 0; i < count; i++) {
        alpha[i] = 1 - gone * (1 - fade[i]) * 0.94;
        if (i >= nEdge && i < nEdge + nKey) tint[i] = glow;
      }
    },
  };
};
