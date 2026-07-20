"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Minus, Plus, X } from "lucide-react";

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const ZOOM_STEP = 0.5;

interface ImageLightboxProps {
  src: string;
  alt: string;
}

/**
 * Full-screen image viewer with a separate top toolbar (no UI over the
 * image itself). Zoom with buttons / scroll wheel / double-click; drag
 * to pan when zoomed in; Esc or X closes.
 */
export function ImageLightbox({ src, alt }: ImageLightboxProps) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  const reset = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    reset();
  }, [reset]);

  const zoomBy = useCallback(
    (delta: number) => {
      setZoom((z) => {
        const next = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, Math.round((z + delta) * 100) / 100)
        );
        if (next === MIN_ZOOM) setOffset({ x: 0, y: 0 });
        return next;
      });
    },
    []
  );

  // Esc to close + lock page scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close]);

  // Non-passive wheel zoom on the stage (never on the toolbar).
  useEffect(() => {
    const el = stageRef.current;
    if (!open || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open, zoomBy]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (zoom === MIN_ZOOM) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    setOffset({
      x: d.baseX + (e.clientX - d.startX),
      y: d.baseY + (e.clientY - d.startY),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <>
      {/* Thumbnail trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View ${alt} full screen`}
        className="inline-block mt-1 cursor-zoom-in"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          draggable={false}
          className="max-w-full sm:max-w-sm max-h-72 object-contain bg-black/30 border-2 border-black rounded hover:brightness-110 transition-all"
        />
      </button>

      {/* Full-screen viewer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-[200] animate-fade-in"
        >
          {/* Top toolbar — completely separate from the image */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between bg-[#1a1a1b]/95 border-b-4 border-black px-4 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => zoomBy(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="bg-[#2a2a2c] text-white p-2 minecraft-btn transition-all hover:brightness-110 disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label="Reset zoom"
                className="bg-[#2a2a2c] text-bee-yellow px-3 py-2 minecraft-btn font-black text-xs min-w-[60px] transition-all hover:brightness-110"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => zoomBy(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="bg-[#2a2a2c] text-white p-2 minecraft-btn transition-all hover:brightness-110 disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open original image in new tab"
                className="bg-[#2a2a2c] text-bee-sky p-2 minecraft-btn transition-all hover:brightness-110"
              >
                <ExternalLink size={16} />
              </a>
              <button
                type="button"
                onClick={close}
                aria-label="Close viewer"
                className="bg-bee-red text-white p-2 minecraft-btn transition-all hover:brightness-110"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Image stage — dark backdrop, centred image, no text */}
          <div
            ref={stageRef}
            className="absolute inset-0 top-[52px] flex items-center justify-center bg-black/90"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              draggable={false}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDoubleClick={() =>
                zoom === MIN_ZOOM ? zoomBy(1.5) : reset()
              }
              onClick={(e) => {
                e.stopPropagation();
                if (zoom === MIN_ZOOM) zoomBy(ZOOM_STEP);
              }}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                cursor:
                  zoom > MIN_ZOOM
                    ? dragging
                      ? "grabbing"
                      : "grab"
                    : "zoom-in",
              }}
              className={`max-w-[90vw] max-h-[90vh] object-contain select-none touch-none ${
                dragging ? "" : "transition-transform duration-150"
              }`}
            />
          </div>
        </div>
      )}
    </>
  );
}
