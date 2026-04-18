"use client";

import dynamic from "next/dynamic";

export const ImageEditor = dynamic(
  () => import("./editor").then((m) => m.ImageEditor),
  {
    ssr: false,
    loading: () => (
      <div className="card p-10 text-center muted text-sm">Loading editor…</div>
    ),
  },
);
