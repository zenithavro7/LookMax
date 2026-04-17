"use client";

import { useState } from "react";

export function PhotoPreview() {
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState<string>("");

  return (
    <div className="space-y-3">
      <label className="label">Photograph</label>
      <div className="flex flex-col md:flex-row gap-4 items-start">
        <div className="w-full md:w-56 shrink-0">
          <div className="aspect-[4/5] rounded-md border border-onyx-900/15 dark:border-ivory-50/15 bg-white/60 dark:bg-onyx-800/60 overflow-hidden flex items-center justify-center">
            {preview ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center px-4">
                <div className="mx-auto h-10 w-10 rounded-full border border-gold-500/50 flex items-center justify-center">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gold-600"><path d="M4 7h3l2-2h6l2 2h3v12H4z"/><circle cx="12" cy="13" r="4"/></svg>
                </div>
                <p className="muted text-xs mt-2">No photo selected</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 w-full space-y-2">
          <label className="btn-secondary cursor-pointer inline-block w-full text-center">
            {preview ? "Choose a different photo" : "Choose photo…"}
            <input
              type="file"
              name="photo"
              accept="image/*"
              required
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setName(f.name);
                const reader = new FileReader();
                reader.onload = (ev) => setPreview(String(ev.target?.result ?? ""));
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {name && <p className="muted text-xs truncate">{name}</p>}
          <p className="muted text-xs leading-relaxed">
            Use a well-lit, frontal portrait. JPEG or PNG, up to 10&nbsp;MB.
          </p>
        </div>
      </div>
    </div>
  );
}
