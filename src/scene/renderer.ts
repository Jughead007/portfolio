import { cat, crowd, face, graph, hand, star, town, type Frame, type Shape } from "./shapes";
import { listeners, sceneState } from "./state";
import { themes, type SceneName } from "./themes";

/*
 * Draws the point cloud on an ordinary 2D canvas. There is deliberately no
 * WebGL here: nothing to compile, no graphics memory and no context to lose.
 */
const makers: Record<SceneName, (count: number) => Shape> = {
  town,
  cat,
  crowd,
  hand,
  star,
  graph,
  face,
  wave: (count) => hand(count, true),
};

const CAMERA = 6.4;
const MORPH_SECONDS = 0.9;
/* Steps in the colour table: point to accent colour, and faint to solid. */
const TINTS = 6;
const ALPHAS = 16;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const blend = (a: number[], b: number[], m: number) => a.map((v, i) => v + (b[i] - v) * m);

export function createCloud(canvas: HTMLCanvasElement, first: SceneName) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const count = window.innerWidth < 768 ? 2000 : 3600;

  const shapes = new Map<SceneName, Shape>();
  const shapeFor = (name: SceneName) => {
    let shape = shapes.get(name);
    if (!shape) shapes.set(name, (shape = makers[name](count)));
    return shape;
  };

  let name = first;
  /* Where every point was drawn last, and where it was when a morph began. */
  const now = new Float32Array(count * 5); // x, y, z, tint, alpha
  const from = new Float32Array(count * 5);
  const scatter = new Float32Array(count * 3).map(() => Math.random() * 2 - 1);
  const swatch = new Uint8Array(count);
  const palette = new Uint32Array(TINTS * ALPHAS);
  const xy = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    now[i * 5] = scatter[i * 3] * 2.4;
    now[i * 5 + 1] = scatter[i * 3 + 1] * 1.8;
  }
  from.set(now);

  let width = 0;
  let height = 0;
  let ratio = 1;
  let unit = 1;
  let font = "";
  /* All dots are written into this one image, then drawn in a single call. */
  let image = ctx.createImageData(1, 1);
  let pixels = new Uint32Array(image.data.buffer);
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    image = ctx.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
    unit = Math.min(width / 3, height / 2.95);
    font = `600 13px ${getComputedStyle(canvas).fontFamily}`;
    wake();
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  /* Left, top, right and bottom of up to 16 boxes. */
  const bounds = new Float32Array(64);
  let colours = { point: rgb(themes[first].point), accent: rgb(themes[first].accent) };
  let fromColours = colours;
  let shown = colours;
  let morph = calm.matches ? 1 : 0;
  let time = 0;
  let last = 0;
  let raf = 0;
  let visible = false;
  let awakeUntil = 0;
  let cost = 0;
  let skip = false;

  const still = () => calm.matches || sceneState.paused;

  const drawLabel = (text: string, x: number, y: number, ink: string, bg: string) => {
    const w = ctx.measureText(text).width + 12;
    const left = Math.min(Math.max(0, x), width - w);
    const top = Math.max(0, y);
    ctx.fillStyle = ink;
    ctx.fillRect(left, top, w, 20);
    ctx.fillStyle = bg;
    ctx.fillText(text, left + 6, top + 10.5);
  };

  const draw = (dt: number) => {
    const shape = shapeFor(name);
    const theme = themes[name];
    const step = still() ? 0 : dt;
    time += step;
    const follow = 1 - Math.exp(-6 * dt);
    pointer.sx += ((still() ? 0 : pointer.x) - pointer.sx) * follow;
    pointer.sy += ((still() ? 0 : pointer.y) - pointer.sy) * follow;
    const frame: Frame = { t: time, dt, step, px: pointer.sx, py: pointer.sy };
    shape.update(frame);

    if (morph < 1) morph = calm.matches ? 1 : Math.min(1, morph + dt / MORPH_SECONDS);
    const spin = shape.spin(frame);
    const cy = Math.cos(spin), sy = Math.sin(spin);
    const cx = Math.cos(shape.tilt), sx = Math.sin(shape.tilt);
    const { pos, tint, alpha } = shape;
    const scale = shape.size;

    for (let i = 0; i < count; i++) {
      const o = i * 3, n = i * 5;
      const x0 = pos[o] * cy + pos[o + 2] * sy;
      const z0 = pos[o + 2] * cy - pos[o] * sy;
      let x = x0 * scale;
      let y = (pos[o + 1] * cx - z0 * sx) * scale;
      let z = (pos[o + 1] * sx + z0 * cx) * scale;
      let t = tint[i];
      /* The far side fades, which makes the cloud read as solid. */
      let a = alpha[i] * (0.25 + 0.75 * clamp(z * 0.75 + 0.6));
      if (morph < 1) {
        const m = smooth(clamp(morph * 1.4 - ((i * 0.618) % 1) * 0.4));
        const loose = Math.sin(m * Math.PI) * 0.35;
        x = from[n] + (x - from[n]) * m + scatter[o] * loose;
        y = from[n + 1] + (y - from[n + 1]) * m + scatter[o + 1] * loose;
        z = from[n + 2] + (z - from[n + 2]) * m;
        t = from[n + 3] + (t - from[n + 3]) * m;
        a = from[n + 4] + (a - from[n + 4]) * m;
      }
      now[n] = x;
      now[n + 1] = y;
      now[n + 2] = z;
      now[n + 3] = t;
      now[n + 4] = a;
      const near = CAMERA / (CAMERA - z);
      xy[o] = width / 2 + x * unit * near;
      xy[o + 1] = height / 2 - y * unit * near;
      xy[o + 2] = near;
      swatch[i] =
        a < 0.04 ? 255 : Math.round(t * (TINTS - 1)) * ALPHAS + Math.min(ALPHAS - 1, Math.floor(a * ALPHAS));
    }

    const mix = smooth(morph);
    shown = {
      point: blend(fromColours.point, colours.point, mix),
      accent: blend(fromColours.accent, colours.accent, mix),
    };

    for (let t = 0; t < TINTS; t++) {
      const [r, g, b] = blend(shown.point, shown.accent, t / (TINTS - 1)).map(Math.round);
      for (let a = 0; a < ALPHAS; a++)
        palette[t * ALPHAS + a] =
          ((Math.round(((a + 1) / ALPHAS) * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }

    pixels.fill(0);
    const w = canvas.width, h = canvas.height;
    const dot = Math.max(1.7, Math.min(2.9, unit / 75)) * ratio;
    for (let i = 0; i < count; i++) {
      if (swatch[i] === 255) continue;
      const o = i * 3;
      const size = Math.max(1, Math.round(dot * xy[o + 2] * (swatch[i] >= ALPHAS * 3 ? 1.2 : 1)));
      const left = Math.round(xy[o] * ratio - size / 2);
      const top = Math.round(xy[o + 1] * ratio - size / 2);
      if (left < 0 || top < 0 || left + size > w || top + size > h) continue;
      const colour = palette[swatch[i]];
      for (let row = top * w + left, end = row + size * w; row < end; row += w)
        for (let k = 0; k < size; k++) pixels[row + k] = colour;
    }
    ctx.putImageData(image, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    if (morph < 1) return;
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2;
    if (shape.boxes.length) {
      /* Boxes are measured from the points, so they always fit. */
      for (let k = 0; k < bounds.length; k++) bounds[k] = k % 4 < 2 ? 1e9 : -1e9;
      for (let i = 0; i < count; i++) {
        if (shape.group[i] < 0) continue;
        const x = xy[i * 3], y = xy[i * 3 + 1], b = shape.group[i] * 4;
        if (x < bounds[b]) bounds[b] = x;
        if (y < bounds[b + 1]) bounds[b + 1] = y;
        if (x > bounds[b + 2]) bounds[b + 2] = x;
        if (y > bounds[b + 3]) bounds[b + 3] = y;
      }
      shape.boxes.forEach(({ label }, g) => {
        const x0 = bounds[g * 4], y0 = bounds[g * 4 + 1];
        const x1 = bounds[g * 4 + 2], y1 = bounds[g * 4 + 3];
        if (x1 - x0 < 16) return;
        ctx.strokeStyle = theme.ink;
        ctx.strokeRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12);
        drawLabel(label, x0 - 7, y0 - 26, theme.ink, theme.bg);
      });
    } else {
      shape.pins.forEach(({ label, at: [px, py, pz] }) => {
        const x = px * cy + pz * sy;
        const z = pz * cy - px * sy;
        const near = CAMERA / (CAMERA - (py * sx + z * cx) * scale);
        drawLabel(
          label,
          width / 2 + x * scale * unit * near + 14,
          height / 2 - (py * cx - z * sx) * scale * unit * near - 10,
          theme.ink,
          theme.bg,
        );
      });
    }
  };

  const tick = (stamp: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    /* With motion off, draw only while something is settling. */
    if (still() && morph >= 1 && stamp > awakeUntil) return;
    raf = requestAnimationFrame(tick);
    /* Slow devices draw every other frame. */
    skip = cost > 9 && !skip;
    if (skip) return;
    const dt = last ? Math.min(0.05, (stamp - last) / 1000) : 0.016;
    last = stamp;
    const started = performance.now();
    try {
      draw(dt);
    } catch (error) {
      cancelAnimationFrame(raf);
      visible = false;
      console.warn("Point cloud stopped:", error);
      return;
    }
    cost += (performance.now() - started - cost) * 0.1;
  };

  function wake() {
    awakeUntil = performance.now() + 1500;
    if (!raf && visible) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch" || !visible) return;
    const box = canvas.getBoundingClientRect();
    pointer.x = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / (box.width / 2)));
    pointer.y = Math.max(-1, Math.min(1, -(e.clientY - box.top - box.height / 2) / (box.height / 2)));
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  sight.observe(canvas);
  listeners.add(wake);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pointermove", onPointer, { passive: true });
  resize();

  /* Build the other shapes one by one in idle time, so none is built mid-spin. */
  const later = (job: () => void) =>
    "requestIdleCallback" in window ? window.requestIdleCallback(job, { timeout: 2000 }) : setTimeout(job, 200);
  let gone = false;

  return {
    prepare(names: SceneName[]) {
      const next = names.find((n) => !shapes.has(n));
      if (gone || !next) return;
      later(() => {
        if (gone) return;
        shapeFor(next);
        this.prepare(names);
      });
    },
    show(next: SceneName) {
      if (next === name) return;
      from.set(now);
      fromColours = shown;
      colours = { point: rgb(themes[next].point), accent: rgb(themes[next].accent) };
      name = next;
      morph = 0;
      wake();
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      visible = false;
      sizes.disconnect();
      sight.disconnect();
      listeners.delete(wake);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pointermove", onPointer);
    },
  };
}
