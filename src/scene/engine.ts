import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  PerspectiveCamera,
  Points,
  Scene,
  Sphere,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import {
  cat,
  crowd,
  face,
  graph,
  hand,
  landscape,
  pages,
  star,
  town,
  type Frame,
  type Shape,
} from "./shapes";
import { sceneState } from "./state";
import { themes, type SceneName } from "./themes";

/*
 * The graphics card places, rotates, fades and morphs the points. The CPU only
 * animates the shape on screen, and most shapes need little or no animation.
 */
const vertexShader = /* glsl */ `
  attribute float aTintA, aAlphaA, aTintB, aAlphaB;
  attribute vec3 aPosB;
  attribute vec4 aSeed;
  uniform vec4 uTurnA, uTurnB;   /* cos, sin of spin; cos, sin of tilt */
  uniform vec4 uPlaceA, uPlaceB; /* scale, x, y, 1 when full width */
  uniform float uMix, uGather, uSize, uAspect, uPush;
  uniform vec2 uPointer;
  varying float vTint, vAlpha;

  vec4 place(vec3 p, vec4 turn, vec4 at) {
    float x = p.x * turn.x + p.z * turn.y;
    float z = p.z * turn.x - p.x * turn.y;
    float depth = p.y * turn.w + z * turn.z;
    /* The far side fades, which makes the cloud read as solid. */
    float fade = mix(0.22 + 0.78 * clamp(depth * 0.75 + 0.6, 0.0, 1.0), 1.0, at.w);
    return vec4(x * at.x + at.y, (p.y * turn.z - z * turn.w) * at.x + at.z, depth * at.x, fade);
  }

  void main() {
    vec4 a = place(position, uTurnA, uPlaceA);
    vec4 b = place(aPosB, uTurnB, uPlaceB);
    float m = smoothstep(0.0, 1.0, uMix * 1.5 - aSeed.w * 0.5);
    float loose = sin(m * 3.14159) * 0.55 + (1.0 - uGather) * 3.5;
    vec3 p = mix(a.xyz, b.xyz, m) + aSeed.xyz * vec3(1.0, 1.0, 0.5) * loose;

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * view;
    /* Points move out of the way of the pointer. */
    vec2 away = clip.xy / clip.w - uPointer;
    away.x *= uAspect;
    float d = length(away);
    vec2 push = away / max(d, 0.001) * smoothstep(0.24, 0.0, d) * 0.09 * uPush;
    push.x /= uAspect;
    clip.xy += push * clip.w;
    gl_Position = clip;

    vTint = mix(aTintA, aTintB, m);
    vAlpha = mix(aAlphaA * a.w, aAlphaB * b.w, m) * uGather;
    gl_PointSize = uSize * (1.0 + vTint * 0.25) * 6.4 / -view.z;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uPointA, uAccentA, uPointB, uAccentB;
  uniform float uEdge;
  varying float vTint, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = (1.0 - smoothstep(0.4, 0.5, d)) * vAlpha;
    if (alpha < 0.02) discard;
    /* Colour depends on which section is behind this pixel. */
    vec3 color = gl_FragCoord.y < uEdge
      ? mix(uPointB, uAccentB, vTint)
      : mix(uPointA, uAccentA, vTint);
    gl_FragColor = vec4(color, alpha);
  }
`;

const rgb = (hex: string) =>
  new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

const CAMERA_Z = 6.4;
const HALF_HEIGHT = CAMERA_Z * Math.tan((16 * Math.PI) / 180);
const MAX_LABELS = 9;
/* Pixel densities to step down through when frames run late. */
const DENSITY = [2, 1.5, 1];

type Actor = {
  shape: Shape;
  pos: BufferAttribute;
  tint: BufferAttribute;
  alpha: BufferAttribute;
  turn: Vector4;
  place: Vector4;
};

export async function startScene(
  canvas: HTMLCanvasElement,
  overlay: HTMLElement,
  signal: AbortSignal,
) {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
  const names = sections.map((s) => s.dataset.scene as SceneName);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const modest = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
  const count = modest ? 5000 : 8000;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, stencil: false, depth: false });
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  const makers: Record<SceneName, () => Shape> = {
    landscape: () => landscape(count),
    town: () => town(count),
    pages: () => pages(count),
    cat: () => cat(count),
    crowd: () => crowd(count),
    hand: () => hand(count),
    star: () => star(count),
    graph: () => graph(count),
    face: () => face(count),
    wave: () => hand(count, true),
  };
  const colors = names.map((name) => ({
    point: rgb(themes[name].point),
    accent: rgb(themes[name].accent),
  }));

  /* Shapes are built on first use, or earlier when the browser is idle. */
  const actors: (Actor | undefined)[] = names.map(() => undefined);
  const actor = (index: number): Actor => {
    let a = actors[index];
    if (!a) {
      const shape = makers[names[index]]();
      const buffer = (data: Float32Array, size: number, changes?: boolean) => {
        const attribute = new BufferAttribute(data, size);
        if (changes) attribute.setUsage(DynamicDrawUsage);
        return attribute;
      };
      a = actors[index] = {
        shape,
        pos: buffer(shape.pos, 3, shape.dirty.pos),
        tint: buffer(shape.tint, 1, shape.dirty.look),
        alpha: buffer(shape.alpha, 1, shape.dirty.look),
        turn: new Vector4(1, 0, 1, 0),
        place: new Vector4(1, 0, 0, 0),
      };
    }
    return a;
  };

  /* Fixed random offsets that scatter points while they travel. */
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = i % 4 === 3 ? Math.random() : Math.random() * 2 - 1;

  const geometry = new BufferGeometry();
  geometry.boundingSphere = new Sphere(); // Never culled, so skip measuring it.
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 4));
  const uniforms = {
    uTurnA: { value: new Vector4() },
    uTurnB: { value: new Vector4() },
    uPlaceA: { value: new Vector4() },
    uPlaceB: { value: new Vector4() },
    uMix: { value: 0 },
    uGather: { value: 0 },
    uSize: { value: 3 },
    uAspect: { value: 1 },
    uPointer: { value: new Vector2(9, 9) },
    uPush: { value: 0 },
    uPointA: { value: new Vector3() },
    uAccentA: { value: new Vector3() },
    uPointB: { value: new Vector3() },
    uAccentB: { value: new Vector3() },
    uEdge: { value: -1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const cloud = new Points(geometry, material);
  cloud.frustumCulled = false;
  scene.add(cloud);

  let shownA = -1;
  let shownB = -1;
  const show = (a: number, b: number) => {
    if (a !== shownA) {
      const from = actor(a);
      geometry.setAttribute("position", from.pos);
      geometry.setAttribute("aTintA", from.tint);
      geometry.setAttribute("aAlphaA", from.alpha);
      shownA = a;
    }
    if (b !== shownB) {
      const to = actor(b);
      geometry.setAttribute("aPosB", to.pos);
      geometry.setAttribute("aTintB", to.tint);
      geometry.setAttribute("aAlphaB", to.alpha);
      shownB = b;
    }
  };

  const labels = Array.from({ length: MAX_LABELS }, () => {
    const el = document.createElement("div");
    const text = document.createElement("span");
    el.className = "detection";
    el.append(text);
    overlay.append(el);
    return { el, text, css: "", label: "" };
  });

  let width = 1;
  let height = 1;
  let wideLayout = true;
  let level = 0;
  let dot = 3;
  /* Section positions are cached, so scrolling never forces a layout. */
  let tops: number[] = [];
  let bottoms: number[] = [];
  const measure = () => {
    const rects = sections.map((s) => s.getBoundingClientRect());
    tops = rects.map((r) => r.top + window.scrollY);
    bottoms = rects.map((r) => r.bottom + window.scrollY);
  };
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wideLayout = width >= 768;
    const ratio = Math.min(window.devicePixelRatio, DENSITY[level]);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = camera.aspect;
    dot = ratio * Math.max(2.1, Math.min(3.4, height / 300)) * (modest && wideLayout ? 1.2 : 1);
    measure();
  };

  /* Animate one shape and work out where it sits in the viewport. */
  const animate = (index: number, frame: Frame, redraw: boolean) => {
    const a = actor(index);
    const { shape } = a;
    if (redraw) {
      shape.update(frame);
      if (shape.dirty.pos) a.pos.needsUpdate = true;
      if (shape.dirty.look) a.tint.needsUpdate = a.alpha.needsUpdate = true;
    }
    const halfWidth = HALF_HEIGHT * camera.aspect;
    const fit = shape.wide
      ? 1
      : shape.size * (wideLayout ? Math.min(1.08, halfWidth / 2.5) : Math.min(0.6, halfWidth / 1.5));
    const spin = shape.spin(frame);
    a.turn.set(Math.cos(spin), Math.sin(spin), Math.cos(shape.tilt), Math.sin(shape.tilt));
    a.place.set(
      fit,
      shape.wide || !wideLayout ? 0 : halfWidth * 0.46,
      shape.wide || wideLayout ? 0 : HALF_HEIGHT * 0.5,
      shape.wide ? 1 : 0,
    );
  };

  /* Boxes are measured from the points themselves, so they always fit. */
  const bounds = new Float32Array(MAX_LABELS * 4);
  const screen = [0, 0];
  const project = ({ turn, place }: Actor, px: number, py: number, pz: number) => {
    const x = px * turn.x + pz * turn.y;
    const z = pz * turn.x - px * turn.y;
    const depth = (py * turn.w + z * turn.z) * place.x;
    const s = ((height / 2) * CAMERA_Z) / HALF_HEIGHT / (CAMERA_Z - depth);
    screen[0] = width / 2 + (x * place.x + place.y) * s;
    screen[1] = height / 2 - ((py * turn.z - z * turn.w) * place.x + place.z) * s;
  };
  let overlayCss = "";
  const drawLabels = (index: number, opacity: number) => {
    const theme = themes[names[index]];
    const css = `opacity:${opacity.toFixed(2)};color:${theme.ink};--label-ink:${theme.ink};--label-bg:${theme.bg}`;
    if (css !== overlayCss) overlay.style.cssText = overlayCss = css;
    if (opacity < 0.01) return;
    const a = actor(index);
    const { shape } = a;
    if (shape.boxes.length) {
      for (let k = 0; k < bounds.length; k++) bounds[k] = k % 4 < 2 ? 1e9 : -1e9;
      /* A third of the points is plenty to find the outline. */
      for (let i = 0; i < count; i += 3) {
        const g = shape.group[i];
        if (g < 0) continue;
        project(a, shape.pos[i * 3], shape.pos[i * 3 + 1], shape.pos[i * 3 + 2]);
        const b = g * 4;
        if (screen[0] < bounds[b]) bounds[b] = screen[0];
        if (screen[1] < bounds[b + 1]) bounds[b + 1] = screen[1];
        if (screen[0] > bounds[b + 2]) bounds[b + 2] = screen[0];
        if (screen[1] > bounds[b + 3]) bounds[b + 3] = screen[1];
      }
    }
    for (let k = 0; k < MAX_LABELS; k++) {
      const item = labels[k];
      const box = shape.boxes[k];
      const pin = shape.boxes.length ? undefined : shape.pins[k];
      let next = "visibility:hidden";
      if (box) {
        const x = Math.round(bounds[k * 4]) - 7;
        const y = Math.round(bounds[k * 4 + 1]) - 7;
        const w = Math.round(bounds[k * 4 + 2]) + 7 - x;
        const h = Math.round(bounds[k * 4 + 3]) + 7 - y;
        if (w > 30)
          next = `visibility:visible;transform:translate(${x}px,${y}px);width:${w}px;height:${h}px;border-width:2px`;
      } else if (pin) {
        project(a, ...pin.at);
        next = `visibility:visible;transform:translate(${Math.round(screen[0]) + 14}px,${Math.round(screen[1]) - 12}px)`;
      }
      if (next !== item.css) item.el.style.cssText = item.css = next;
      const label = (box ?? pin)?.label ?? "";
      if (label !== item.label) item.text.textContent = item.label = label;
    }
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = 1 - (e.clientY / height) * 2;
    pointer.inside = true;
  };
  const onLeave = () => {
    pointer.inside = false;
  };

  /* Drop pixel density, then animation rate, if this device can't keep up. */
  let slow = 0;
  let tick = 0;
  const adapt = (gap: number) => {
    if (gap > 250 || level >= DENSITY.length) return;
    slow = Math.max(0, slow + (gap > 22 ? 1 : -0.5));
    if (slow < 30) return;
    slow = 0;
    while (++level < DENSITY.length && DENSITY[level] >= window.devicePixelRatio);
    if (level < DENSITY.length) resize();
  };

  let time = 0;
  let last = performance.now();
  let owed = 0;
  let intro = calm.matches ? 1 : 0;
  let raf = 0;

  const render = (now: number) => {
    raf = requestAnimationFrame(render);
    const gap = now - last;
    const dt = Math.min(0.05, gap / 1000);
    last = now;

    const y = window.scrollY;
    let current = 0;
    for (let i = 1; i < tops.length; i++) if (tops[i] <= y + 0.5) current = i;
    const next = current + 1 < sections.length ? current + 1 : -1;
    const nextTop = next < 0 ? Infinity : tops[next] - y;
    /* Nothing to draw while the experience panel covers the viewport. */
    if (bottoms[current] <= y && nextTop >= height) return;
    adapt(gap);

    const still = calm.matches || sceneState.paused;
    if (!still) time += dt;
    const follow = 1 - Math.exp(-6 * dt);
    const active = pointer.inside && !still;
    pointer.sx += ((active ? pointer.x : 0) - pointer.sx) * follow;
    pointer.sy += ((active ? pointer.y : 0) - pointer.sy) * follow;
    uniforms.uPush.value += ((active ? 1 : 0) - uniforms.uPush.value) * follow;
    if (pointer.inside) uniforms.uPointer.value.set(pointer.x, pointer.y);

    const reach = next < 0 ? 0 : clamp(1 - nextTop / height);
    let mix = smooth(clamp((reach - 0.12) / 0.76));
    if (calm.matches) mix = mix < 0.5 ? 0 : 1;
    if (intro < 1) intro = Math.min(1, intro + dt / 1.4);

    const a = mix < 1 ? current : next;
    const b = mix > 0 ? next : current;
    owed += dt;
    const redraw = level < DENSITY.length || ++tick % 2 === 0 || a !== shownA || b !== shownB;
    const frame: Frame = { t: time, dt: owed, step: still ? 0 : owed, px: pointer.sx, py: pointer.sy };
    animate(a, frame, redraw);
    if (b !== a) animate(b, frame, redraw);
    if (redraw) owed = 0;
    show(a, b);

    const A = actor(a), B = actor(b);
    uniforms.uTurnA.value.copy(A.turn);
    uniforms.uTurnB.value.copy(B.turn);
    uniforms.uPlaceA.value.copy(A.place);
    uniforms.uPlaceB.value.copy(B.place);
    uniforms.uMix.value = a === b ? 0 : mix;
    uniforms.uGather.value = 1 - (1 - intro) ** 3;
    const sizeA = A.shape.wide ? 1.45 : 1;
    const sizeB = B.shape.wide ? 1.45 : 1;
    uniforms.uSize.value = dot * (sizeA + (sizeB - sizeA) * mix);
    const below = next < 0 ? current : next;
    uniforms.uPointA.value.copy(colors[current].point);
    uniforms.uAccentA.value.copy(colors[current].accent);
    uniforms.uPointB.value.copy(colors[below].point);
    uniforms.uAccentB.value.copy(colors[below].accent);
    uniforms.uEdge.value = next < 0 ? -1 : (height - nextTop) * renderer.getPixelRatio();

    drawLabels(mix < 0.5 ? a : b, clamp(1 - Math.min(mix, 1 - mix) * 14) * uniforms.uGather.value);
    renderer.render(scene, camera);
  };

  const whenIdle = (task: () => void) =>
    "requestIdleCallback" in window ? window.requestIdleCallback(task) : setTimeout(task, 200);
  const buildAhead = () => {
    const missing = actors.findIndex((a) => !a);
    if (missing < 0 || signal.aborted) return;
    actor(missing);
    whenIdle(buildAhead);
  };

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(document.body);
  const stop = () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    overlay.replaceChildren();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
  signal.addEventListener("abort", stop, { once: true });

  /* Compile shaders in the background instead of freezing the first frame. */
  show(0, 0);
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) return;

  window.addEventListener("pointermove", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  last = performance.now();
  raf = requestAnimationFrame(render);
  whenIdle(buildAhead);
}
