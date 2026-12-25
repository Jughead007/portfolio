"use client";

import { useEffect, useState } from "react";
import { sceneState, updateScene, type Gesture, type MapLayer } from "./state";

const button =
  "min-h-11 border border-current px-4 py-2 text-[0.9375rem] font-medium transition-colors";
/* Selected buttons swap the section's ink and background colours. */
const look = (on: boolean) =>
  on ? "bg-[var(--ink)] !border-[var(--ink)] text-[var(--bg)]" : "hover:bg-[var(--ink)] hover:text-[var(--bg)]";

function Choice<T extends string>({
  legend,
  options,
  initial,
  onPick,
}: {
  legend: string;
  options: readonly T[];
  initial: T;
  onPick: (value: T) => void;
}) {
  const [value, setValue] = useState<T>(initial);
  return (
    <div role="group" aria-label={legend} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => {
            setValue(option);
            onPick(option);
          }}
          className={`${button} ${look(value === option)}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

const layers: readonly MapLayer[] = ["Buildings", "Roads", "Land cover"];
export const LayerControl = () => (
  <Choice
    legend="Choose what to extract from the map"
    options={layers}
    initial="Buildings"
    onPick={(l) => updateScene({ layer: l })}
  />
);

const gestures: readonly Gesture[] = ["Open palm", "Peace", "Pointing", "Fist"];
export const GestureControl = () => (
  <Choice
    legend="Choose a hand gesture"
    options={gestures}
    initial="Open palm"
    onPick={(g) => updateScene({ gesture: g })}
  />
);

const reviews = ["Loved every minute", "Broke after a day"] as const;
export const SentimentControl = () => (
  <Choice
    legend="Choose a review"
    options={reviews}
    initial={reviews[0]}
    onPick={(r) => updateScene({ sentiment: r === reviews[0] ? 1 : -1 })}
  />
);

export function RatingControl() {
  const [rating, setRating] = useState(4);
  return (
    <div role="group" aria-label="Rate it out of five" className="flex flex-wrap gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} out of 5`}
          aria-pressed={rating === n}
          onClick={() => {
            setRating(n);
            updateScene({ rating: n });
          }}
          className={`${button} min-w-11 ${look(n <= rating)}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function LineCount() {
  const [count, setCount] = useState({ entered: 0, left: 0 });
  useEffect(() => {
    sceneState.onCount = (entered, left) => setCount({ entered, left });
    return () => {
      sceneState.onCount = null;
    };
  }, []);
  return (
    <p className="flex gap-8 text-lg font-semibold tabular-nums" aria-hidden>
      <span>In {count.entered}</span>
      <span>Out {count.left}</span>
    </p>
  );
}

export function MotionToggle() {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      aria-label={paused ? "Play motion" : "Pause motion"}
      onClick={() => {
        updateScene({ paused: !paused });
        setPaused(!paused);
      }}
      className="px-2 py-2 underline-offset-4 hover:underline"
    >
      {paused ? "Play" : "Pause"}
    </button>
  );
}
