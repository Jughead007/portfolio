"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { projects } from "@/data/portfolio";

const ROW = 46;
const COUNT = projects.length;
/* The names sit around a cylinder, this many radians apart. */
const TURN = 0.44;
const RADIUS = ROW / Math.sin(TURN);
/* A slightly loose spring, so the reel rocks once as it clicks into place. */
const PULL = 150;
const DRAG = 17;
/* Seconds a flicked reel takes to lose most of its speed. */
const COAST = 0.55;

const mod = (v: number) => ((v % COUNT) + COUNT) % COUNT;
/* Shortest way round the reel, from -COUNT / 2 to COUNT / 2. */
const around = (v: number) => mod(v + COUNT / 2) - COUNT / 2;

const rowStyle = (distance: number): CSSProperties => {
  const angle = distance * TURN;
  const facing = Math.cos(angle);
  const hidden = Math.abs(angle) > 1.45;
  return {
    visibility: hidden ? "hidden" : "visible",
    opacity: Number((0.12 + 0.88 * Math.max(0, facing) ** 4).toFixed(3)),
    transform: `translate3d(0, ${(Math.sin(angle) * RADIUS).toFixed(2)}px, 0) scaleY(${Math.max(0, facing).toFixed(4)})`,
  };
};
const digitStyle = (distance: number): CSSProperties => ({
  transform: `translate3d(0, ${(distance * 1.5).toFixed(3)}em, 0)`,
});

/*
 * Project names on a reel, like a slot machine: it has weight, coasts when
 * flicked, clicks into place and has no end. Position is counted in rows and
 * keeps growing as the reel goes round.
 */
export default function ProjectDrum({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (index: number) => void;
}) {
  const drum = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const digits = useRef<(HTMLSpanElement | null)[]>([]);
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  });

  const reel = useRef({
    at: 0,
    speed: 0,
    target: 0,
    mode: "rest" as "rest" | "settle" | "coast" | "drag",
    shown: 0,
    raf: 0,
    last: 0,
  });
  const drag = useRef({ id: -1, y: 0, from: 0, time: 0, moved: false });

  const run = useRef(() => {});
  useEffect(() => {
    const r = reel.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const show = (row: number) => {
      const index = mod(Math.round(row));
      if (index === r.shown) return;
      r.shown = index;
      select.current(index);
    };
    const paint = () => {
      rows.current.forEach((row, i) => row && Object.assign(row.style, rowStyle(around(i - r.at))));
      digits.current.forEach((digit, i) => digit && Object.assign(digit.style, digitStyle(around(i - r.at))));
    };
    const frame = (now: number) => {
      const dt = r.last ? Math.min(0.04, (now - r.last) / 1000) : 1 / 60;
      r.last = now;
      if (calm.matches && r.mode !== "drag") {
        if (r.mode === "coast") r.target = Math.round(r.at);
        r.at = r.target;
        r.speed = 0;
      }
      /* Small fixed steps feel the same on 60 Hz and 144 Hz screens. */
      const steps = Math.ceil(dt * 240);
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        if (r.mode === "coast") {
          r.speed *= Math.exp(-h / COAST);
          r.at += r.speed * h;
          if (Math.abs(r.speed) < 3.2) {
            r.target = Math.round(r.at + r.speed * 0.14);
            r.mode = "settle";
          }
        } else if (r.mode === "settle") {
          r.speed += ((r.target - r.at) * PULL - r.speed * DRAG) * h;
          r.at += r.speed * h;
        }
      }
      /* Swap the project as its name arrives, not for every name flying past. */
      if (r.mode === "settle" && Math.abs(r.target - r.at) < 1.6) show(r.target);
      if (r.mode === "drag" && Math.abs(r.speed) < 5) show(r.at);
      const settled = Math.abs(r.target - r.at) < 0.002 && Math.abs(r.speed) < 0.02;
      if (r.mode === "settle" && settled && Number.isInteger(r.target)) {
        r.at = r.target = mod(r.target);
        r.speed = 0;
        r.mode = "rest";
      }
      paint();
      r.raf = r.mode === "rest" ? 0 : requestAnimationFrame(frame);
    };
    run.current = () => {
      if (r.raf) return;
      r.last = 0;
      r.raf = requestAnimationFrame(frame);
    };

    /*
     * The wheel turns the reel directly and stops at the first and last
     * project. The next push after that scrolls the page, so nobody gets stuck.
     */
    let lastWheel = 0;
    let rest: ReturnType<typeof setTimeout>;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const now = performance.now();
      const fresh = now - lastWheel > 220;
      const way = Math.sign(e.deltaY);
      if (r.mode !== "settle") r.target = Math.round(r.at);
      const first = Math.floor(Math.round(r.target) / COUNT) * COUNT;
      const limit = way > 0 ? first + COUNT - 1 : first;
      if (fresh && Math.abs(r.target - limit) < 0.01) return;
      e.preventDefault();
      lastWheel = now;
      const amount = Math.min(1, Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100));
      const next = r.target + way * amount;
      r.target = way > 0 ? Math.min(limit, next) : Math.max(limit, next);
      r.mode = "settle";
      clearTimeout(rest);
      rest = setTimeout(() => {
        if (r.mode !== "settle") return;
        /* A short push still counts as one. */
        const lean = Number.isInteger(r.target) ? 0 : way * 0.25;
        r.target = Math.min(first + COUNT - 1, Math.max(first, Math.round(r.target + lean)));
        run.current();
      }, 110);
      run.current();
    };

    const el = drum.current;
    el?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(r.raf);
      r.raf = 0;
      clearTimeout(rest);
      el?.removeEventListener("wheel", onWheel);
    };
  }, []);

  const turnTo = (row: number) => {
    const r = reel.current;
    r.target = row;
    r.mode = "settle";
    run.current();
  };
  const heading = () => {
    const r = reel.current;
    return Math.round(r.mode === "settle" ? r.target : r.at);
  };
  const step = (by: number) => turnTo(heading() + by);
  const go = (index: number) => turnTo(heading() + Math.round(around(index - heading())));

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button || drag.current.id !== -1) return;
    drag.current = { id: e.pointerId, y: e.clientY, from: reel.current.at, time: e.timeStamp, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const r = reel.current;
    if (e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.abs(e.clientY - d.y) < 5) return;
      d.moved = true;
      d.y = e.clientY;
      d.from = r.at;
      d.time = e.timeStamp;
      r.speed = 0;
      r.mode = "drag";
      e.currentTarget.setPointerCapture(e.pointerId);
      run.current();
      return;
    }
    const at = d.from - (e.clientY - d.y) / ROW;
    const dt = Math.max(1, e.timeStamp - d.time) / 1000;
    r.speed += ((at - r.at) / dt - r.speed) * Math.min(1, dt * 30);
    r.at = at;
    d.time = e.timeStamp;
  };
  const onPointerEnd = (e: ReactPointerEvent) => {
    const d = drag.current;
    const r = reel.current;
    if (e.pointerId !== d.id) return;
    d.id = -1;
    if (!d.moved) return;
    /* Holding still before letting go means "stop here". */
    if (e.timeStamp - d.time > 90) r.speed = 0;
    r.speed = Math.max(-26, Math.min(26, r.speed));
    r.mode = "coast";
    run.current();
  };
  /* Letting go after a drag is not a click on the name underneath. */
  const onClickCapture = (e: MouseEvent) => {
    if (!drag.current.moved) return;
    drag.current.moved = false;
    if (e.detail) e.stopPropagation();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const moves: Record<string, () => void> = {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      Home: () => go(0),
      End: () => go(COUNT - 1),
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    moves[e.key]();
    rows.current[mod(reel.current.target)]?.focus({ preventScroll: true });
  };

  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-full border border-current transition-colors hover:bg-[var(--ink)] hover:text-[var(--bg)]";

  return (
    <div className="max-w-md">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold leading-[1.5]" id="projects-title">
          Projects
        </h2>
        <p className="flex text-lg font-medium leading-[1.5]">
          <span className="sr-only">
            Project {selected + 1} of {projects.length}
          </span>
          <span aria-hidden className="relative inline-block h-[1.5em] w-[0.7em] overflow-hidden">
            {projects.map((project, i) => (
              <span
                key={project.scene}
                ref={(el) => {
                  digits.current[i] = el;
                }}
                className="absolute inset-0 text-right"
                style={digitStyle(around(i))}
              >
                {i + 1}
              </span>
            ))}
          </span>
          <span aria-hidden className="ml-[0.3em]">of {projects.length}</span>
        </p>
      </div>
      <p className="text-sm">Spin the names to change project</p>

      <div className="mt-3 flex items-center gap-4">
        <div className="relative min-w-0 flex-1">
          <div
            ref={drum}
            role="tablist"
            aria-labelledby="projects-title"
            aria-orientation="vertical"
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
            className="drum"
            style={{ "--row": `${ROW}px` } as CSSProperties}
          >
            {projects.map((project, i) => (
              <button
                key={project.scene}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${project.scene}`}
                aria-selected={i === selected}
                aria-controls={`panel-${project.scene}`}
                tabIndex={i === selected ? 0 : -1}
                onClick={() => go(i)}
                style={rowStyle(around(i))}
                className="absolute inset-x-0 top-[calc(50%-var(--row)/2)] block h-[var(--row)] truncate text-left will-change-transform text-[1.375rem] font-semibold tracking-[-0.015em] md:text-2xl"
              >
                {project.name}
              </button>
            ))}
          </div>
          {/* The window the current name sits in. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-y border-current"
            style={{ height: ROW }}
          />
        </div>
        <div className="flex flex-col gap-2">
          {[
            { label: "Previous project", by: -1, path: "M4 10l4-4 4 4" },
            { label: "Next project", by: 1, path: "M4 6l4 4 4-4" },
          ].map(({ label, by, path }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => step(by)}
              className={arrow}
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d={path} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
