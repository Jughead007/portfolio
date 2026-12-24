"use client";

import { useEffect, useRef } from "react";

/* Decorative: every section reads fine without it. */
export default function PointCloud() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;

    const abort = new AbortController();
    const load = () => {
      if (abort.signal.aborted) return;
      import("./engine")
        .then(({ startScene }) => {
          if (!abort.signal.aborted && canvas.current && overlay.current)
            return startScene(canvas.current, overlay.current, abort.signal);
        })
        .catch((error) => console.warn("3D scene unavailable:", error));
    };
    /* The text and buttons come first; 3D starts once the browser is free. */
    if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 100);
    return () => abort.abort();
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh overflow-hidden [contain:strict]">
      <canvas ref={canvas} className="block h-full w-full" />
      <div ref={overlay} className="absolute inset-0 opacity-0" />
    </div>
  );
}
