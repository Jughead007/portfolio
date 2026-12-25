"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createRoad } from "./road-engine";

/*
 * The road stays put behind its children while they scroll. Elements marked
 * with data-stop are the places it stops at. Decorative: the text stands alone.
 */
export default function Road({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    const stops = Array.from(root.current.querySelectorAll<HTMLElement>("[data-stop]"));
    return createRoad(canvas.current, stops) ?? undefined;
  }, []);

  return (
    <div ref={root} className="relative lg:-mt-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 lg:z-0">
        <div className="sticky top-0 h-[42svh] bg-[var(--bg)] lg:h-svh">
          <canvas ref={canvas} className="absolute inset-0 h-full w-full lg:left-[34%] lg:w-[66%]" />
        </div>
      </div>
      <div className="pt-[42svh] lg:relative lg:z-10 lg:pt-0">{children}</div>
    </div>
  );
}
