"use client";

/* eslint-disable @next/next/no-img-element */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import type { MotorcycleMediaItem } from "@/lib/db";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch) {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export default function ImageLightbox({
  media,
  initialIndex,
  title,
  onClose,
  onOpenDetails,
  detailsLabel = "Details",
}: {
  media: MotorcycleMediaItem[];
  initialIndex: number;
  title: string;
  onClose: () => void;
  onOpenDetails?: () => void;
  detailsLabel?: string;
}) {
  const safeInitial = clamp(initialIndex, 0, Math.max(0, media.length - 1));
  const [index, setIndex] = useState(safeInitial);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const closedByPopRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Touch gesture refs
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panStartOffsetRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef(0);

  // Mouse drag refs
  const mouseDownRef = useRef<{ x: number; y: number } | null>(null);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setDragOffsetX(0);
  }, []);

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev > 0 ? prev - 1 : prev));
    resetZoom();
  }, [resetZoom]);

  const goNext = useCallback(() => {
    setIndex((prev) => (prev < media.length - 1 ? prev + 1 : prev));
    resetZoom();
  }, [media.length, resetZoom]);

  const clampOffset = useCallback((x: number, y: number, targetScale: number) => {
    const el = stageRef.current;
    if (!el || targetScale <= 1) return { x: 0, y: 0 };
    const maxX = ((targetScale - 1) * el.clientWidth) / 2;
    const maxY = ((targetScale - 1) * el.clientHeight) / 2;
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const handleClose = useCallback(() => {
    const state = window.history.state as { __badshaLightbox?: boolean } | null;
    if (state?.__badshaLightbox && !closedByPopRef.current) {
      window.history.back();
    } else {
      onCloseRef.current();
    }
  }, []);

  // Push a history entry so mobile Back closes the lightbox instead of leaving the page
  useEffect(() => {
    const prevState = window.history.state;
    window.history.pushState(
      { ...(prevState && typeof prevState === "object" ? prevState : {}), __badshaLightbox: true },
      ""
    );

    const handlePopState = () => {
      closedByPopRef.current = true;
      onCloseRef.current();
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Keyboard shortcuts + lock background scroll
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "+" || e.key === "=") {
        setScale((s) => clamp(Number((s + 0.5).toFixed(2)), MIN_SCALE, MAX_SCALE));
      } else if (e.key === "-") {
        setScale((s) => {
          const next = clamp(Number((s - 0.5).toFixed(2)), MIN_SCALE, MAX_SCALE);
          if (next <= 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [goNext, goPrev, handleClose]);

  const current = media[index];
  if (!current) return null;

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    if (current.media_type === "video") return;

    if (e.touches.length === 2) {
      // Pinch start
      pinchStartDistRef.current = getTouchDistance(e.touches[0], e.touches[1]);
      pinchStartScaleRef.current = scale;
      touchStartRef.current = null;
      setDragOffsetX(0);
      setIsDragging(true);
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      const t = e.touches[0];

      // Double-tap to zoom in/out
      if (now - lastTapRef.current < 280) {
        if (scale > 1) {
          resetZoom();
        } else {
          setScale(2.5);
          setOffset({ x: 0, y: 0 });
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      touchStartRef.current = { x: t.clientX, y: t.clientY };
      panStartOffsetRef.current = offset;
      pinchStartDistRef.current = null;
      setIsDragging(true);
    }
  }

  function handleTouchMove(e: ReactTouchEvent<HTMLDivElement>) {
    if (current.media_type === "video") return;

    // Two-finger pinch-to-zoom
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const nextScale = clamp(
        (dist / pinchStartDistRef.current) * pinchStartScaleRef.current,
        MIN_SCALE,
        MAX_SCALE
      );
      setScale(nextScale);
      if (nextScale <= 1) {
        setOffset({ x: 0, y: 0 });
      } else {
        setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
      }
      return;
    }

    // One-finger pan (when zoomed) or swipe (when at 1x)
    if (e.touches.length === 1 && touchStartRef.current) {
      const t = e.touches[0];
      const dx = t.clientX - touchStartRef.current.x;
      const dy = t.clientY - touchStartRef.current.y;

      if (scale > 1.01) {
        setOffset(
          clampOffset(
            panStartOffsetRef.current.x + dx,
            panStartOffsetRef.current.y + dy,
            scale
          )
        );
      } else {
        // Horizontal swipe preview
        setDragOffsetX(dx);
      }
    }
  }

  function handleTouchEnd(e: ReactTouchEvent<HTMLDivElement>) {
    if (e.touches.length > 0) return;

    pinchStartDistRef.current = null;
    setIsDragging(false);

    if (scale <= 1.01 && touchStartRef.current) {
      if (dragOffsetX > 55 && index > 0) {
        goPrev();
      } else if (dragOffsetX < -55 && index < media.length - 1) {
        goNext();
      } else {
        setDragOffsetX(0);
      }
    } else if (scale < 1.05) {
      resetZoom();
    }

    touchStartRef.current = null;
  }

  function handleWheel(e: ReactWheelEvent<HTMLDivElement>) {
    if (current.media_type === "video") return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    setScale((prev) => {
      const next = clamp(Number((prev + delta).toFixed(2)), MIN_SCALE, MAX_SCALE);
      setOffset((o) => clampOffset(o.x, o.y, next));
      return next;
    });
  }

  function handleMouseDown(e: ReactMouseEvent<HTMLDivElement>) {
    if (scale <= 1.01 || current.media_type === "video") return;
    mouseDownRef.current = { x: e.clientX, y: e.clientY };
    panStartOffsetRef.current = offset;
    setIsDragging(true);
  }

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
    if (!mouseDownRef.current || scale <= 1.01) return;
    const dx = e.clientX - mouseDownRef.current.x;
    const dy = e.clientY - mouseDownRef.current.y;
    setOffset(
      clampOffset(
        panStartOffsetRef.current.x + dx,
        panStartOffsetRef.current.y + dy,
        scale
      )
    );
  }

  function handleMouseUp() {
    mouseDownRef.current = null;
    setIsDragging(false);
  }

  const translateX = scale > 1.01 ? offset.x : dragOffsetX;
  const translateY = scale > 1.01 ? offset.y : 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/95 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo viewer`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
            {index + 1} / {media.length}
          </span>
          <p className="truncate text-sm font-semibold opacity-90">{title}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenDetails && (
            <button
              type="button"
              onClick={() => {
                onCloseRef.current();
                onOpenDetails();
              }}
              className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-4 py-2 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0 sm:text-sm"
            >
              {detailsLabel}
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close image viewer"
            className="elev-btn-dark flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Zoomable / Swipeable Stage */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden ${
          scale > 1.01 ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        {current.media_type === "video" ? (
          <video
            key={current.media_url}
            src={current.media_url}
            controls
            playsInline
            autoPlay
            className="max-h-full max-w-full object-contain"
          />
        ) : scale > 1.01 ? (
          <img
            key={current.media_url}
            src={current.media_url}
            alt={`${title} ${index + 1}`}
            draggable={false}
            style={{
              transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
              transition: isDragging ? "none" : "transform 200ms ease-out",
            }}
            className="max-h-full max-w-full object-contain will-change-transform"
          />
        ) : (
          /* Instagram-style live side-by-side track: prev / current / next move together with your finger */
          <div
            className="relative flex h-full w-full items-center justify-center will-change-transform"
            style={{
              transform: `translate3d(${dragOffsetX}px, 0, 0)`,
              transition: isDragging
                ? "none"
                : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {index > 0 && media[index - 1] && (
              <div className="pointer-events-none absolute inset-0 flex -translate-x-full items-center justify-center pr-3">
                {media[index - 1].media_type === "video" ? (
                  <video
                    src={media[index - 1].media_url}
                    muted
                    preload="metadata"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <img
                    src={media[index - 1].media_url}
                    alt={`${title} ${index}`}
                    draggable={false}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>
            )}

            <img
              key={current.media_url}
              src={current.media_url}
              alt={`${title} ${index + 1}`}
              draggable={false}
              className="max-h-full max-w-full object-contain"
            />

            {index < media.length - 1 && media[index + 1] && (
              <div className="pointer-events-none absolute inset-0 flex translate-x-full items-center justify-center pl-3">
                {media[index + 1].media_type === "video" ? (
                  <video
                    src={media[index + 1].media_url}
                    muted
                    preload="metadata"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <img
                    src={media[index + 1].media_url}
                    alt={`${title} ${index + 2}`}
                    draggable={false}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Left / Right Arrows */}
        {media.length > 1 && index > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous photo"
            className="elev-btn-dark absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-black/80"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        )}

        {media.length > 1 && index < media.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next photo"
            className="elev-btn-dark absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-black/80"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Bottom Slide Dots (zoom still works via pinch, double-tap, wheel, and +/- keys) */}
      {media.length > 1 && (
        <div className="flex flex-col items-center gap-2 px-4 py-3 text-white">
          <div className="flex items-center gap-1.5">
            {media.slice(0, 12).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  resetZoom();
                }}
                aria-label={`Go to photo ${idx + 1}`}
                className={`h-2 w-2 cursor-pointer rounded-full transition-all ${
                  idx === index ? "w-5 bg-[#0095f6]" : "bg-white/35"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
