"use client";

import { useEffect, useRef, useState } from "react";

type Transform = {
  rotate: number; // degrees, multiples of 90
  flipH: boolean;
  flipV: boolean;
  brightness: number; // 0.5–1.5
  contrast: number;   // 0.5–1.5
  crop: { x: number; y: number; w: number; h: number } | null;
};

const DEFAULT: Transform = {
  rotate: 0,
  flipH: false,
  flipV: false,
  brightness: 1,
  contrast: 1,
  crop: null,
};

export function ImageEditor() {
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [srcBlob, setSrcBlob] = useState<Blob | null>(null);
  const [transform, setTransform] = useState<Transform>(DEFAULT);
  const [cropping, setCropping] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number } | null>(null);

  function loadFile(file: File) {
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    setSrcBlob(file);
    setTransform(DEFAULT);
    setError(null);
  }

  async function render(outputMime: "image/png" | "image/jpeg" = "image/png"): Promise<Blob | null> {
    const img = imgRef.current;
    if (!img || !img.complete) return null;
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const crop = transform.crop ?? { x: 0, y: 0, w: srcW, h: srcH };

    const rotated = (transform.rotate % 360 + 360) % 360;
    const swap = rotated === 90 || rotated === 270;
    canvas.width = swap ? crop.h : crop.w;
    canvas.height = swap ? crop.w : crop.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.save();
    ctx.filter = `brightness(${transform.brightness}) contrast(${transform.contrast})`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotated * Math.PI) / 180);
    ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
    ctx.drawImage(
      img,
      crop.x, crop.y, crop.w, crop.h,
      -crop.w / 2, -crop.h / 2, crop.w, crop.h,
    );
    ctx.restore();

    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), outputMime, 0.92));
  }

  async function download() {
    setBusy("Rendering…");
    const blob = await render("image/png");
    setBusy(null);
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `metaface-edit-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function removeBg() {
    if (!srcBlob) return;
    setBusy("Downloading model (first time ~40MB)…");
    setError(null);
    try {
      // Render current transform first so bg removal works on the edited image.
      const edited = (await render("image/png")) ?? srcBlob;
      const { removeBackground } = await import("@imgly/background-removal");
      setBusy("Removing background…");
      const result = await removeBackground(edited);
      const url = URL.createObjectURL(result);
      setSrcUrl(url);
      setSrcBlob(result);
      setTransform(DEFAULT);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Background removal failed.");
    } finally {
      setBusy(null);
    }
  }

  // Crop drag overlay — coordinates in natural image space
  useEffect(() => {
    if (!cropping) return;
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img) return;

    function toNatural(clientX: number, clientY: number) {
      const rect = img!.getBoundingClientRect();
      const scaleX = img!.naturalWidth / rect.width;
      const scaleY = img!.naturalHeight / rect.height;
      return {
        x: Math.max(0, Math.min(img!.naturalWidth, (clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(img!.naturalHeight, (clientY - rect.top) * scaleY)),
      };
    }

    function down(e: PointerEvent) {
      const p = toNatural(e.clientX, e.clientY);
      dragRef.current = { startX: p.x, startY: p.y };
      setTransform((t) => ({ ...t, crop: { x: p.x, y: p.y, w: 1, h: 1 } }));
    }
    function move(e: PointerEvent) {
      if (!dragRef.current) return;
      const p = toNatural(e.clientX, e.clientY);
      const { startX, startY } = dragRef.current;
      setTransform((t) => ({
        ...t,
        crop: {
          x: Math.min(startX, p.x),
          y: Math.min(startY, p.y),
          w: Math.max(1, Math.abs(p.x - startX)),
          h: Math.max(1, Math.abs(p.y - startY)),
        },
      }));
    }
    function up() {
      dragRef.current = null;
    }
    container.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      container.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [cropping]);

  if (!srcUrl) {
    return (
      <div className="card p-10 text-center space-y-4">
        <div>
          <label className="btn-primary cursor-pointer inline-block">
            Choose image…
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) loadFile(f);
              }}
            />
          </label>
        </div>
        <p className="muted text-xs">
          PNG / JPEG up to ~20MB. Nothing is uploaded; edits happen locally.
        </p>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div className="card p-4 relative">
        <div ref={containerRef} className="relative w-full select-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={srcUrl}
            alt="Editing"
            draggable={false}
            className="max-h-[72vh] w-full object-contain rounded-lg"
            style={{
              filter: `brightness(${transform.brightness}) contrast(${transform.contrast})`,
              transform: `rotate(${transform.rotate}deg) scaleX(${transform.flipH ? -1 : 1}) scaleY(${transform.flipV ? -1 : 1})`,
            }}
          />
          {cropping && transform.crop && imgRef.current && (
            <CropOverlay
              crop={transform.crop}
              naturalW={imgRef.current.naturalWidth}
              naturalH={imgRef.current.naturalHeight}
            />
          )}
        </div>
        <canvas ref={canvasRef} className="hidden" />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-slate-950/70 rounded-2xl">
            <div className="card px-4 py-2 text-sm">{busy}</div>
          </div>
        )}
      </div>

      <div className="card p-5 space-y-5">
        <button
          className="btn-secondary w-full"
          onClick={() => {
            setSrcUrl(null);
            setSrcBlob(null);
            setTransform(DEFAULT);
          }}
        >
          Load a different image
        </button>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide muted">Orientation</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              className="btn-secondary text-xs"
              onClick={() => setTransform((t) => ({ ...t, rotate: t.rotate - 90 }))}
            >
              ↺ Rotate
            </button>
            <button
              className="btn-secondary text-xs"
              onClick={() => setTransform((t) => ({ ...t, rotate: t.rotate + 90 }))}
            >
              ↻ Rotate
            </button>
            <button
              className="btn-secondary text-xs"
              onClick={() => setTransform((t) => ({ ...t, flipH: !t.flipH }))}
            >
              ↔ Flip H
            </button>
            <button
              className="btn-secondary text-xs"
              onClick={() => setTransform((t) => ({ ...t, flipV: !t.flipV }))}
            >
              ↕ Flip V
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide muted">Adjust</p>
          <Slider
            label="Brightness"
            value={transform.brightness}
            onChange={(v) => setTransform((t) => ({ ...t, brightness: v }))}
          />
          <Slider
            label="Contrast"
            value={transform.contrast}
            onChange={(v) => setTransform((t) => ({ ...t, contrast: v }))}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide muted">Crop</p>
          <button
            className={cropping ? "btn-primary w-full text-xs" : "btn-secondary w-full text-xs"}
            onClick={() => setCropping((c) => !c)}
          >
            {cropping ? "Finish crop" : "Start crop (drag on image)"}
          </button>
          {transform.crop && (
            <button
              className="btn-secondary w-full text-xs"
              onClick={() => setTransform((t) => ({ ...t, crop: null }))}
            >
              Reset crop
            </button>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide muted">AI</p>
          <button className="btn-secondary w-full text-xs" onClick={removeBg} disabled={!!busy}>
            Remove background
          </button>
          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}
        </div>

        <button className="btn-primary w-full" onClick={download} disabled={!!busy}>
          Download PNG
        </button>
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="muted">{label}</span>
        <span className="font-medium">{(value * 100).toFixed(0)}%</span>
      </div>
      <input
        type="range"
        min={0.5}
        max={1.5}
        step={0.01}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

function CropOverlay({
  crop,
  naturalW,
  naturalH,
}: {
  crop: { x: number; y: number; w: number; h: number };
  naturalW: number;
  naturalH: number;
}) {
  const style: React.CSSProperties = {
    position: "absolute",
    pointerEvents: "none",
    left: `${(crop.x / naturalW) * 100}%`,
    top: `${(crop.y / naturalH) * 100}%`,
    width: `${(crop.w / naturalW) * 100}%`,
    height: `${(crop.h / naturalH) * 100}%`,
    outline: "2px dashed rgb(139, 92, 246)",
    background: "rgba(139, 92, 246, 0.12)",
    borderRadius: 6,
  };
  return <div style={style} />;
}
