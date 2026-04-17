"use client";

import { useState } from "react";

export function RatingSlider() {
  const [value, setValue] = useState(5);
  const hue = Math.round((value / 10) * 280); // red-ish → purple

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor="rating" className="label">Overall rating</label>
        <span
          className="text-3xl font-bold tabular-nums"
          style={{ color: `hsl(${hue}, 80%, 55%)` }}
        >
          {value}
          <span className="muted text-base font-medium">/10</span>
        </span>
      </div>
      <input
        id="rating"
        name="rating"
        type="range"
        min={0}
        max={10}
        step={1}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="w-full h-2 accent-violet-500"
      />
      <div className="flex justify-between text-xs muted">
        <span>0 · not at all</span>
        <span>5 · average</span>
        <span>10 · striking</span>
      </div>
    </div>
  );
}
