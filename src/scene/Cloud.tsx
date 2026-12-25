"use client";

import { useEffect, useRef } from "react";
import { createCloud } from "./renderer";
import type { SceneName } from "./themes";

/* Decorative: the page reads fine without it. */
export default function Cloud({
  scene,
  upcoming,
  className = "",
}: {
  scene: SceneName;
  /* Scenes that may be shown later. */
  upcoming?: SceneName[];
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cloud = useRef<ReturnType<typeof createCloud>>(null);
  const wanted = useRef(scene);
  const queue = useRef(upcoming);

  useEffect(() => {
    if (!canvas.current) return;
    cloud.current = createCloud(canvas.current, wanted.current);
    if (queue.current) cloud.current?.prepare(queue.current);
    return () => cloud.current?.destroy();
  }, []);

  useEffect(() => {
    wanted.current = scene;
    cloud.current?.show(scene);
  }, [scene]);

  return (
    <div aria-hidden className={`pointer-events-none relative ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
