"use client";

/* eslint-disable @next/next/no-img-element */

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import type { MotorcycleWithMedia } from "@/lib/db";
import { formatPrice, isLogoImage, parseSpecifications } from "./BikePost";
import { BrandLogoBadge } from "./BikeModals";
import ImageLightbox from "./ImageLightbox";

const BRAND_GLOW: Record<string, { primary: string; secondary: string }> = {
  yamaha: { primary: "rgba(29, 114, 255, 0.42)", secondary: "rgba(0, 198, 255, 0.22)" },
  suzuki: { primary: "rgba(227, 27, 35, 0.40)", secondary: "rgba(0, 149, 246, 0.22)" },
  honda: { primary: "rgba(220, 38, 38, 0.42)", secondary: "rgba(249, 115, 22, 0.20)" },
  bajaj: { primary: "rgba(0, 122, 255, 0.42)", secondary: "rgba(56, 189, 248, 0.20)" },
  tvs: { primary: "rgba(37, 99, 235, 0.42)", secondary: "rgba(99, 102, 241, 0.22)" },
  hero: { primary: "rgba(228, 0, 43, 0.42)", secondary: "rgba(244, 63, 94, 0.20)" },
  "royal-enfield": { primary: "rgba(217, 119, 6, 0.42)", secondary: "rgba(220, 38, 38, 0.22)" },
  runner: { primary: "rgba(16, 185, 129, 0.42)", secondary: "rgba(52, 211, 153, 0.20)" },
  ktm: { primary: "rgba(255, 102, 0, 0.44)", secondary: "rgba(251, 146, 60, 0.22)" },
  kawasaki: { primary: "rgba(34, 197, 94, 0.44)", secondary: "rgba(163, 230, 53, 0.20)" },
};

function getBrandGlow(brand: string) {
  const slug = brand
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return (
    BRAND_GLOW[slug] ?? {
      primary: "rgba(16, 185, 129, 0.36)",
      secondary: "rgba(0, 149, 246, 0.22)",
    }
  );
}

/** Shortest circular offset from active index so the 3D arc loops seamlessly */
function getCircularOffset(idx: number, active: number, total: number): number {
  let diff = idx - active;
  if (total > 2) {
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
  }
  return diff;
}

export default function BikeShowcase3D({
  bikes,
  isBangla,
  onOpenDetails,
}: {
  bikes: MotorcycleWithMedia[];
  isBangla: boolean;
  onOpenDetails: (bike: MotorcycleWithMedia) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxBike, setLightboxBike] = useState<MotorcycleWithMedia | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const touchStartXRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const count = bikes.length;
  const safeActive = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const activeBike = bikes[safeActive];

  const glow = useMemo(
    () => getBrandGlow(activeBike?.brand ?? ""),
    [activeBike?.brand]
  );

  const extraSpecs = useMemo(() => {
    if (!activeBike) return [];
    return parseSpecifications(activeBike.specifications).slice(0, 2);
  }, [activeBike]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
    setTilt({ rx: 0, ry: 0 });
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
    setTilt({ rx: 0, ry: 0 });
  }, [count]);

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    if (e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: ReactTouchEvent<HTMLDivElement>) {
    if (touchStartXRef.current === null || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (dx > 45) goPrev();
    else if (dx < -45) goNext();
  }

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  if (!activeBike) return null;

  const isAvailable = activeBike.status === "Available";
  const t = isBangla
    ? {
        available: "উপলব্ধ",
        outOfStock: "স্টকে নেই",
        engine: "ইঞ্জিন",
        details: "বিস্তারিত",
        prev: "আগের বাইক",
        next: "পরের বাইক",
      }
    : {
        available: "Available",
        outOfStock: "Not in Stock",
        engine: "Engine",
        details: "Details",
        prev: "Previous bike",
        next: "Next bike",
      };

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#0b1014] via-[#06090b] to-[#040608] px-3 py-6 text-white shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:px-6 sm:py-8">
        {/* Dynamic radial ambient glow matching active bike brand */}
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700 ease-out"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${glow.primary} 0%, ${glow.secondary} 32%, transparent 68%)`,
          }}
        />

        {/* Subtle overhead studio light ring */}
        <div className="pointer-events-none absolute left-1/2 top-3 h-24 w-[280px] -translate-x-1/2 rounded-full border border-white/15 bg-white/[0.03] blur-[1px] sm:w-[420px]" />

        {/* Subtle studio grid horizon */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 opacity-25"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.18), transparent 65%)",
          }}
        />

        {/* 3D Arc Stage */}
        <div
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative mx-auto flex h-[310px] w-full max-w-5xl items-center justify-center sm:h-[380px] md:h-[420px]"
          style={{ perspective: "1250px" }}
        >
          {/* Illuminated Central Pedestal Ring */}
          <div
            className="pointer-events-none absolute bottom-3 left-1/2 h-14 w-[240px] -translate-x-1/2 rounded-[100%] border border-white/25 transition-all duration-700 sm:h-16 sm:w-[320px] md:w-[360px]"
            style={{
              background: `radial-gradient(ellipse at center, ${glow.primary} 0%, rgba(255,255,255,0.06) 55%, transparent 78%)`,
              boxShadow: `0 0 40px ${glow.primary}, inset 0 0 22px rgba(255,255,255,0.16)`,
            }}
          />

          {/* 3D Carousel Cards */}
          <div
            className="relative h-full w-full"
            style={{ transformStyle: "preserve-3d" }}
          >
            {bikes.map((bike, idx) => {
              const offset = getCircularOffset(idx, safeActive, count);
              const abs = Math.abs(offset);
              if (abs > 2) return null;

              const isCenter = offset === 0;
              const thumb = bike.images[0] ?? bike.image_url;
              const hasVideo = bike.videos.length > 0;

              // Circular arc positioning (centered via transform only, no Tailwind translate)
              const tx =
                offset === 0
                  ? 0
                  : offset * (abs === 1 ? 62 : 108);
              const tz = isCenter ? 60 : abs === 1 ? -80 : -190;
              const ry = isCenter ? tilt.ry : offset > 0 ? -28 : 28;
              const rx = isCenter ? tilt.rx : 0;
              const scale = isCenter ? 1 : abs === 1 ? 0.78 : 0.6;
              const opacity = isCenter ? 1 : abs === 1 ? 0.72 : 0.34;
              const zIndex = isCenter ? 30 : abs === 1 ? 20 : 10;

              return (
                <button
                  key={bike.id}
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      setLightboxBike(bike);
                    } else {
                      setActiveIndex(idx);
                      setTilt({ rx: 0, ry: 0 });
                    }
                  }}
                  aria-label={`${bike.brand} ${bike.model_name}`}
                  className={`group absolute left-1/2 top-[46%] h-[235px] w-[215px] cursor-pointer overflow-hidden rounded-2xl border bg-[#0b0f13] text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[290px] sm:w-[265px] md:h-[320px] md:w-[295px] ${
                    isCenter
                      ? "border-white/40 shadow-[0_24px_65px_rgba(0,0,0,0.8)]"
                      : "border-white/15 shadow-[0_14px_35px_rgba(0,0,0,0.6)] hover:border-white/30"
                  }`}
                  style={{
                    transform: `translate3d(-50%, -50%, ${tz}px) translateX(${tx}%) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                  }}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={bike.model_name}
                      draggable={false}
                      className={`h-full w-full transition-transform duration-500 ${
                        isCenter ? "group-hover:scale-105" : ""
                      } ${
                        isLogoImage(thumb)
                          ? "bg-white object-contain p-8"
                          : "object-cover"
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                      No photo
                    </div>
                  )}

                  {/* Subtle specular rim highlight */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/55 via-transparent to-white/15" />

                  {/* Active card top pills */}
                  {isCenter && (
                    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide backdrop-blur-md ${
                          bike.status === "Available"
                            ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50"
                            : "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50"
                        }`}
                      >
                        {bike.status === "Available"
                          ? t.available
                          : t.outOfStock}
                      </span>
                      {hasVideo && (
                        <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">
                          ▶ Video
                        </span>
                      )}
                    </div>
                  )}

                  {/* Bottom price sheen */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-10">
                    <p className="text-base font-extrabold tracking-tight text-white drop-shadow sm:text-lg">
                      {formatPrice(bike.price)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Left / Right Rotate Arrows */}
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label={t.prev}
                className="absolute left-1 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 sm:left-2 sm:h-11 sm:w-11"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label={t.next}
                className="absolute right-1 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 sm:right-2 sm:h-11 sm:w-11"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Glassmorphism Active Bike Spec Callout Panel */}
        <div
          key={activeBike.id}
          className="relative z-30 mx-auto mt-3 max-w-2xl rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BrandLogoBadge
                brand={activeBike.brand}
                logoUrl={activeBike.brand_logo}
                size="h-11 w-11"
              />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-base font-extrabold text-white sm:text-lg">
                  {activeBike.model_name}
                </p>
                <p className="truncate text-xs font-medium text-white/65">
                  {activeBike.brand}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetails(activeBike)}
              className="shrink-0 cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,149,246,0.45)] transition hover:bg-[#1877f2]"
            >
              {t.details}
            </button>
          </div>

          {/* Telemetry / Spec Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1 font-bold text-[#4db5ff]">
              {formatPrice(activeBike.price)}
            </span>
            <span
              className={`rounded-lg border px-2.5 py-1 font-bold ${
                isAvailable
                  ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                  : "border-rose-400/30 bg-rose-500/15 text-rose-300"
              }`}
            >
              {isAvailable ? t.available : t.outOfStock}
            </span>
            {activeBike.engine_capacity !== null && (
              <span className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1 font-semibold text-white/90">
                {t.engine}: {activeBike.engine_capacity} cc
              </span>
            )}
            {extraSpecs.map((spec) => (
              <span
                key={spec.key}
                className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1 font-medium text-white/80"
              >
                {spec.key}: {spec.value}
              </span>
            ))}
          </div>
        </div>

        {/* Indicator Dots */}
        {count > 1 && (
          <div className="relative z-30 mt-4 flex items-center justify-center gap-1.5">
            {bikes.map((bike, idx) => (
              <button
                key={bike.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setTilt({ rx: 0, ry: 0 });
                }}
                aria-label={`Show ${bike.model_name}`}
                className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                  idx === safeActive
                    ? "w-7 bg-[#0095f6] shadow-[0_0_12px_rgba(0,149,246,0.75)]"
                    : "w-2 bg-white/30 hover:bg-white/55"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {lightboxBike && (
        <ImageLightbox
          media={lightboxBike.media}
          initialIndex={0}
          title={`${lightboxBike.brand} ${lightboxBike.model_name}`}
          onClose={() => setLightboxBike(null)}
        />
      )}
    </>
  );
}
