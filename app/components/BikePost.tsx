"use client";

/* eslint-disable @next/next/no-img-element */
// <img> is used so both /public paths and external URLs stored in MySQL work.

import { useEffect, useMemo, useRef, useState } from "react";
import type { MotorcycleWithMedia } from "@/lib/db";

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

function formatDate(iso: string, isBangla: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(isBangla ? "bn-BD" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Brand logo used as the post DP.
 * Uses the `brand_logo` column if set, otherwise /public/brands/<brand-slug>.png.
 * Falls back to a brand-colored initial if the logo file is missing.
 */
function BrandAvatar({
  brand,
  logoUrl,
  isDark,
  size = "h-9 w-9",
}: {
  brand: string;
  logoUrl?: string | null;
  isDark: boolean;
  size?: string;
}) {
  const slug = brandSlug(brand);
  const [failed, setFailed] = useState(false);
  const color = BRAND_COLORS[slug] ?? "#0095f6";
  const src = logoUrl?.trim() || `/brands/${slug}.png`;

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]`}
    >
      <span
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full ${
          isDark ? "bg-black" : "bg-white"
        }`}
      >
        {!failed ? (
          <img
            src={src}
            alt={`${brand} logo`}
            onError={() => setFailed(true)}
            className="h-full w-full object-contain p-1"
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
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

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
        copied: "কপি হয়েছে",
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
        copied: "Copied",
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

  function handleShare() {
    const shareText = `${bike.brand} ${bike.model_name} - ${price} (${
      isAvailable ? "Available" : "Not in Stock"
    }) | Badsha Bike Accessories, Cox's Bazar`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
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
        className={`flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm backdrop-blur-xl transition-colors duration-300 ${
          isDark
            ? "border-[#262626] bg-black/85 text-[#f5f5f5]"
            : "border-[#dbdbdb]/90 bg-white/95 text-[#000000]"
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
                      <img
                        src={item.media_url}
                        alt={`${bike.brand} ${bike.model_name} photo ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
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
                      <span className="inline-block rounded-lg bg-black/55 px-3 py-1 text-lg font-extrabold tracking-tight text-white backdrop-blur-sm">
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
                  className="absolute left-2.5 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 sm:flex"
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
                  className="absolute right-2.5 top-1/2 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80 sm:flex"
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

        {/* Action row */}
        <div className="relative flex items-center justify-between px-3.5 pt-3 pb-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLiked((prev) => !prev)}
              aria-label="Like post"
              className="cursor-pointer transition active:scale-90"
            >
              <svg
                className={`h-6 w-6 ${liked ? "fill-[#ff3040] text-[#ff3040]" : "fill-none"}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share bike details"
              className="flex cursor-pointer items-center gap-1.5 transition active:scale-90"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
              {copied && (
                <span className="text-xs font-semibold text-[#0095f6]">{labels.copied}</span>
              )}
            </button>
          </div>

          {media.length > 1 && (
            <div className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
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

          <button
            type="button"
            onClick={() => setSaved((prev) => !prev)}
            aria-label="Save post"
            className="cursor-pointer transition active:scale-90"
          >
            <svg
              className={`h-6 w-6 ${saved ? "fill-current" : "fill-none"}`}
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
            </svg>
          </button>
        </div>

        {/* Short caption + Details button */}
        <div className="flex flex-1 flex-col gap-1 px-3.5 pb-4 text-sm leading-relaxed">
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
          {bike.description && (
            <p className="line-clamp-2 pt-1">{bike.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
            <span className={`text-[11px] uppercase tracking-wide ${muted}`}>
              {formatDate(bike.created_at, isBangla)}
            </span>
            <button
              type="button"
              onClick={() =>
                onOpenDetails ? onOpenDetails(bike) : setShowDetails(true)
              }
              className="cursor-pointer rounded-lg bg-[#0095f6] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#1877f2]"
            >
              {labels.details}
            </button>
          </div>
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
                className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                  isDark ? "bg-[#262626] hover:bg-[#363636]" : "bg-[#efefef] hover:bg-[#dbdbdb]"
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
                  isDark ? "divide-[#262626] border-[#262626]" : "divide-[#efefef] border-[#dbdbdb]"
                }`}
              >
                {detailRows.map((row) => (
                  <div key={row.key} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className={`font-semibold ${muted}`}>{row.key}</dt>
                    <dd className={`text-right font-semibold ${row.accent ?? ""}`}>{row.value}</dd>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                  <dt className={`font-semibold ${muted}`}>{labels.posted}</dt>
                  <dd className="text-right font-semibold">{formatDate(bike.created_at, isBangla)}</dd>
                </div>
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
    </>
  );
}
