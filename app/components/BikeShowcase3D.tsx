"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import type { MotorcycleWithMedia } from "@/lib/db";
import { formatPrice, isLogoImage } from "./BikePost";
import { BrandLogoBadge } from "./BikeModals";
import ImageLightbox from "./ImageLightbox";
import SmartImage from "./SmartImage";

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
  isDark,
  isBangla,
  onOpenDetails,
}: {
  bikes: MotorcycleWithMedia[];
  isDark: boolean;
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

  const t = isBangla
    ? {
        available: "উপলব্ধ",
        outOfStock: "স্টকে নেই",
        details: "বিস্তারিত",
        prev: "আগের বাইক",
        next: "পরের বাইক",
      }
    : {
        available: "Available",
        outOfStock: "Not in Stock",
        details: "Details",
        prev: "Previous bike",
        next: "Next bike",
      };

  return (
    <>
      <div className="relative overflow-x-clip py-4 text-white sm:py-6">
        {/* Dynamic radial ambient glow matching active bike brand (no box, blends onto beach) */}
        <div
          className="pointer-events-none absolute left-1/2 top-[38%] h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700 ease-out sm:h-[600px] sm:w-[700px]"
          style={{
            background: `radial-gradient(circle at center, ${glow.primary} 0%, ${glow.secondary} 36%, transparent 72%)`,
          }}
        />

        {/* 3D Arc Stage */}
        <div
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative mx-auto flex h-[350px] w-full max-w-6xl items-center justify-center sm:h-[440px] md:h-[500px]"
          style={{ perspective: "1350px" }}
        >
          {/* Illuminated Central Pedestal Ring */}
          <div
            className="pointer-events-none absolute bottom-3 left-1/2 h-14 w-[270px] -translate-x-1/2 rounded-[100%] border border-white/25 transition-all duration-700 sm:h-16 sm:w-[360px] md:w-[430px]"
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
                  : offset * (abs === 1 ? 66 : 114);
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
                  className={`group absolute left-1/2 top-[46%] h-[270px] w-[245px] cursor-pointer overflow-hidden rounded-2xl border bg-[#0b0f13] text-left transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[345px] sm:w-[315px] md:h-[400px] md:w-[365px] ${
                    isCenter
                      ? isDark
                        ? "border-white/35 shadow-[-10px_-18px_36px_0px_rgba(0,0,0,0.75),-4px_-8px_16px_0px_rgba(0,0,0,0.52)]"
                        : "border-white/65 shadow-[-10px_-16px_32px_0px_rgba(255,255,255,0.72),-4px_-7px_16px_0px_rgba(255,255,255,0.52)]"
                      : isDark
                        ? "border-white/15 shadow-[-6px_-10px_22px_0px_rgba(0,0,0,0.55)] hover:border-white/30"
                        : "border-white/40 shadow-[-7px_-12px_24px_0px_rgba(255,255,255,0.50)] hover:border-white/60"
                  }`}
                  style={{
                    transform: `translate3d(-50%, -50%, ${tz}px) translateX(${tx}%) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                  }}
                >
                  {thumb ? (
                    <SmartImage
                      src={thumb}
                      alt={bike.model_name}
                      priority={isCenter}
                      sizes="(max-width: 640px) 260px, (max-width: 768px) 330px, 380px"
                      className={`transition-transform duration-500 ${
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
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow backdrop-blur-md ${
                          bike.status === "Available"
                            ? "bg-emerald-600/85"
                            : "bg-rose-600/85"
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
                className={`${
                  isDark ? "elev-btn-dark" : "elev-btn-light"
                } absolute left-1 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white/20 sm:left-2 sm:h-11 sm:w-11`}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label={t.next}
                className={`${
                  isDark ? "elev-btn-dark" : "elev-btn-light"
                } absolute right-1 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white/20 sm:right-2 sm:h-11 sm:w-11`}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Glassmorphism Active Bike Panel: Brand/Model + Price (left) & Details (right) */}
        <div
          key={activeBike.id}
          className={`relative z-30 mx-auto mt-3 max-w-2xl rounded-2xl border p-3.5 backdrop-blur-sm sm:p-4 ${
            isDark
              ? "border-white/20 bg-black/55 shadow-[-8px_-14px_28px_0px_rgba(0,0,0,0.68),-3px_-6px_12px_0px_rgba(0,0,0,0.48)]"
              : "border-white/55 bg-black/55 shadow-[-8px_-14px_28px_0px_rgba(255,255,255,0.70),-3px_-6px_14px_0px_rgba(255,255,255,0.50)]"
          }`}
        >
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

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-lg font-extrabold tracking-tight text-[#4db5ff] sm:text-xl">
              {formatPrice(activeBike.price)}
            </span>

            <button
              type="button"
              onClick={() => onOpenDetails(activeBike)}
              className="elev-primary shrink-0 cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0"
            >
              {t.details}
            </button>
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
          onOpenDetails={() => onOpenDetails(lightboxBike)}
          detailsLabel={t.details}
        />
      )}
    </>
  );
}
