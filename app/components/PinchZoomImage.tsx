"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function getDist(t1: Touch, t2: Touch) {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

function getMid(t1: Touch, t2: Touch) {
  return {
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  };
}

/**
 * Instagram-style inline pinch-to-zoom image:
 * - Single finger scrolls/swipes normally.
 * - Two-finger pinch lifts ONLY this image in a fixed portal above the entire page
 *   (never clipped by card overflow), zooms smoothly, and springs back on release.
 * - Tap still triggers `onClick` (to open full-screen lightbox).
 */
export default function PinchZoomImage({
  src,
  alt,
  className,
  loading,
  onClick,
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  onClick?: () => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isPinching, setIsPinching] = useState(false);
  const [rect, setRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const didPinchRef = useRef(false);
  const startDistRef = useRef(0);
  const startMidRef = useRef({ x: 0, y: 0 });
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
          resetTimerRef.current = null;
        }
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        didPinchRef.current = true;
        startDistRef.current = getDist(e.touches[0], e.touches[1]);
        startMidRef.current = getMid(e.touches[0], e.touches[1]);
        setIsPinching(true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && startDistRef.current > 0) {
        e.preventDefault();
        const dist = getDist(e.touches[0], e.touches[1]);
        const mid = getMid(e.touches[0], e.touches[1]);
        const nextScale = Math.min(4, Math.max(1, dist / startDistRef.current));
        const dx = mid.x - startMidRef.current.x;
        const dy = mid.y - startMidRef.current.y;
        setTransform({ scale: nextScale, x: dx, y: dy });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && startDistRef.current > 0) {
        startDistRef.current = 0;
        setIsPinching(false);
        setTransform({ scale: 1, x: 0, y: 0 });
        resetTimerRef.current = window.setTimeout(() => {
          setRect(null);
          didPinchRef.current = false;
          resetTimerRef.current = null;
        }, 220);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  const overlayOpacity = isPinching
    ? Math.min(0.65, Math.max(0, (transform.scale - 1) * 0.45))
    : 0;

  return (
    <>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        onClick={() => {
          if (didPinchRef.current) return;
          onClick?.();
        }}
        className={`${className ?? ""} ${rect ? "opacity-0" : ""}`}
      />

      {rect &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="pointer-events-none fixed inset-0 z-[110] bg-black"
              style={{
                opacity: overlayOpacity,
                transition: isPinching ? "none" : "opacity 220ms ease-out",
              }}
            />
            <img
              src={src}
              alt={alt}
              draggable={false}
              className={`pointer-events-none fixed z-[120] will-change-transform ${
                className ?? ""
              }`}
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
                transition: isPinching ? "none" : "transform 220ms ease-out",
              }}
            />
          </>,
          document.body
        )}
    </>
  );
}
