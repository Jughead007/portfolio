import { listeners, sceneState } from "./state";
import { themes } from "./themes";

/*
 * A night drive through a scanned landscape. Scrolling moves the camera from
 * stop to stop, and each stop has one thing standing on the road. Like the
 * other clouds it is plain 2D canvas, drawn only while it is on screen.
 */
const GAP = 34; /* metres of road between two stops */
const VIEW = 72; /* how far ahead anything is visible */
const EYE = 2.2;
const ALPHAS = 16;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const bend = (z: number) => 2.4 * Math.sin(z * 0.045) + 1.4 * Math.sin(z * 0.021 + 1);

/* x is measured from the middle of the road, y from the ground. */
type Put = (x: number, y: number, z: number, accent: boolean, alpha: number, box?: number) => void;
/* Clears a rectangle facing the reader, so solid things hide what is behind. */
type Hide = (x0: number, y0: number, x1: number, y1: number, z: number) => void;
type Label = (text: string, x: number, y: number, z: number) => void;
type Landmark = {
  z: number;
  boxes?: string[];
  draw: (put: Put, t: number, past: number, label: Label, hide: Hide) => void;
};

/* Fixed seed, so the landscape is the same on every visit. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const line = (out: number[], a: number[], b: number[], gap: number) => {
  const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap));
  for (let i = 0; i <= steps; i++) for (let k = 0; k < 3; k++) out.push(a[k] + ((b[k] - a[k]) * i) / steps);
};

function buildings(): Landmark {
  /* left, front, width, depth, height, detected */
  const plots = [
    [3.2, 9, 2.6, 3, 3.1, 1],
    [-6.6, 10, 3, 3, 2.2, 0],
    [3.4, 15, 3.2, 3.6, 5.4, 0],
    [-6.4, 17, 2.8, 3, 4.6, 1],
    [8, 13, 3, 4, 3.6, 0],
    [3.4, 23, 3, 4, 7.4, 0],
    [-7.4, 25, 3.6, 4, 6.4, 0],
    [8.6, 22, 3.4, 4, 5.2, 0],
  ];
  /* Far to near, so the closer ones cover the others. */
  plots.sort((a, b) => b[1] - a[1]);
  const parts = plots.map(([x, z, w, d, h, found]) => {
    const edges: number[] = [];
    const base = [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
    base.forEach(([ax, az], i) => {
      const [bx, bz] = base[(i + 1) % 4];
      line(edges, [ax, h, az], [bx, h, bz], 0.1);
      line(edges, [ax, 0, az], [bx, 0, bz], 0.1);
      line(edges, [ax, 0, az], [ax, h, az], 0.1);
    });
    const windows: number[] = [];
    for (let y = 0.6; y < h - 0.3; y += 0.55)
      for (let k = 0.4; k < w - 0.2; k += 0.5) windows.push(x + k, y, z, x + k + 0.1, y, z);
    return { edges, windows, found: !!found, x, z, w, d, h };
  });
  return {
    z: 0,
    boxes: ["building", "building"],
    draw(put, _t, _past, _label, hide) {
      let box = -1;
      for (const { edges, windows, found, x, z, w, d, h } of parts) {
        if (found) box++;
        for (let k = d; k >= 0; k -= 0.5) hide(x, 0, x + w, h, z + k);
        for (let i = 0; i < edges.length; i += 3)
          put(edges[i], edges[i + 1], edges[i + 2], found, 0.95, found ? box : -1);
        for (let i = 0; i < windows.length; i += 3)
          put(windows[i], windows[i + 1], windows[i + 2], found, 0.5);
      }
    },
  };
}

function car(): Landmark {
  const body: number[] = [];
  /* Outline of the car seen from behind, repeated along its length. */
  const outline = [[-0.92, 0.35], [-0.95, 0.85], [-0.7, 0.95], [-0.56, 1.42], [0.56, 1.42], [0.7, 0.95], [0.95, 0.85], [0.92, 0.35]];
  for (const [depth, gap] of [[0, 0.03]])
    outline.forEach(([x, y], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      line(body, [x, y, depth], [bx, by, depth], gap);
    });
  line(body, [-0.93, 0.85, 0], [0.93, 0.85, 0], 0.035);
  const lamps: number[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) lamps.push(side * (0.6 + i * 0.05), 0.68 + j * 0.035, -0.01);
  /* Fine dots fill the bodywork; the rear window stays dark. */
  const fill: number[] = [];
  for (let y = 0.4; y < 0.84; y += 0.055)
    for (let x = -0.88; x < 0.89; x += 0.055)
      if (Math.abs(x) > 0.36 || y > 0.68 || y < 0.44) fill.push(x, y, 0);
  line(fill, [-0.58, 1, 0], [-0.48, 1.35, 0], 0.035);
  line(fill, [0.58, 1, 0], [0.48, 1.35, 0], 0.035);
  line(fill, [-0.48, 1.35, 0], [0.48, 1.35, 0], 0.035);
  line(fill, [-0.58, 1, 0], [0.58, 1, 0], 0.035);
  for (const side of [-0.72, 0.72])
    for (let y = 0; y < 0.33; y += 0.04) for (let k = -0.14; k < 0.15; k += 0.045) fill.push(side + k, y, 0);
  const plate: number[] = [];
  for (let i = 0; i <= 18; i++) for (let j = 0; j <= 4; j++) if (i % 3 || j === 0 || j === 4) plate.push(-0.27 + i * 0.03, 0.5 + j * 0.032, -0.02);
  return {
    z: 5.4,
    boxes: ["number plate"],
    draw(put, t, past, _label, hide) {
      /* Holds its distance while you read, then pulls away. */
      const z = Math.sin(t * 0.7) * 0.25 + Math.max(0, past) * 2.1;
      const x = 0.95;
      for (let k = 3.9; k >= 0; k -= 0.3) {
        hide(x - 0.95, 0.3, x + 0.95, 0.9, z + k);
        if (k < 2.3) hide(x - 0.6, 0.9, x + 0.6, 1.42, z + k);
      }
      for (let i = 0; i < fill.length; i += 3) put(x + fill[i], fill[i + 1], z, false, 0.6);
      for (let i = 0; i < body.length; i += 3) put(x + body[i], body[i + 1], z + body[i + 2], false, body[i + 2] ? 0.55 : 1);
      for (let i = 0; i < lamps.length; i += 3) put(x + lamps[i], lamps[i + 1], z, true, 1);
      for (let i = 0; i < plate.length; i += 3) put(x + plate[i], plate[i + 1], z - 0.02, false, 1, 0);
    },
  };
}

function clock(): Landmark {
  const radius = 2.7;
  const middle = 2.95;
  return {
    z: 10.5,
    draw(put, t, _past, label) {
      for (let i = 0; i < 300; i++) {
        const a = (i / 300) * Math.PI * 2;
        for (const r of [radius, radius + 0.1]) put(r * Math.sin(a), middle + r * Math.cos(a), 0, false, 1);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        for (let r = radius - 0.4; r < radius - 0.1; r += 0.06) put(r * Math.sin(a), middle + r * Math.cos(a), 0, false, 0.9);
      }
      /* Thirty minutes shrink to five, hold, and start again. */
      const phase = t % 7;
      const back = phase > 6 ? 1 - smooth(phase - 6) : 1;
      const minutes = 30 - 25 * smooth(clamp((phase - 1.2) / 1.6)) * back;
      const end = (minutes / 60) * Math.PI * 2;
      for (let r = 0.12; r < radius - 0.55; r += 0.13)
        for (let a = 0; a <= end; a += 0.11 / Math.max(r, 0.3)) put(r * Math.sin(a), middle + r * Math.cos(a), 0, true, 0.85);
      for (const a of [0, end])
        for (let r = 0; r < radius - 0.5; r += 0.045) put(r * Math.sin(a), middle + r * Math.cos(a), 0, true, 1);
      label(`${Math.round(minutes)} min`, radius * 0.72, middle + radius * 0.78, 0);
    },
  };
}

function crossing(): Landmark {
  const random = seeded(11);
  /* An even grid of dots, trimmed to a head, shoulders and a tapering body. */
  const person: number[] = [];
  for (let y = 0.74; y < 1.78; y += 0.045)
    for (let x = -0.26; x < 0.27; x += 0.045) {
      const head = Math.hypot(x, (y - 1.64) * 0.85) < 0.115;
      const half = y > 1.36 ? 0.23 - (y - 1.36) * 1.1 : 0.15 + (y - 0.74) * 0.13;
      if (head || (y < 1.47 && Math.abs(x) < half)) person.push(x + (random() - 0.5) * 0.01, y, 0);
    }
  const walkers = [
    { z: 0.3, speed: 0.75, start: 1 },
    { z: 1.3, speed: -0.6, start: 4 },
    { z: 2.1, speed: 0.5, start: 7 },
    { z: 0.8, speed: -0.85, start: 9.5 },
    { z: 2.7, speed: 0.95, start: 5 },
  ];
  const span = 11;
  return {
    z: 6.6,
    boxes: walkers.map(() => "person"),
    draw(put, t) {
      for (let s = -1.7; s < 1.8; s += 0.62)
        for (let z = 0; z < 3; z += 0.13) for (let k = 0; k < 0.34; k += 0.07) put(s + k, 0, z, false, 0.75);
      walkers.forEach(({ z, speed, start }, w) => {
        const x = ((((start + t * speed) % span) + span) % span) - span / 2;
        const edge = clamp((span / 2 - Math.abs(x)) * 1.2);
        for (let i = 0; i < person.length; i += 3) put(x + person[i], person[i + 1], z, false, edge, edge > 0.6 ? w : -1);
        for (const leg of [-1, 1]) {
          const swing = Math.sin(t * 5 * Math.abs(speed) + w) * 0.26 * leg;
          for (let k = 0; k < 1; k += 0.05)
            for (const thick of [-0.045, 0, 0.045])
              put(x + swing * k + thick * (1 - k * 0.4) + leg * 0.07 * (1 - k), 0.76 * (1 - k), z, false, edge);
          /* Arms swing against the legs. */
          for (let k = 0; k < 1; k += 0.08) put(x - swing * 0.8 * k + leg * 0.25, 1.38 - 0.58 * k, z, false, edge);
        }
        /* Where they have just walked. */
        for (let k = 0.3; k < 3.4; k += 0.14) {
          const behind = x - Math.sign(speed) * k;
          if (Math.abs(behind) < span / 2) put(behind, 0.02, z, true, edge * (1 - k / 3.6));
        }
      });
    },
  };
}

function bell(): Landmark {
  const height = (x: number) => 5.6 * Math.exp((-x * x) / 9);
  return {
    z: 15,
    draw(put) {
      for (let x = -8; x <= 8.01; x += 0.32)
        for (let y = 0.12; y < height(x) - 0.12; y += 0.2) put(x, y, 0, false, Math.abs(x) < 3 ? 0.85 : 0.5);
      for (let x = -9; x <= 9; x += 0.03) put(x, height(x) + 0.05, 0, true, 1);
    },
  };
}

export function createRoad(canvas: HTMLCanvasElement, stops: HTMLElement[]) {
  const context = canvas.getContext("2d");
  if (!context || !stops.length) return null;
  const ctx = context;
  const theme = themes.wave;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const small = window.innerWidth < 1024;
  const landmarks = [buildings(), car(), clock(), crossing(), bell()].slice(0, stops.length);
  landmarks.forEach((mark, i) => (mark.z += i * GAP));

  /* The ground is laid down in rows, like the sweeps of a laser scanner. */
  const ground: number[] = []; // x, y, z, alpha
  const random = seeded(7);
  const end = (stops.length - 1) * GAP + VIEW + 8;
  for (let z = -22; z < end; z += small ? 1.3 : 0.9) {
    for (let u = 2.6; u < 34; u += (small ? 0.42 : 0.27) * (1 + u * 0.05))
      for (const side of [-1, 1]) {
        const x = side * (u + random() * 0.12);
        const rise = smooth(clamp((u - 7) / 16));
        const hill = 2.6 + 1.6 * Math.sin(z * 0.11 + side) + 1.5 * Math.sin(x * 0.33 + z * 0.06) + 0.5 * Math.sin(x * 0.9 - z * 0.3);
        ground.push(x, rise * hill, z, 0.34 + 0.4 * rise);
      }
    for (let k = 0; k < (small ? 1.3 : 0.9); k += 0.05) {
      ground.push(-2, 0, z + k, 0.95, 2, 0, z + k, 0.95);
      if ((((z + k) % 3) + 3) % 3 < 1.4) for (const x of [-0.06, -0.02, 0.02, 0.06]) ground.push(x, 0, z + k, 1);
    }
  }
  const points = new Float32Array(ground);
  /* Bend the ground along the road once, not on every frame. */
  for (let i = 0; i < points.length; i += 4) points[i] += bend(points[i + 2]);

  let width = 0, height = 0, ratio = 1, focal = 1, middle = 0, horizon = 0, wide = true;
  let font = "";
  let image = ctx.createImageData(1, 1);
  let pixels = new Uint32Array(image.data.buffer);
  const palette = new Uint32Array(ALPHAS * 2);
  [theme.point, theme.accent].forEach((hex, t) => {
    const [r, g, b] = rgb(hex);
    for (let a = 0; a < ALPHAS; a++)
      palette[t * ALPHAS + a] = ((Math.round(((a + 1) / ALPHAS) * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  });

  let raf = 0, last = 0, time = 0, cost = 0;
  let visible = false, skip = false;
  let detail = 1;
  let camera = NaN;
  let sway = 0, pointer = 0;
  const still = () => calm.matches || sceneState.paused;

  /* Where the reader is, as a distance along the road. */
  const wanted = () => {
    const line = window.innerHeight * (wide ? 0.5 : 0.68);
    const centres = stops.map((el) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2 - line;
    });
    const lastStop = centres.length - 1;
    if (centres[0] > 0) return calm.matches ? 0 : -clamp(centres[0] / window.innerHeight) * 16;
    if (centres[lastStop] <= 0) return lastStop * GAP + (calm.matches ? 0 : clamp(-centres[lastStop] / window.innerHeight) * 8);
    const i = centres.findIndex((c) => c > 0) - 1;
    const part = -centres[i] / (centres[i + 1] - centres[i]);
    /* Linger at each stop and travel between them. */
    return (i + (calm.matches ? Math.round(part) : smooth(clamp((part - 0.14) / 0.72)))) * GAP;
  };

  const draw = () => {
    pixels.fill(0);
    const w = canvas.width, h = canvas.height;
    const cx = bend(camera);
    const turn = (bend(camera + 9) - cx) / 9;
    const size = Math.max(1, ratio * (small ? 1.3 : 1.5));
    const bounds = new Map<number, number[]>();

    const plot = (x: number, y: number, z: number, accent: boolean, alpha: number, box: number, along = bend(z)) => {
      const d = z - camera;
      if (d < 0.7 || d > VIEW) return;
      const near = focal / d;
      const sx = middle + (x + along - cx - turn * d - sway * (1 - 9 / d) * 0.12) * near;
      const sy = horizon - (y - EYE) * near;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;
      if (box >= 0) {
        const b = bounds.get(box);
        if (!b) bounds.set(box, [sx, sy, sx, sy]);
        else {
          if (sx < b[0]) b[0] = sx;
          if (sy < b[1]) b[1] = sy;
          if (sx > b[2]) b[2] = sx;
          if (sy > b[3]) b[3] = sy;
        }
      }
      let a = alpha * clamp((VIEW - d) / 40) * clamp((d - 0.7) / 1.6);
      /* Fade out towards the text. */
      if (wide) a *= smooth(clamp((sx / width - 0.02) / 0.25));
      if (a < 0.05) return;
      const colour = palette[(accent ? ALPHAS : 0) + Math.min(ALPHAS - 1, Math.floor(a * ALPHAS))];
      const dot = Math.max(1, Math.min(4, Math.round(size * (0.7 + 5 / d))));
      const left = Math.round(sx * ratio), top = Math.round(sy * ratio);
      if (left + dot > w || top + dot > h) return;
      for (let row = top * w + left, stop = row + dot * w; row < stop; row += w)
        for (let k = 0; k < dot; k++) pixels[row + k] = colour;
    };

    const screen = (x: number, y: number, z: number) => {
      const d = z - camera;
      const near = focal / d;
      return [middle + (x + bend(z) - cx - turn * d - sway * (1 - 9 / d) * 0.12) * near, horizon - (y - EYE) * near];
    };
    const hide = (x0: number, y0: number, x1: number, y1: number, z: number) => {
      if (z - camera < 0.7) return;
      const [l, b] = screen(x0, y0, z), [r, t] = screen(x1, y1, z);
      const from = Math.round(clamp(l * ratio, 0, w)), to = Math.round(clamp(r * ratio, 0, w));
      const low = Math.round(clamp(b * ratio, 0, h));
      for (let y = Math.round(clamp(t * ratio, 0, h)); y < low; y++) pixels.fill(0, y * w + from, y * w + to);
    };

    for (let i = 0; i < points.length; i += 4) {
      const z = points[i + 2];
      if (z < camera) continue;
      if (z > camera + VIEW + 2) break;
      plot(points[i], points[i + 1], z, false, points[i + 3], -1, 0);
    }
    const labels: [string, number, number][] = [];
    /* Far to near. */
    for (let m = landmarks.length - 1; m >= 0; m--) {
      const mark = landmarks[m];
      if (mark.z - camera > VIEW || mark.z + 34 < camera) continue;
      const reading = Math.abs(camera - m * GAP) < 5;
      mark.draw(
        (x, y, z, accent, alpha, box = -1) => plot(x, y, mark.z + z, accent, alpha, reading ? box : -1),
        time,
        camera - m * GAP,
        (text, x, y, z) => {
          const d = mark.z + z - camera;
          if (!reading || d < 2) return;
          const [sx, sy] = screen(x, y, mark.z + z);
          labels.push([text, sx, sy]);
        },
        (x0, y0, x1, y1, z) => hide(x0, y0, x1, y1, mark.z + z),
      );
      if (reading) bounds.forEach((b, k) => labels.push([mark.boxes?.[k] ?? "", b[0], b[1]]));
    }

    ctx.putImageData(image, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = theme.accent;
    bounds.forEach((b) => ctx.strokeRect(b[0] - 5, b[1] - 5, b[2] - b[0] + 10, b[3] - b[1] + 10));
    const placed: number[][] = [];
    for (const [text, x, y] of labels) {
      const tag = ctx.measureText(text).width + 10;
      const left = clamp(x - 6, 0, width - tag);
      const top = Math.max(0, y - 24);
      /* Two people passing share one label. */
      if (placed.some(([px, py, pw]) => left < px + pw && px < left + tag && Math.abs(py - top) < 18)) continue;
      placed.push([left, top, tag]);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(left, top, tag, 18);
      ctx.fillStyle = "#1c0a04";
      ctx.fillText(text, left + 5, top + 9.5);
    }
  };

  const tick = (stamp: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const target = wanted();
    if (Number.isNaN(camera)) camera = target;
    const moving = Math.abs(target - camera) > 0.01;
    raf = requestAnimationFrame(tick);
    /* Slow devices draw every other frame. */
    skip = cost > 9 && !skip;
    if (skip) return;
    const dt = last ? Math.min(0.05, (stamp - last) / 1000) : 0.016;
    last = stamp;
    if (!still()) time += dt;
    camera = calm.matches || !moving ? target : camera + (target - camera) * (1 - Math.exp(-7 * dt));
    sway += ((still() ? 0 : pointer) - sway) * (1 - Math.exp(-4 * dt));
    const started = performance.now();
    try {
      draw();
    } catch (error) {
      visible = false;
      console.warn("Road stopped:", error);
    }
    cost += (Math.min(30, performance.now() - started) - cost) * 0.05;
    /* A slow device gets a coarser picture instead of a stuttering one. */
    if (cost > 8 && detail === 1) {
      detail = 0.65;
      cost = 0;
      resize();
    }
    if (!visible || (still() && !moving)) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  function wake() {
    if (raf || !visible) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wide = window.innerWidth >= 1024;
    /* Large windows get fewer pixels per point, so the cost stays level. */
    ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.3e6 / Math.max(1, width * height))) * detail;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    image = ctx.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
    focal = wide ? Math.min(window.innerWidth * 0.52, height * 0.85) : Math.min(width * 0.85, height * 0.95);
    middle = width * (wide ? 0.58 : 0.5);
    horizon = height * (wide ? 0.5 : 0.52);
    font = `600 12px ${getComputedStyle(canvas).fontFamily}`;
    wake();
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "touch") pointer = (e.clientX / window.innerWidth) * 2 - 1;
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
    /* Merely touching the edge of the window doesn't count as visible. */
  }, { rootMargin: "-1px" });
  sight.observe(canvas);
  listeners.add(wake);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    visible = false;
    sizes.disconnect();
    sight.disconnect();
    listeners.delete(wake);
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("pointermove", onPointer);
  };
}
