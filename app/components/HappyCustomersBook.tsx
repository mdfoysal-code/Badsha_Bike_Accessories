"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import ImageLightbox from "./ImageLightbox";
import SmartImage from "./SmartImage";

export interface HappyCustomerItem {
  id: number;
  customer_name: string;
  bike_model: string | null;
  caption: string | null;
  photo_url: string;
}

/** Serrated coral/peach washi tape matching the reference Polaroid frame */
function WashiTape({ mirrored }: { mirrored: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -top-4 z-20 h-8 w-28 sm:-top-5 sm:h-10 sm:w-36 ${
        mirrored
          ? "-right-4 rotate-[24deg]"
          : "-left-4 -rotate-[24deg]"
      }`}
    >
      <svg
        viewBox="0 0 120 34"
        className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
        preserveAspectRatio="none"
      >
        <path
          d="M4,1 L116,1 L119,5 L116,9 L119,13 L116,17 L119,21 L116,25 L119,29 L116,33 L4,33 L1,29 L4,25 L1,21 L4,17 L1,13 L4,9 L1,5 Z"
          fill="#f17b5f"
          fillOpacity="0.88"
        />
        <path
          d="M6,5 L114,5 L114,10 L6,10 Z"
          fill="#ffffff"
          fillOpacity="0.14"
        />
      </svg>
    </div>
  );
}

export default function HappyCustomersBook({
  customers,
  isDark,
  isBangla,
}: {
  customers: HappyCustomerItem[];
  isDark: boolean;
  isBangla: boolean;
}) {
  const count = customers.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  const [exitDir, setExitDir] = useState<"left" | "right">("right");
  const [isHolding, setIsHolding] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  const exitTimerRef = useRef<number | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );

  const safeActive = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const isPaused = isHolding || zoomIndex !== null;

  const advance = useCallback(
    (step: 1 | -1 = 1, preferredDir?: "left" | "right") => {
      if (count <= 1 || exitingIndex !== null) return;
      const current = ((activeIndex % count) + count) % count;
      const isMirrored = current % 2 === 1;
      // Follow user's exact drag direction when swiped manually; alternate on auto-scroll
      setExitDir(
        preferredDir ?? (step === 1 ? (isMirrored ? "left" : "right") : isMirrored ? "right" : "left")
      );
      setExitingIndex(current);

      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        setActiveIndex((prev) => (prev + step + count) % count);
        setExitingIndex(null);
        setDragX(0);
      }, 520);
    },
    [activeIndex, count, exitingIndex]
  );

  // Auto-scroll every 1.5 seconds (paused immediately while user holds or zooms)
  useEffect(() => {
    if (count <= 1 || isPaused || exitingIndex !== null) return;
    const timer = window.setInterval(() => {
      advance(1);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [advance, count, exitingIndex, isPaused]);

  // Preload next 2 photos in background so transitions are instant
  useEffect(() => {
    if (count <= 1) return;
    for (const offset of [1, 2]) {
      const item = customers[(safeActive + offset) % count];
      if (item?.photo_url) {
        const img = new window.Image();
        img.src = item.photo_url;
      }
    }
  }, [count, customers, safeActive]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    setIsHolding(true);
    setDragX(0);
    pointerDownRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
    };
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const start = pointerDownRef.current;
    if (!start || exitingIndex !== null) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
      setDragX(dx);
    }
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    setIsHolding(false);
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start) {
      setDragX(0);
      return;
    }

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dt = Date.now() - start.time;

    // Swipe horizontally -> always fly off in the exact direction the user dragged
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        advance(1, "left");
      } else {
        advance(-1, "right");
      }
      return;
    }

    setDragX(0);

    // Quick tap (< 260ms, tiny movement):
    // Middle area -> open fullscreen zoom; left/right edges -> scroll to next/prev photo
    if (dt < 260 && Math.hypot(dx, dy) < 12 && count > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      if (relX >= 0.3 && relX <= 0.7) {
        setZoomIndex(safeActive);
      } else if (count > 1) {
        advance(relX < 0.3 ? -1 : 1, relX < 0.3 ? "right" : "left");
      }
    }
  }

  function handlePointerCancel() {
    setIsHolding(false);
    setDragX(0);
    pointerDownRef.current = null;
  }

  // Empty state if no happy customer photos uploaded yet
  if (count === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-6">
        <div
          className={`relative w-[260px] rotate-[4deg] rounded-[4px] bg-white p-3 pb-11 text-center sm:w-[300px] sm:p-4 sm:pb-12 ${
            isDark
              ? "shadow-[-8px_-14px_28px_0px_rgba(0,0,0,0.62)]"
              : "shadow-[-7px_-12px_22px_0px_rgba(255,255,255,0.46),-2px_-4px_10px_0px_rgba(0,0,0,0.10)]"
          }`}
        >
          <WashiTape mirrored={false} />
          <div className="flex aspect-square w-full flex-col items-center justify-center bg-[#f3f1eb] p-6 text-neutral-600">
            <p className="text-sm font-bold text-neutral-800">
              {isBangla ? "সন্তুষ্ট কাস্টমাররা" : "Happy Customers"}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {isBangla
                ? "শীঘ্রই কাস্টমারদের ছবি যুক্ত হবে"
                : "Customer photos coming soon"}
            </p>
          </div>
          <p className="mt-3 text-xs font-bold tracking-wide text-neutral-700">
            Badsha Bike Accessories
          </p>
        </div>
      </div>
    );
  }

  // Build visible stack layers (top card + up to 3 cards stacked underneath in loop)
  const visibleLayers = Math.min(count, 4);
  const stackItems = Array.from({ length: visibleLayers }, (_, layer) => {
    const idx = (safeActive + layer) % count;
    return { item: customers[idx], idx, layer };
  }).reverse(); // Render deepest first so layer 0 is on top

  const lightboxMedia = customers.map((c) => ({
    media_type: "image" as const,
    media_url: c.photo_url,
  }));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center py-6 select-none">
      {/* Stacked Mirrored Polaroid Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerCancel}
        onPointerCancel={handlePointerCancel}
        className="relative flex h-[430px] w-full cursor-grab items-center justify-center overflow-x-clip touch-pan-y active:cursor-grabbing sm:h-[530px] md:h-[580px]"
      >
        {stackItems.map(({ item, idx, layer }) => {
          const isTop = layer === 0;
          const isMirrored = idx % 2 === 1;
          const isExiting = isTop && exitingIndex === idx;

          // Alternating mirrored tilts (right-tilted vs left-tilted)
          const baseRotate = isMirrored ? -6 : 6;
          const restingRotate = isTop
            ? baseRotate
            : baseRotate + (isMirrored ? -layer * 1.6 : layer * 1.6);
          const restingScale = 1 - layer * 0.045;
          const restingTranslateY = layer * 7;
          const restingTranslateX = isTop
            ? 0
            : isMirrored
              ? -layer * 6
              : layer * 6;

          const isDraggingTop = isTop && dragX !== 0 && !isExiting;
          const transform = isExiting
            ? `translate3d(${exitDir === "right" ? "165%" : "-165%"}, -26px, 0) rotate(${exitDir === "right" ? 24 : -24}deg) scale(0.95)`
            : isDraggingTop
              ? `translate3d(${dragX}px, ${-Math.min(18, Math.abs(dragX) * 0.08)}px, 0) rotate(${restingRotate + dragX * 0.06}deg) scale(1)`
              : `translate3d(${restingTranslateX}px, ${restingTranslateY}px, 0) rotate(${restingRotate}deg) scale(${restingScale})`;

          const zIndex = 30 - layer * 5;
          // Keep every Polaroid 100% opaque (solid paper) so the card behind never bleeds through
          const brightness = isTop ? 1 : Math.max(0.84, 1 - layer * 0.05);

          return (
            <div
              key={`${item.id}-${layer}`}
              style={{
                transform,
                opacity: 1,
                filter: `brightness(${brightness})`,
                zIndex,
                transition: isDraggingTop
                  ? "none"
                  : "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), filter 350ms ease, box-shadow 300ms ease",
              }}
              className={`absolute w-[300px] rounded-[5px] bg-white p-3.5 pb-12 sm:w-[390px] sm:p-4 sm:pb-14 md:w-[440px] md:p-5 md:pb-16 ${
                isTop
                  ? isDark
                    ? "shadow-[-9px_-16px_32px_0px_rgba(0,0,0,0.68),-3px_-6px_12px_0px_rgba(0,0,0,0.45)]"
                    : "shadow-[-8px_-13px_24px_0px_rgba(255,255,255,0.46),-3px_-5px_12px_0px_rgba(255,255,255,0.32),0_2px_6px_rgba(0,0,0,0.10)]"
                  : isDark
                    ? "shadow-[-6px_-10px_22px_0px_rgba(0,0,0,0.52)]"
                    : "shadow-[-5px_-9px_18px_0px_rgba(255,255,255,0.32),0_2px_5px_rgba(0,0,0,0.08)]"
              }`}
            >
              {/* Mirrored Washi Tape */}
              <WashiTape mirrored={isMirrored} />

              {/* Polaroid Photo Window */}
              <div className="relative aspect-square w-full overflow-hidden bg-[#ebe8e0] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]">
                <SmartImage
                  src={item.photo_url}
                  alt={item.customer_name}
                  priority={isTop}
                  sizes="(max-width: 640px) 310px, (max-width: 768px) 400px, 450px"
                  className="object-cover object-center"
                />
              </div>

              {/* Polaroid Bottom White Chin Caption */}
              <div className="mt-3 flex items-baseline justify-between gap-2 px-1 text-[#1a1a1a]">
                <p className="truncate text-base font-extrabold tracking-tight sm:text-lg">
                  {item.customer_name}
                </p>
                {item.bike_model && (
                  <p className="shrink-0 truncate text-xs font-semibold text-neutral-500 sm:text-sm">
                    {item.bike_model}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Status & Quick Controls */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
        {count > 1 && (
          <button
            type="button"
            onClick={() => advance(-1)}
            aria-label="Previous customer"
            className={`inline-flex cursor-pointer items-center justify-center rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md transition ${
              isDark
                ? "elev-btn-dark border-[#262626] bg-black/80 text-white hover:bg-[#262626]"
                : "elev-btn-light border-[#dbdbdb] bg-white/90 text-black hover:bg-[#efefef]"
            }`}
          >
            ‹
          </button>
        )}

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold backdrop-blur-md ${
            isDark
              ? "elev-surface-dark border-[#262626] bg-black/75 text-white/85"
              : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black/80"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isPaused ? "bg-amber-400" : "animate-pulse bg-emerald-400"
            }`}
          />
          {isHolding
            ? isBangla
              ? "ধরে রাখা হয়েছে (বিরতি)"
              : "Paused · Holding"
            : isBangla
              ? `${safeActive + 1} / ${count} · জুম করতে ট্যাপ করুন`
              : `${safeActive + 1} / ${count} · Hold to pause · Tap to zoom`}
        </span>

        {count > 1 && (
          <button
            type="button"
            onClick={() => advance(1)}
            aria-label="Next customer"
            className={`inline-flex cursor-pointer items-center justify-center rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md transition ${
              isDark
                ? "elev-btn-dark border-[#262626] bg-black/80 text-white hover:bg-[#262626]"
                : "elev-btn-light border-[#dbdbdb] bg-white/90 text-black hover:bg-[#efefef]"
            }`}
          >
            ›
          </button>
        )}
      </div>

      {/* Fullscreen Zoomable Lightbox (pauses auto-scroll while open) */}
      {zoomIndex !== null && customers[zoomIndex] && (
        <ImageLightbox
          media={lightboxMedia}
          initialIndex={zoomIndex}
          title={
            customers[zoomIndex].bike_model
              ? `${customers[zoomIndex].customer_name} — ${customers[zoomIndex].bike_model}`
              : customers[zoomIndex].customer_name
          }
          onClose={() => setZoomIndex(null)}
        />
      )}
    </div>
  );
}
