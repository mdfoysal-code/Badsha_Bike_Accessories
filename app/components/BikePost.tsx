"use client";

/* eslint-disable @next/next/no-img-element */
// <img> is used so both /public paths and external URLs stored in MySQL work.

import { useEffect, useMemo, useRef, useState } from "react";
import type { MotorcycleWithMedia } from "@/lib/db";
import ImageLightbox from "./ImageLightbox";
import PinchZoomImage from "./PinchZoomImage";

const BRAND_COLORS: Record<string, string> = {
  yamaha: "#0033a0",
  suzuki: "#e30613",
  honda: "#cc0000",
  bajaj: "#005baa",
  tvs: "#1c3f94",
  hero: "#e4002b",
  ktm: "#ff6600",
  "royal-enfield": "#8b5a2b",
  runner: "#00843d",
  lifan: "#d71920",
  kawasaki: "#66cc33",
  aprilia: "#111111",
  takyon: "#8fd14f",
};

function brandSlug(brand: string): string {
  return brand
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseSpecifications(
  raw: string | null
): Array<{ key: string; value: string }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return Object.entries(parsed)
        .filter(
          ([, v]) => v !== null && v !== undefined && String(v).trim() !== ""
        )
        .map(([k, v]) => ({
          key: k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          value: String(v),
        }));
    }
    return [{ key: "Details", value: String(parsed) }];
  } catch {
    return [{ key: "Details", value: raw }];
  }
}

export function formatPrice(price: string): string {
  const num = Number(price);
  if (!Number.isFinite(num)) return price;
  return `৳ ${num.toLocaleString("en-IN")}`;
}

/** True when a media URL is a brand logo (used as a placeholder photo). */
export function isLogoImage(url: string | null | undefined): boolean {
  return typeof url === "string" && url.startsWith("/brands/");
}

/**
 * Brand logo used as the post DP.
 * Uses the `brand_logo` column if set, otherwise /public/brands/<brand-slug>.png.
 * Falls back to a brand-colored initial if the logo file is missing.
 */
function BrandAvatar({
  brand,
  logoUrl,
  size = "h-10 w-10",
}: {
  brand: string;
  logoUrl?: string | null;
  isDark?: boolean;
  size?: string;
}) {
  const slug = brandSlug(brand);
  const [failed, setFailed] = useState(false);
  const color = BRAND_COLORS[slug] ?? "#0095f6";
  const src = logoUrl?.trim() || `/brands/${slug}.png`;

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px] shadow-sm`}
    >
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
        {!failed ? (
          <img
            src={src}
            alt={`${brand} logo`}
            onError={() => setFailed(true)}
            className="h-full w-full object-contain p-0.5"
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center text-sm font-black text-white"
            style={{ backgroundColor: color }}
          >
            {brand.trim().charAt(0).toUpperCase()}
          </span>
        )}
      </span>
    </span>
  );
}

export default function BikePost({
  bike,
  isDark,
  isBangla,
  onOpenDetails,
}: {
  bike: MotorcycleWithMedia;
  isDark: boolean;
  isBangla: boolean;
  onOpenDetails?: (bike: MotorcycleWithMedia) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const media = bike.media;
  const isAvailable = bike.status === "Available";
  const price = formatPrice(bike.price);
  const specEntries = useMemo(
    () => parseSpecifications(bike.specifications),
    [bike.specifications]
  );

  useEffect(() => {
    if (!showDetails) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDetails(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [showDetails]);

  const labels = isBangla
    ? {
        available: "উপলব্ধ",
        outOfStock: "স্টকে নেই",
        status: "স্ট্যাটাস",
        brand: "ব্র্যান্ড",
        model: "মডেল",
        price: "দাম",
        engine: "ইঞ্জিন",
        stock: "স্টক",
        details: "বিস্তারিত",
        detailsTitle: "বিস্তারিত তথ্য",
        posted: "পোস্ট করা হয়েছে",
        close: "বন্ধ করুন",
        media: "ছবি ও ভিডিও",
      }
    : {
        available: "Available",
        outOfStock: "Not in Stock",
        status: "Status",
        brand: "Brand",
        model: "Model",
        price: "Price",
        engine: "Engine",
        stock: "Stock",
        details: "Details",
        detailsTitle: "Full Details",
        posted: "Posted",
        close: "Close",
        media: "Photos & Videos",
      };

  const muted = isDark ? "text-[#a8a8a8]" : "text-[#737373]";

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(Math.max(0, Math.min(index, media.length - 1)));
  }

  function goToSlide(index: number) {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(index, media.length - 1));
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setActiveSlide(clamped);
  }

  const detailRows: Array<{ key: string; value: string; accent?: string }> = [
    {
      key: labels.status,
      value: isAvailable ? labels.available : labels.outOfStock,
      accent: isAvailable ? "text-emerald-500" : "text-rose-500",
    },
    { key: labels.brand, value: bike.brand },
    { key: labels.model, value: bike.model_name },
    { key: labels.price, value: price, accent: "text-[#0095f6]" },
    ...(bike.engine_capacity !== null
      ? [{ key: labels.engine, value: `${bike.engine_capacity} cc` }]
      : []),
    ...(bike.stock_quantity !== null
      ? [{ key: labels.stock, value: String(bike.stock_quantity) }]
      : []),
    ...specEntries,
  ];

  return (
    <>
      <article
        className={`flex h-full flex-col overflow-hidden rounded-2xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 ${
          isDark
            ? "elev-card-dark border-[#262626] bg-black/85 text-[#f5f5f5]"
            : "elev-card-light border-[#dbdbdb]/90 bg-white/95 text-[#000000]"
        }`}
      >
        {/* Header: Brand logo DP + Model name + Brand name */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandAvatar
                  key={bike.brand_logo ?? bike.brand}
                  brand={bike.brand}
                  logoUrl={bike.brand_logo}
                  isDark={isDark}
                />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">
                {bike.model_name}
              </p>
              <p className={`truncate text-xs ${muted}`}>{bike.brand}</p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isAvailable
                ? "bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30"
                : "bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/30"
            }`}
          >
            {isAvailable ? labels.available : labels.outOfStock}
          </span>
        </div>

        {/* Swipeable media carousel with price on every slide */}
        <div className="relative w-full bg-black">
          {media.length > 0 ? (
            <>
              <div
                ref={scrollerRef}
                onScroll={handleScroll}
                className="flex aspect-square w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {media.map((item, idx) => (
                  <div
                    key={`${item.media_url}-${idx}`}
                    className="relative h-full w-full shrink-0 snap-center bg-black"
                  >
                    {item.media_type === "video" ? (
                      <video
                        src={item.media_url}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PinchZoomImage
                        src={item.media_url}
                        alt={`${bike.brand} ${bike.model_name} photo ${idx + 1}`}
                        loading="lazy"
                        onClick={() => setLightboxIndex(idx)}
                        className={`cursor-zoom-in ${
                          isLogoImage(item.media_url)
                            ? "h-full w-full bg-white object-contain p-10"
                            : "h-full w-full object-cover"
                        }`}
                      />
                    )}

                    {item.media_type === "video" && (
                      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                        Video
                      </span>
                    )}

                    {/* Price on the bottom of every photo/video */}
                    <div
                      className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3.5 pt-10 ${
                        item.media_type === "video" ? "pb-14" : "pb-3"
                      }`}
                    >
                      <span className="inline-block rounded-lg bg-black/55 px-3 py-1 text-lg font-extrabold tracking-tight text-white shadow-md backdrop-blur-sm">
                        {price}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {media.length > 1 && (
                <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  {activeSlide + 1}/{media.length}
                </div>
              )}

              {media.length > 1 && activeSlide > 0 && (
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide - 1)}
                  aria-label="Previous media"
                  className="elev-btn-dark absolute left-2.5 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 sm:flex"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}
              {media.length > 1 && activeSlide < media.length - 1 && (
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide + 1)}
                  aria-label="Next media"
                  className="elev-btn-dark absolute right-2.5 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 sm:flex"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </>
          ) : (
            <div className="relative flex aspect-square w-full items-center justify-center bg-neutral-900 text-sm text-neutral-400">
              No media uploaded yet
              <span className="absolute bottom-3 left-3.5 rounded-lg bg-black/55 px-3 py-1 text-lg font-extrabold text-white">
                {price}
              </span>
            </div>
          )}
        </div>

        {/* Slide indicator dots */}
        {media.length > 1 && (
          <div className="flex items-center justify-center gap-1 px-3.5 pt-2.5">
            {media.slice(0, 12).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-1.5 rounded-full transition-all ${
                  idx === activeSlide
                    ? "bg-[#0095f6]"
                    : isDark
                      ? "bg-white/30"
                      : "bg-black/20"
                }`}
              />
            ))}
          </div>
        )}

        {/* Short caption + Details button */}
        <div
          className={`flex items-end justify-between gap-2 px-3.5 pb-4 text-sm leading-relaxed ${
            media.length > 1 ? "pt-2" : "pt-3"
          }`}
        >
          <div className="flex flex-col gap-1">
            <p>
              <span className={`font-semibold ${muted}`}>{labels.status} : </span>
              <span className={`font-bold ${isAvailable ? "text-emerald-500" : "text-rose-500"}`}>
                {isAvailable ? labels.available : labels.outOfStock}
              </span>
            </p>
            <p>
              <span className={`font-semibold ${muted}`}>{labels.brand} : </span>
              <span className="font-semibold">{bike.brand}</span>
            </p>
            {bike.engine_capacity !== null && (
              <p>
                <span className={`font-semibold ${muted}`}>{labels.engine} : </span>
                <span>{bike.engine_capacity} cc</span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenDetails ? onOpenDetails(bike) : setShowDetails(true)
            }
            className="elev-primary shrink-0 cursor-pointer rounded-lg bg-[#0095f6] px-4 py-1.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0"
          >
            {labels.details}
          </button>
        </div>
      </article>

      {/* Details modal */}
      {showDetails && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`details-title-${bike.id}`}
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowDetails(false)}
          />

          <div
            className={`relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl ${
              isDark
                ? "border-[#262626] bg-[#121212] text-[#f5f5f5]"
                : "border-[#dbdbdb] bg-white text-[#000000]"
            }`}
          >
            <div
              className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${
                isDark ? "border-[#262626]" : "border-[#dbdbdb]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandAvatar
                  key={bike.brand_logo ?? bike.brand}
                  brand={bike.brand}
                  logoUrl={bike.brand_logo}
                  isDark={isDark}
                />
                <div className="min-w-0 leading-tight">
                  <p id={`details-title-${bike.id}`} className="truncate text-base font-bold">
                    {bike.model_name}
                  </p>
                  <p className={`truncate text-xs ${muted}`}>
                    {bike.brand} · {labels.detailsTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label={labels.close}
                className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
                  isDark ? "elev-btn-dark bg-[#262626] hover:bg-[#363636]" : "elev-btn-light bg-[#efefef] hover:bg-[#dbdbdb]"
                }`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {bike.description && (
                <p className="mb-4 whitespace-pre-line text-sm leading-relaxed">
                  {bike.description}
                </p>
              )}
              <dl
                className={`divide-y rounded-xl border ${
                  isDark ? "elev-surface-dark divide-[#262626] border-[#262626]" : "elev-surface-light divide-[#efefef] border-[#dbdbdb]"
                }`}
              >
                {detailRows.map((row) => (
                  <div key={row.key} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className={`font-semibold ${muted}`}>{row.key}</dt>
                    <dd className={`text-right font-semibold ${row.accent ?? ""}`}>{row.value}</dd>
                  </div>
                ))}
              </dl>

              {media.length > 0 && (
                <div className="mt-5">
                  <p className={`mb-2 text-xs font-bold uppercase tracking-wider ${muted}`}>
                    {labels.media} ({media.length})
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {media.map((item, idx) => (
                      <button
                        key={`thumb-${item.media_url}-${idx}`}
                        type="button"
                        onClick={() => {
                          setShowDetails(false);
                          setTimeout(() => goToSlide(idx), 50);
                        }}
                        className="relative aspect-square cursor-pointer overflow-hidden rounded-md bg-black"
                      >
                        {item.media_type === "video" ? (
                          <>
                            <video src={item.media_url} muted preload="metadata" className="h-full w-full object-cover" />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                              <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </span>
                          </>
                        ) : (
                          <img src={item.media_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {lightboxIndex !== null && (
        <ImageLightbox
          media={media}
          initialIndex={lightboxIndex}
          title={`${bike.brand} ${bike.model_name}`}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
